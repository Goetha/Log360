import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://lpcxpytidoyzcbfiqsll.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxwY3hweXRpZG95emNiZmlxc2xsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0NzA5Mjg1NCwiZXhwIjoyMDYyNjY4ODU0fQ.x4HpVhaFtNgKpnBQ65mxqNKeHJbRoSBbrwuGcqCGzN0';
const supabase = createClient(supabaseUrl, supabaseKey);

// Replica EXATAMENTE o fetchAll do useDashboard.js
async function fetchAll(query) {
  let allData = [];
  let page = 0;
  const pageSize = 1000;
  while (true) {
    const { data, error } = await query.range(page * pageSize, (page + 1) * pageSize - 1);
    if (error) throw error;
    if (data && data.length > 0) {
      allData = [...allData, ...data];
      if (data.length < pageSize) break;
      page++;
    } else {
      break;
    }
  }
  return allData;
}

async function run() {
  const { data: empresas } = await supabase.from('empresas').select('id').limit(1);
  const empresaId = empresas[0].id;

  console.log('Replicando fetchAll do useDashboard...');
  const ccData = await fetchAll(
    supabase.from('lancamentos_conta_corrente')
      .select('id, data, created_at, receitas, despesas, saldo, plano_conta:plano_contas(codigo, nome)')
      .eq('empresa_id', empresaId)
      .order('data', { ascending: false })
      .order('created_at', { ascending: false })
  );

  console.log(`Total de registros CC buscados: ${ccData.length}`);

  // Filtra Cód 65 igual o Dashboard faz
  const cod65 = ccData.filter(r => String(r.plano_conta?.codigo) === '65' && Number(r.despesas) > 0);
  const total65 = cod65.reduce((s, r) => s + Number(r.despesas), 0);

  console.log(`Registros Cód 65 (despesas > 0): ${cod65.length}`);
  console.log(`Total Cód 65 pelo mesmo fetchAll do dashboard: R$ ${total65.toFixed(2)}`);
  console.log(`\nEsperado: R$ 238.471,90`);
  console.log(`Diferença: R$ ${(total65 - 238471.90).toFixed(2)}`);

  // Verifica se há IDs duplicados
  const ids = ccData.map(r => r.id);
  const uniqueIds = new Set(ids);
  if (ids.length !== uniqueIds.size) {
    console.log(`\n⚠️ ATENÇÃO: ${ids.length - uniqueIds.size} registros DUPLICADOS detectados no resultado da query!`);
  } else {
    console.log(`\n✅ Sem duplicatas no resultado da query.`);
  }

  // Verifica se há Cód 65 com id duplicado
  const ids65 = cod65.map(r => r.id);
  const uniqueIds65 = new Set(ids65);
  if (ids65.length !== uniqueIds65.size) {
    console.log(`⚠️ ATENÇÃO: ${ids65.length - uniqueIds65.size} registros Cód 65 DUPLICADOS!`);
  }
}

run().catch(console.error);
