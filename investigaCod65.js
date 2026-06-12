import fs from 'fs';
import csv from 'csv-parser';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://lpcxpytidoyzcbfiqsll.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxwY3hweXRpZG95emNiZmlxc2xsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0NzA5Mjg1NCwiZXhwIjoyMDYyNjY4ODU0fQ.x4HpVhaFtNgKpnBQ65mxqNKeHJbRoSBbrwuGcqCGzN0';
const supabase = createClient(supabaseUrl, supabaseKey);

// Arquivo CSV antigo (versão (1)) — fonte da verdade
const CSV_FILE = '/Users/mac/Downloads/CONTA CORRENTE RIO LOG (17) (1) - CONTA CORRENTE (1).csv';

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
  // 1. Busca todos os registros cod=65 do banco
  console.log('📡 Buscando registros Cód 65 no banco...');
  const { data: empresas } = await supabase.from('empresas').select('id').limit(1);
  const empresa_id = empresas[0].id;

  const { data: planoContas } = await supabase
    .from('plano_contas')
    .select('id, codigo')
    .eq('empresa_id', empresa_id)
    .eq('codigo', '65');

  if (!planoContas?.length) {
    console.log('Código 65 não encontrado no plano de contas.');
    return;
  }
  const planoContaId65 = planoContas[0].id;

  let dbRows = [];
  let page = 0;
  while (true) {
    const { data, error } = await supabase
      .from('lancamentos_conta_corrente')
      .select('id, data, historico, despesas, parceiro:parceiros(nome)')
      .eq('empresa_id', empresa_id)
      .eq('plano_conta_id', planoContaId65)
      .gt('despesas', 0)
      .order('data', { ascending: true })
      .range(page * 1000, (page + 1) * 1000 - 1);
    if (error) throw error;
    if (!data?.length) break;
    dbRows = [...dbRows, ...data];
    if (data.length < 1000) break;
    page++;
  }

  const totalDB = dbRows.reduce((s, r) => s + Number(r.despesas), 0);
  console.log(`\n🏦 Total no banco (Cód 65): R$ ${totalDB.toFixed(2)} — ${dbRows.length} registros`);

  // 2. Lê registros cod=65 do CSV
  console.log('\n📂 Lendo CSV (versão 1)...');
  const csvRows = [];
  await new Promise((resolve, reject) => {
    fs.createReadStream(CSV_FILE)
      .pipe(csv({
        skipLines: 3,
        headers: ['DATA', 'COMP', 'DOC', 'PARCEIRO', 'HISTORICO', 'PLACA', 'KM', 'QTDADE', 'COD', 'CONTA', 'RECEITAS', 'DESPESAS', 'SALDO_CSV', 'CONCILIADO', 'BLANK1', 'BLANK2'],
      }))
      .on('data', (row) => {
        const dataStr = (row.DATA || '').trim();
        if (!dataStr.match(/^\d{2}\/\d{2}\/\d{4}$/)) return;
        const codStr = (row.COD || '').trim();
        if (codStr !== '65') return;
        const despesas = parseMoney(row.DESPESAS);
        if (despesas <= 0) return;
        csvRows.push({
          data: parseDate(dataStr),
          parceiro: (row.PARCEIRO || '').trim(),
          historico: (row.HISTORICO || '').trim(),
          despesas,
        });
      })
      .on('end', resolve)
      .on('error', reject);
  });

  const totalCSV = csvRows.reduce((s, r) => s + r.despesas, 0);
  console.log(`📋 Total no CSV   (Cód 65): R$ ${totalCSV.toFixed(2)} — ${csvRows.length} registros`);
  console.log(`\n⚖️  Diferença: R$ ${(totalDB - totalCSV).toFixed(2)}`);

  // 3. Compara banco vs CSV — encontra registros a mais no banco
  // Estratégia: para cada linha do banco, tenta casar com uma linha do CSV por (data + despesas)
  // Linhas sem par no CSV são os intrusos
  const csvUsed = new Array(csvRows.length).fill(false);
  const intrusos = [];

  for (const dbRow of dbRows) {
    let matched = false;
    for (let i = 0; i < csvRows.length; i++) {
      if (csvUsed[i]) continue;
      const csvRow = csvRows[i];
      if (
        csvRow.data === dbRow.data &&
        Math.abs(csvRow.despesas - Number(dbRow.despesas)) < 0.01
      ) {
        csvUsed[i] = true;
        matched = true;
        break;
      }
    }
    if (!matched) {
      intrusos.push(dbRow);
    }
  }

  console.log(`\n🔍 Registros no banco SEM par no CSV: ${intrusos.length}`);
  if (intrusos.length > 0) {
    const totalIntrusos = intrusos.reduce((s, r) => s + Number(r.despesas), 0);
    console.log(`   Total intrusos: R$ ${totalIntrusos.toFixed(2)}\n`);
    console.log('┌─────────────────────────────────────────────────────────────────────────┐');
    intrusos.forEach((r, i) => {
      console.log(`  [${i + 1}] ID: ${r.id}`);
      console.log(`      Data:      ${r.data}`);
      console.log(`      Parceiro:  ${r.parceiro?.nome || '(sem parceiro)'}`);
      console.log(`      Histórico: ${r.historico}`);
      console.log(`      Despesas:  R$ ${Number(r.despesas).toFixed(2)}`);
      console.log('');
    });
    console.log('└─────────────────────────────────────────────────────────────────────────┘');
  }

  // 4. Programação Dinâmica — combinação que soma exatamente R$ 267,81
  const TARGET = 26781; // em centavos
  const vals = intrusos.map(r => Math.round(Number(r.despesas) * 100));
  const n = vals.length;
  console.log(`\n🧮 Buscando combinação que soma exatamente R$ 267,81 entre ${n} intrusos...`);

  if (n > 0 && n <= 30) {
    // BFS/DP subset sum
    const dp = new Array(TARGET + 1).fill(null);
    dp[0] = [];
    for (let i = 0; i < n; i++) {
      const v = vals[i];
      for (let s = TARGET; s >= v; s--) {
        if (dp[s] === null && dp[s - v] !== null) {
          dp[s] = [...dp[s - v], i];
        }
      }
    }
    if (dp[TARGET]) {
      console.log('\n✅ Combinação encontrada:');
      dp[TARGET].forEach(idx => {
        const r = intrusos[idx];
        console.log(`   ID ${r.id} | ${r.data} | R$ ${Number(r.despesas).toFixed(2)} | ${r.historico}`);
      });
    } else {
      console.log('   Nenhuma combinação exata encontrada para R$ 267,81.');
    }
  }
}

run().catch(console.error);
