import fs from 'fs';
import csv from 'csv-parser';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://lpcxpytidoyzcbfiqsll.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxwY3hweXRpZG95emNiZmlxc2xsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0NzA5Mjg1NCwiZXhwIjoyMDYyNjY4ODU0fQ.x4HpVhaFtNgKpnBQ65mxqNKeHJbRoSBbrwuGcqCGzN0';
const supabase = createClient(supabaseUrl, supabaseKey);

// CSV (2) = fonte da verdade (importado hoje)
const CSV2 = '/Users/mac/Downloads/CONTA CORRENTE RIO LOG (17) (1) - CONTA CORRENTE (2).csv';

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
  const { data: empresas } = await supabase.from('empresas').select('id').limit(1);
  const empresa_id = empresas[0].id;

  const { data: plano } = await supabase
    .from('plano_contas').select('id').eq('empresa_id', empresa_id).eq('codigo', '65');
  const planoId = plano[0].id;

  // 1. Todos os registros Cód 65 do banco
  let dbRows = [];
  let page = 0;
  while (true) {
    const { data } = await supabase
      .from('lancamentos_conta_corrente')
      .select('id, data, historico, despesas, parceiro:parceiros(nome)')
      .eq('empresa_id', empresa_id)
      .eq('plano_conta_id', planoId)
      .gt('despesas', 0)
      .order('data', { ascending: true })
      .range(page * 1000, (page + 1) * 1000 - 1);
    if (!data?.length) break;
    dbRows = [...dbRows, ...data];
    if (data.length < 1000) break;
    page++;
  }
  console.log(`Banco: ${dbRows.length} registros, total R$ ${dbRows.reduce((s,r)=>s+Number(r.despesas),0).toFixed(2)}`);

  // 2. Registros Cód 65 do CSV (2) — fonte da verdade
  const csvRows = [];
  await new Promise((resolve, reject) => {
    fs.createReadStream(CSV2)
      .pipe(csv({
        skipLines: 3,
        headers: ['DATA','COMP','DOC','PARCEIRO','HISTORICO','PLACA','KM','QTDADE','COD','CONTA','RECEITAS','DESPESAS','SALDO_CSV','CONCILIADO','BLANK1','BLANK2'],
      }))
      .on('data', (row) => {
        if (!(row.DATA||'').trim().match(/^\d{2}\/\d{2}\/\d{4}$/)) return;
        if ((row.COD||'').trim() !== '65') return;
        const despesas = parseMoney(row.DESPESAS);
        if (despesas <= 0) return;
        csvRows.push({
          data: parseDate(row.DATA),
          parceiro: (row.PARCEIRO||'').trim(),
          historico: (row.HISTORICO||'').trim(),
          despesas,
        });
      })
      .on('end', resolve)
      .on('error', reject);
  });
  console.log(`CSV2: ${csvRows.length} registros, total R$ ${csvRows.reduce((s,r)=>s+r.despesas,0).toFixed(2)}`);

  // 3. Encontra registros do banco sem par no CSV2 (data + valor)
  const csvUsed = new Array(csvRows.length).fill(false);
  const intrusos = [];

  for (const dbRow of dbRows) {
    let matched = false;
    for (let i = 0; i < csvRows.length; i++) {
      if (csvUsed[i]) continue;
      if (csvRows[i].data === dbRow.data && Math.abs(csvRows[i].despesas - Number(dbRow.despesas)) < 0.015) {
        csvUsed[i] = true;
        matched = true;
        break;
      }
    }
    if (!matched) intrusos.push(dbRow);
  }

  const totalIntrusos = intrusos.reduce((s,r)=>s+Number(r.despesas),0);
  console.log(`\n🔴 Intrusos no banco (sem par no CSV2): ${intrusos.length} | Total: R$ ${totalIntrusos.toFixed(2)}`);

  intrusos.forEach((r, i) => {
    console.log(`\n  [${i+1}] ID: ${r.id}`);
    console.log(`       Data:      ${r.data}`);
    console.log(`       Parceiro:  ${r.parceiro?.nome||'(sem parceiro)'}`);
    console.log(`       Histórico: ${r.historico}`);
    console.log(`       Despesas:  R$ ${Number(r.despesas).toFixed(2)}`);
  });

  // 4. Também mostra registros do CSV2 sem par no banco (faltando)
  const dbUsed = new Array(dbRows.length).fill(false);
  const faltando = [];
  for (const csvRow of csvRows) {
    let matched = false;
    for (let i = 0; i < dbRows.length; i++) {
      if (dbUsed[i]) continue;
      if (dbRows[i].data === csvRow.data && Math.abs(Number(dbRows[i].despesas) - csvRow.despesas) < 0.015) {
        dbUsed[i] = true;
        matched = true;
        break;
      }
    }
    if (!matched) faltando.push(csvRow);
  }

  if (faltando.length > 0) {
    console.log(`\n🟢 Registros no CSV2 sem par no banco (faltando): ${faltando.length}`);
    faltando.forEach((r,i) => {
      console.log(`  [${i+1}] ${r.data} | ${r.parceiro} | ${r.historico} | R$ ${r.despesas.toFixed(2)}`);
    });
  }

  // 5. DP para encontrar combinação de intrusos que soma R$ 267,81
  const TARGET = Math.round(267.81 * 100);
  const vals = intrusos.map(r => Math.round(Number(r.despesas) * 100));
  if (intrusos.length > 0 && intrusos.length <= 40) {
    console.log(`\n🧮 DP: buscando subconjunto que soma R$ 267,81...`);
    const dp = new Array(TARGET + 1).fill(null);
    dp[0] = [];
    for (let i = 0; i < vals.length; i++) {
      const v = vals[i];
      if (v > TARGET) continue;
      for (let s = TARGET; s >= v; s--) {
        if (dp[s] === null && dp[s - v] !== null) {
          dp[s] = [...dp[s - v], i];
        }
      }
    }
    if (dp[TARGET]) {
      console.log('✅ Combinação exata encontrada:');
      dp[TARGET].forEach(idx => {
        const r = intrusos[idx];
        console.log(`   ID ${r.id} | ${r.data} | R$ ${Number(r.despesas).toFixed(2)} | ${r.historico} | ${r.parceiro?.nome||'-'}`);
      });
    } else {
      console.log('   Nenhuma combinação exata de R$ 267,81 — a diferença pode ser acúmulo de arredondamentos ou duplicata de data diferente.');
    }
  }
}

run().catch(console.error);
