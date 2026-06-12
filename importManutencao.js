import fs from 'fs';
import csv from 'csv-parser';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://lpcxpytidoyzcbfiqsll.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxwY3hweXRpZG95emNiZmlxc2xsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0NzA5Mjg1NCwiZXhwIjoyMDYyNjY4ODU0fQ.x4HpVhaFtNgKpnBQ65mxqNKeHJbRoSBbrwuGcqCGzN0';
const supabase = createClient(supabaseUrl, supabaseKey);

const CSV_FILE = '/Users/mac/Downloads/CONTA CORRENTE RIO LOG (17) (1) - R MANUTENÇÂO.csv';

const parseNumber = (val) => {
  if (!val) return null;
  const str = String(val).replace(/R\$|\./g, '').replace(',', '.').trim();
  const num = parseFloat(str);
  return isNaN(num) ? null : num;
};

const parseDate = (val) => {
  if (!val) return null;
  const str = String(val).trim().split(' ')[0];
  if (!str.match(/^\d{2}\/\d{2}\/\d{2,4}$/)) return null;
  const parts = str.split('/');
  let year = parts[2];
  if (year.length === 2) year = `20${year}`;
  const month = parts[1].padStart(2, '0');
  const day = parts[0].padStart(2, '0');
  const d = new Date(`${year}-${month}-${day}`);
  if (isNaN(d.getTime())) return null;
  return `${year}-${month}-${day}`;
};

async function run() {
  const { data: empresas } = await supabase.from('empresas').select('id').limit(1);
  if (!empresas?.length) return console.log('No empresa found');
  const empresa_id = empresas[0].id;

  // Build parceiros map (by nome uppercase)
  const { data: parceirosList } = await supabase.from('parceiros').select('id, nome').eq('empresa_id', empresa_id);
  const parceirosMap = new Map();
  parceirosList?.forEach(p => parceirosMap.set(p.nome.toUpperCase().trim(), p.id));

  // Build plano_contas map (by codigo string)
  const { data: planoContasList } = await supabase.from('plano_contas').select('id, codigo');
  const planoContasMap = new Map();
  planoContasList?.forEach(p => planoContasMap.set(String(p.codigo).trim(), p.id));

  const records = [];

  console.log('Reading CSV...');
  fs.createReadStream(CSV_FILE)
    .pipe(csv({
      headers: false
    }))
    .on('data', (row) => {
      const dataStr = (row['0'] || '').trim();
      // Skip the header lines or empty rows
      if (!dataStr.match(/^\d{2}\/\d{2}\/\d{4}$/)) return;

      const dateStr = parseDate(dataStr);
      if (!dateStr) return;

      const parceiroNome = (row['3'] || '').trim().toUpperCase();
      const parceiroId = parceirosMap.get(parceiroNome) || null;
      
      const codigoConta = (row['8'] || '').trim();
      const planoContaId = planoContasMap.get(codigoConta) || null;

      const receitas = parseNumber(row['10']) || 0;
      const despesas = parseNumber(row['11']) || 0;

      records.push({
        empresa_id,
        data: dateStr,
        competencia: (row['1'] || '').trim() || null,
        documento: (row['2'] || '').trim() || null,
        parceiro_id: parceiroId,
        historico: (row['4'] || '').trim() || null,
        placa: (row['5'] || '').trim() || null,
        km: parseNumber(row['6']),
        quantidade: parseNumber(row['7']),
        plano_conta_id: planoContaId,
        receitas,
        despesas,
        conciliado: false
      });
    })
    .on('end', async () => {
      console.log(`Parsed ${records.length} records. Uploading to lancamentos_manutencao...`);

      const { error: delError } = await supabase
        .from('lancamentos_manutencao')
        .delete()
        .eq('empresa_id', empresa_id);
      if (delError) console.error('Delete error:', delError.message);

      const batchSize = 500;
      for (let i = 0; i < records.length; i += batchSize) {
        const batch = records.slice(i, i + batchSize);
        const { error } = await supabase.from('lancamentos_manutencao').insert(batch);
        if (error) {
          console.error(`Error at batch ${i}:`, error.message);
        } else {
          console.log(`Inserted ${i} → ${i + batch.length}`);
        }
      }
      
      const totalReceitas = records.reduce((sum, r) => sum + r.receitas, 0);
      const totalDespesas = records.reduce((sum, r) => sum + r.despesas, 0);
      console.log(`Total Receitas: R$ ${totalReceitas.toFixed(2)}`);
      console.log(`Total Despesas: R$ ${totalDespesas.toFixed(2)}`);
      
      console.log('Done!');
    });
}

run();
