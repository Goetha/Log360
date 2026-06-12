import fs from 'fs';
import csv from 'csv-parser';

const CSV1 = '/Users/mac/Downloads/CONTA CORRENTE RIO LOG (17) (1) - CONTA CORRENTE (1).csv'; // versão antiga (importada no banco)
const CSV2 = '/Users/mac/Downloads/CONTA CORRENTE RIO LOG (17) (1) - CONTA CORRENTE (2).csv'; // versão nova (correta)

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

const readCsv = (file) => new Promise((resolve, reject) => {
  const rows = [];
  fs.createReadStream(file)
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
      rows.push({
        data: parseDate(dataStr),
        parceiro: (row.PARCEIRO || '').trim(),
        historico: (row.HISTORICO || '').trim(),
        despesas,
      });
    })
    .on('end', () => resolve(rows))
    .on('error', reject);
});

async function run() {
  const [rows1, rows2] = await Promise.all([readCsv(CSV1), readCsv(CSV2)]);

  const total1 = rows1.reduce((s, r) => s + r.despesas, 0);
  const total2 = rows2.reduce((s, r) => s + r.despesas, 0);

  console.log(`CSV (1) — total Cód 65: R$ ${total1.toFixed(2)} — ${rows1.length} linhas`);
  console.log(`CSV (2) — total Cód 65: R$ ${total2.toFixed(2)} — ${rows2.length} linhas`);
  console.log(`Diferença: R$ ${(total1 - total2).toFixed(2)}\n`);

  // Encontra linhas que estão no CSV1 mas não no CSV2 (intrusas)
  const used2 = new Array(rows2.length).fill(false);
  const soNoCSV1 = [];

  for (const r1 of rows1) {
    let matched = false;
    for (let j = 0; j < rows2.length; j++) {
      if (used2[j]) continue;
      if (rows2[j].data === r1.data && Math.abs(rows2[j].despesas - r1.despesas) < 0.01) {
        used2[j] = true;
        matched = true;
        break;
      }
    }
    if (!matched) soNoCSV1.push(r1);
  }

  // Linhas que estão no CSV2 mas não no CSV1 (faltando)
  const rows1used = new Array(rows1.length).fill(false);
  const soNoCSV2 = [];
  for (const r2 of rows2) {
    let matched = false;
    for (let j = 0; j < rows1.length; j++) {
      if (rows1used[j]) continue;
      if (rows1[j].data === r2.data && Math.abs(rows1[j].despesas - r2.despesas) < 0.01) {
        rows1used[j] = true;
        matched = true;
        break;
      }
    }
    if (!matched) soNoCSV2.push(r2);
  }

  console.log(`🔴 Linhas SOMENTE no CSV (1) — intrusas no banco: ${soNoCSV1.length}`);
  soNoCSV1.forEach((r, i) => {
    console.log(`  [${i+1}] ${r.data} | ${r.parceiro || '(sem parceiro)'} | ${r.historico} | R$ ${r.despesas.toFixed(2)}`);
  });
  const totalIntrusos = soNoCSV1.reduce((s, r) => s + r.despesas, 0);
  if (soNoCSV1.length) console.log(`  → Total intrusos: R$ ${totalIntrusos.toFixed(2)}\n`);

  console.log(`🟢 Linhas SOMENTE no CSV (2) — ausentes no banco: ${soNoCSV2.length}`);
  soNoCSV2.forEach((r, i) => {
    console.log(`  [${i+1}] ${r.data} | ${r.parceiro || '(sem parceiro)'} | ${r.historico} | R$ ${r.despesas.toFixed(2)}`);
  });
}

run().catch(console.error);
