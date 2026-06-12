import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://lpcxpytidoyzcbfiqsll.supabase.co';
// Usa anon key (igual ao frontend)
const anonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxwY3hweXRpZG95emNiZmlxc2xsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDcwOTI4NTQsImV4cCI6MjA2MjY2ODg1NH0.ogbLCotp-vtoiK3FPKHWJdM9GxG86Bwgyu8Ul5d7ZXo';
// Usa service key (bypass RLS)
const serviceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxwY3hweXRpZG95emNiZmlxc2xsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0NzA5Mjg1NCwiZXhwIjoyMDYyNjY4ODU0fQ.x4HpVhaFtNgKpnBQ65mxqNKeHJbRoSBbrwuGcqCGzN0';

const supabase = createClient(supabaseUrl, serviceKey);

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
    } else { break; }
  }
  return allData;
}

async function run() {
  const { data: empresas } = await supabase.from('empresas').select('id').limit(1);
  const empresaId = empresas[0].id;
  console.log('empresa_id:', empresaId);

  // Query do DASHBOARD (com empresa_id, sem dedup)
  const ccDash = await fetchAll(
    supabase.from('lancamentos_conta_corrente')
      .select('id, data, created_at, receitas, despesas, saldo, plano_conta:plano_contas(codigo, nome)')
      .eq('empresa_id', empresaId)
      .order('data', { ascending: false })
      .order('created_at', { ascending: false })
  );

  // Query do LANÇAMENTOS (select *, sem empresa_id filter)
  const ccLanc = await fetchAll(
    supabase.from('lancamentos_conta_corrente')
      .select('*, parceiro:parceiros(id, nome), plano_conta:plano_contas(id, codigo, nome)')
      .order('data', { ascending: false })
      .order('created_at', { ascending: false })
  );

  // Dedup por id
  const dedupDash = [...new Map(ccDash.map(r => [r.id, r])).values()];
  const dedupLanc = [...new Map(ccLanc.map(r => [r.id, r])).values()];

  // Cód 65 em cada
  const cod65Dash = dedupDash.filter(r => String(r.plano_conta?.codigo) === '65' && Number(r.despesas) > 0);
  const cod65Lanc = dedupLanc.filter(r => String(r.plano_conta?.codigo) === '65' && Number(r.despesas) > 0);

  const total65Dash = cod65Dash.reduce((s, r) => s + Number(r.despesas), 0);
  const total65Lanc = cod65Lanc.reduce((s, r) => s + Number(r.despesas), 0);

  console.log(`\n📊 Após dedup por ID:`);
  console.log(`  Dashboard query  — Cód 65: ${cod65Dash.length} registros | R$ ${total65Dash.toFixed(2)}`);
  console.log(`  Lançamentos query — Cód 65: ${cod65Lanc.length} registros | R$ ${total65Lanc.toFixed(2)}`);
  console.log(`  Diferença: R$ ${(total65Dash - total65Lanc).toFixed(2)}`);

  // IDs que estão em um mas não no outro
  const idsLanc = new Set(cod65Lanc.map(r => r.id));
  const idsDash = new Set(cod65Dash.map(r => r.id));
  const soDash = cod65Dash.filter(r => !idsLanc.has(r.id));
  const soLanc = cod65Lanc.filter(r => !idsDash.has(r.id));

  if (soDash.length) {
    console.log(`\n🔴 Cód 65 SÓ no dashboard (${soDash.length}):`);
    soDash.forEach(r => console.log(`  ${r.id} | ${r.data} | R$ ${Number(r.despesas).toFixed(2)}`));
  }
  if (soLanc.length) {
    console.log(`\n🟢 Cód 65 SÓ nos lançamentos (${soLanc.length}):`);
    soLanc.forEach(r => console.log(`  ${r.id} | ${r.data} | R$ ${Number(r.despesas).toFixed(2)}`));
  }
  if (!soDash.length && !soLanc.length) {
    console.log('\n✅ Ambas as queries retornam os MESMOS registros Cód 65 após dedup.');
    console.log('   → O problema é que o dashboard NÃO faz dedup. Precisa deduplcar por ID no useDashboard.');
  }
}

run().catch(console.error);
