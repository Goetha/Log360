import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://lpcxpytidoyzcbfiqsll.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxwY3hweXRpZG95emNiZmlxc2xsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0NzA5Mjg1NCwiZXhwIjoyMDYyNjY4ODU0fQ.x4HpVhaFtNgKpnBQ65mxqNKeHJbRoSBbrwuGcqCGzN0';
const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  const { data: empresas } = await supabase.from('empresas').select('id').limit(1);
  const empresa_id = empresas[0].id;

  // 1. & 2. Fetch all records from database
  let allData = [];
  let from = 0;
  let hasMore = true;
  while (hasMore) {
    const { data } = await supabase
      .from('lancamentos_custo_capital')
      .select('*')
      .eq('empresa_id', empresa_id)
      .range(from, from + 999);
    
    allData = [...allData, ...data];
    if (data.length < 1000) hasMore = false;
    from += 1000;
  }

  // Calculate total
  const totalCustoDb = allData.reduce((sum, r) => sum + (Number(r.custo_capital) || 0), 0);
  console.log(`\n=== 1. BANCO DE DADOS ===`);
  console.log(`Total Registros: ${allData.length}`);
  console.log(`SUM(custo_capital): R$ ${totalCustoDb.toFixed(2)}`);

  // Check for duplicates
  const grouped = {};
  for (const r of allData) {
    const key = `${r.data_aporte}_${r.historico}_${r.valor_aporte}_${r.periodo_aporte}_${r.custo_capital}`;
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(r);
  }
  const duplicates = Object.values(grouped).filter(arr => arr.length > 1);
  console.log(`\n=== 2. DUPLICADOS NO BANCO ===`);
  if (duplicates.length === 0) {
    console.log('Nenhum registro duplicado encontrado.');
  } else {
    duplicates.forEach(arr => {
      console.log(`Duplicado (${arr.length}x): Data: ${arr[0].data_aporte} | Histórico: ${arr[0].historico} | Custo: R$ ${arr[0].custo_capital}`);
    });
  }

  // 3. DP subset sum search for the difference
  // The system shows -254233.97 but we expect -251209.38
  // Difference = 3024.59 (we want to find elements whose absolute value sums to 3024.59)
  const targetInt = Math.round(3024.59 * 100);
  
  const values = allData.map(item => ({
    val: Math.round(Math.abs(Number(item.custo_capital)) * 100),
    item
  })).filter(x => x.val > 0);

  const dp = new Array(targetInt + 1).fill(null);
  dp[0] = [];

  for (let i = 0; i < values.length; i++) {
    const { val } = values[i];
    for (let currentSum = targetInt; currentSum >= val; currentSum--) {
      if (dp[currentSum - val] !== null && dp[currentSum] === null) {
        dp[currentSum] = [...dp[currentSum - val], i];
      }
    }
    if (dp[targetInt] !== null) break;
  }

  console.log(`\n=== 3. BUSCA PELA DIFERENÇA (DP) ===`);
  if (dp[targetInt] !== null) {
    console.log('✅ ENCONTRADA A COMBINAÇÃO EXATA QUE SOMA R$ 3024.59!');
    console.log('Prováveis registros intrusos:');
    let sum = 0;
    for (const idx of dp[targetInt]) {
      const { item } = values[idx];
      console.log(`- ID: ${item.id} | Data: ${item.data_aporte} | Custo: R$ ${item.custo_capital.toFixed(2)} | Histórico: ${item.historico}`);
      sum += Math.abs(item.custo_capital);
    }
    console.log(`Soma exata (absoluta): R$ ${sum.toFixed(2)}`);
  } else {
    console.log('❌ Nenhuma combinação exata de itens soma R$ 3024.59.');
  }
}

run();
