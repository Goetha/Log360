import fs from 'fs';
import csv from 'csv-parser';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://lpcxpytidoyzcbfiqsll.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxwY3hweXRpZG95emNiZmlxc2xsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0NzA5Mjg1NCwiZXhwIjoyMDYyNjY4ODU0fQ.x4HpVhaFtNgKpnBQ65mxqNKeHJbRoSBbrwuGcqCGzN0';
const supabase = createClient(supabaseUrl, supabaseKey);

const CSV_FILE = '/Users/mac/Downloads/CONTA CORRENTE RIO LOG (17) (1) - CAIXA.csv';

const parseNumber = (val) => {
  if (!val) return null;
  if (typeof val === 'number') return val;
  const str = String(val).replace(/R\$|\./g, '').replace(',', '.').trim();
  const num = parseFloat(str);
  return isNaN(num) ? null : num;
};

const parseDate = (val) => {
  if (!val) return null;
  const parts = val.split('/');
  if (parts.length === 3) {
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  }
  return null;
};

async function run() {
  const { data: empresas } = await supabase.from('empresas').select('id').limit(1);
  if (!empresas || empresas.length === 0) return console.log('No empresa found');
  const empresa_id = empresas[0].id;

  const { data: parceirosList } = await supabase.from('parceiros').select('id, nome').eq('empresa_id', empresa_id);
  const parceirosMap = new Map();
  parceirosList?.forEach(p => parceirosMap.set(p.nome.toUpperCase(), p.id));

  const { data: planoContasList } = await supabase.from('plano_contas').select('id, codigo').eq('empresa_id', empresa_id);
  const planoContasMap = new Map();
  planoContasList?.forEach(p => planoContasMap.set(String(p.codigo), p.id));

  const records = [];
  
  console.log('Reading CSV...');
  fs.createReadStream(CSV_FILE)
    .pipe(csv({
      skipLines: 4, // skip headers
      headers: ['DATA', 'COMP', 'DOC', 'PARCEIRO', 'HISTORICO', 'PLACA', 'KM', 'QTDADE', 'COD', 'CONTA', 'RECEITAS', 'DESPESAS', 'SALDO_CSV']
    }))
    .on('data', (row) => {
      const dataStr = row.DATA ? row.DATA.trim() : '';
      if (!dataStr || !dataStr.match(/^\d{2}\/\d{2}\/\d{4}$/)) return;

      const dateStr = parseDate(dataStr);
      if (!dateStr) return;

      const parceiroNome = (row.PARCEIRO || '').trim().toUpperCase();
      let parceiroId = null;
      if (parceiroNome) {
        parceiroId = parceirosMap.get(parceiroNome) || null;
        // Se não existir, não criamos automaticamente conforme instrução anterior do usuário.
      }

      const cod = (row.COD || '').trim();
      let planoContaId = null;
      if (cod) {
        planoContaId = planoContasMap.get(cod) || null;
      }

      const receitas = parseNumber(row.RECEITAS) || 0;
      const despesas = parseNumber(row.DESPESAS) || 0;
      const saldo = parseNumber(row.SALDO_CSV) || 0;

      // se ambos forem zero, possivelmente é uma linha vazia, ignorar
      if (receitas === 0 && despesas === 0 && !row.HISTORICO && !row.DOC) return;

      const km = parseNumber(row.KM);
      const quantidade = parseNumber(row.QTDADE);

      records.push({
        empresa_id,
        data: dateStr,
        competencia: (row.COMP || '').trim() || null,
        documento: (row.DOC || '').trim() || null,
        parceiro_id: parceiroId,
        historico: (row.HISTORICO || '').trim() || null,
        placa: (row.PLACA || '').trim() || null,
        km,
        quantidade,
        plano_conta_id: planoContaId,
        receitas,
        despesas,
        saldo
      });
    })
    .on('end', async () => {
      console.log(`Parsed ${records.length} records. Uploading to lancamentos_caixa...`);

      // Deletar os dados antigos da tabela CAIXA antes de subir tudo (caso exista sujeira)
      await supabase.from('lancamentos_caixa').delete({ count: 'exact' }).eq('empresa_id', empresa_id);
      
      const batchSize = 500;
      for (let i = 0; i < records.length; i += batchSize) {
        const batch = records.slice(i, i + batchSize);
        const { error } = await supabase.from('lancamentos_caixa').insert(batch);
        if (error) {
          console.error(`Error inserting batch ${i}:`, error.message);
        } else {
          console.log(`Inserted batch ${i} to ${i + batch.length}`);
        }
      }
      console.log('Import finished!');
    });
}

run();
