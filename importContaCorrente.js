import fs from 'fs';
import csv from 'csv-parser';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://lpcxpytidoyzcbfiqsll.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxwY3hweXRpZG95emNiZmlxc2xsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0NzA5Mjg1NCwiZXhwIjoyMDYyNjY4ODU0fQ.x4HpVhaFtNgKpnBQ65mxqNKeHJbRoSBbrwuGcqCGzN0';
const supabase = createClient(supabaseUrl, supabaseKey);

const CSV_FILE = '/Users/mac/Downloads/CONTA CORRENTE RIO LOG (17) (1) - CONTA CORRENTE (2).csv';

const parseMoney = (val) => {
  if (!val) return 0;
  const str = String(val).replace(/R\$|\s/g, '').replace(/\./g, '').replace(',', '.').trim();
  const num = parseFloat(str);
  return isNaN(num) ? 0 : num;
};

const parseDate = (val) => {
  if (!val) return null;
  const parts = String(val).trim().split('/');
  if (parts.length === 3) {
    let year = parts[2];
    if (year.length === 2) year = `20${year}`;
    return `${year}-${parts[1].padStart(2,'0')}-${parts[0].padStart(2,'0')}`;
  }
  return null;
};

async function run() {
  console.log('🔎 Buscando empresa e parceiros...');
  const { data: empresas } = await supabase.from('empresas').select('id').limit(1);
  if (!empresas?.length) return console.log('Nenhuma empresa encontrada.');
  const empresa_id = empresas[0].id;

  const { data: parceirosList } = await supabase.from('parceiros').select('id, nome').eq('empresa_id', empresa_id);
  const parceirosMap = new Map();
  parceirosList?.forEach(p => parceirosMap.set(p.nome.trim().toUpperCase(), p.id));

  const { data: planoContasList } = await supabase.from('plano_contas').select('id, codigo, nome').eq('empresa_id', empresa_id);
  const planoContasMap = new Map();
  planoContasList?.forEach(p => {
    planoContasMap.set(String(p.codigo).trim(), p.id);
    planoContasMap.set(p.nome.trim().toUpperCase(), p.id);
  });

  const records = [];
  let skipped = 0;

  console.log('📂 Lendo CSV...');
  await new Promise((resolve, reject) => {
    fs.createReadStream(CSV_FILE)
      .pipe(csv({
        skipLines: 3,
        headers: ['DATA', 'COMP', 'DOC', 'PARCEIRO', 'HISTORICO', 'PLACA', 'KM', 'QTDADE', 'COD', 'CONTA', 'RECEITAS', 'DESPESAS', 'SALDO_CSV', 'CONCILIADO', 'BLANK1', 'BLANK2'],
      }))
      .on('data', (row) => {
        const dataStr = (row.DATA || '').trim();
        if (!dataStr.match(/^\d{2}\/\d{2}\/\d{4}$/)) {
          skipped++;
          return;
        }

        const data = parseDate(dataStr);
        if (!data) { skipped++; return; }

        const receitas = parseMoney(row.RECEITAS);
        const despesas = parseMoney(row.DESPESAS);

        const parceiroNome = (row.PARCEIRO || '').trim().toUpperCase();
        const parceiro_id = parceiroNome ? (parceirosMap.get(parceiroNome) || null) : null;

        const codStr = (row.COD || '').trim();
        const contaNome = (row.CONTA || '').trim().toUpperCase().replace(/^,\s*/, '');
        let plano_conta_id = null;
        if (codStr) plano_conta_id = planoContasMap.get(codStr) || null;
        if (!plano_conta_id && contaNome) plano_conta_id = planoContasMap.get(contaNome) || null;

        const saldo = parseMoney(row.SALDO_CSV) || 0;

        records.push({
          empresa_id,
          data,
          competencia: (row.COMP || '').trim() || null,
          documento: (row.DOC || '').trim() || null,
          parceiro_id,
          historico: (row.HISTORICO || '').trim() || null,
          placa: (row.PLACA || '').trim() || null,
          km: parseMoney(row.KM) || null,
          quantidade: parseMoney(row.QTDADE) || null,
          plano_conta_id,
          receitas,
          despesas,
          saldo,
        });
      })
      .on('end', resolve)
      .on('error', reject);
  });

  console.log(`\n📊 Linhas válidas: ${records.length} | Ignoradas: ${skipped}`);
  console.log(`   Total Receitas: R$ ${records.reduce((s, r) => s + r.receitas, 0).toFixed(2)}`);
  console.log(`   Total Despesas: R$ ${records.reduce((s, r) => s + r.despesas, 0).toFixed(2)}`);

  console.log('\n⬆️  Inserindo no Supabase...');
  const BATCH = 500;
  let inserted = 0;
  for (let i = 0; i < records.length; i += BATCH) {
    const batch = records.slice(i, i + BATCH);
    const { error } = await supabase.from('lancamentos_conta_corrente').insert(batch);
    if (error) {
      console.error(`❌ Erro no batch ${i}:`, error.message);
    } else {
      inserted += batch.length;
      console.log(`   ✔ ${inserted}/${records.length} registros inseridos...`);
    }
  }

  console.log(`\n✅ Importação concluída! ${inserted} registros importados.`);
}

run().catch(console.error);
