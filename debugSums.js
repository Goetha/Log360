import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://lpcxpytidoyzcbfiqsll.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxwY3hweXRpZG95emNiZmlxc2xsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0NzA5Mjg1NCwiZXhwIjoyMDYyNjY4ODU0fQ.x4HpVhaFtNgKpnBQ65mxqNKeHJbRoSBbrwuGcqCGzN0';
const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  // Fetch all records
  let allData = [];
  let from = 0;
  const limit = 1000;
  while (true) {
    const { data, error } = await supabase
      .from('lancamentos_conta_corrente')
      .select('receitas, despesas, saldo, data, historico, competencia')
      .order('data', { ascending: true })
      .order('created_at', { ascending: true })
      .range(from, from + limit - 1);
    if (error) { console.error(error); break; }
    allData.push(...data);
    if (data.length < limit) break;
    from += limit;
  }

  console.log(`Total records: ${allData.length}`);

  const totalReceitas = allData.reduce((s, r) => s + (Number(r.receitas) || 0), 0);
  const totalDespesas = allData.reduce((s, r) => s + (Number(r.despesas) || 0), 0);
  console.log(`Sum Receitas: ${totalReceitas.toFixed(2)}`);
  console.log(`Sum Despesas: ${totalDespesas.toFixed(2)}`);
  console.log(`Receitas - Despesas: ${(totalReceitas - totalDespesas).toFixed(2)}`);

  // Last record saldo
  const lastRecord = allData[allData.length - 1];
  console.log(`Last record saldo: ${lastRecord.saldo}`);
  console.log(`Last record data: ${lastRecord.data}`);

  // Check if competencia has numeric values that got mis-parsed
  const badComp = allData.filter(r => r.competencia && r.competencia.match(/^\d/));
  console.log(`\nRecords with numeric competencia: ${badComp.length}`);
  if (badComp.length > 0) {
    console.log('Examples:', badComp.slice(0, 5).map(r => ({ competencia: r.competencia, data: r.data, historico: r.historico, despesas: r.despesas })));
  }

  // Check expected vs actual
  console.log(`\nExpected despesas: 6864205.70`);
  console.log(`Actual despesas:   ${totalDespesas.toFixed(2)}`);
  console.log(`Difference:        ${(totalDespesas - 6864205.70).toFixed(2)}`);
}

run();
