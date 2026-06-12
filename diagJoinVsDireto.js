import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://lpcxpytidoyzcbfiqsll.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxwY3hweXRpZG95emNiZmlxc2xsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0NzA5Mjg1NCwiZXhwIjoyMDYyNjY4ODU0fQ.x4HpVhaFtNgKpnBQ65mxqNKeHJbRoSBbrwuGcqCGzN0';
const supabase = createClient(supabaseUrl, supabaseKey);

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

  // Verifica se existe mais de um plano_contas com codigo='65'
  const { data: planos65 } = await supabase
    .from('plano_contas')
    .select('id, codigo, nome')
    .eq('empresa_id', empresaId)
    .eq('codigo', '65');
  
  console.log('Plano contas com código 65:', planos65);
  console.log('Quantidade de entradas para código 65:', planos65?.length);

  // Query exata do dashboard (join)
  const ccData = await fetchAll(
    supabase.from('lancamentos_conta_corrente')
      .select('id, data, created_at, receitas, despesas, saldo, plano_conta_id, plano_conta:plano_contas(codigo, nome)')
      .eq('empresa_id', empresaId)
      .order('data', { ascending: false })
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
  );

  // Dedup por id
  const dedup = [...new Map(ccData.map(r => [r.id, r])).values()];

  // Filtra como o dashboard faz — pelo join
  const cod65join = dedup.filter(r => String(r.plano_conta?.codigo) === '65' && Number(r.despesas) > 0);
  const total65join = cod65join.reduce((s, r) => s + Number(r.despesas), 0);

  // Filtra direto pelo plano_conta_id correto
  const planoId65 = planos65?.[0]?.id;
  const cod65direct = dedup.filter(r => r.plano_conta_id === planoId65 && Number(r.despesas) > 0);
  const total65direct = cod65direct.reduce((s, r) => s + Number(r.despesas), 0);

  console.log(`\nFiltro por JOIN (plano_conta.codigo='65'):     ${cod65join.length} registros | R$ ${total65join.toFixed(2)}`);
  console.log(`Filtro por plano_conta_id direto:              ${cod65direct.length} registros | R$ ${total65direct.toFixed(2)}`);

  // Quais IDs estão no join mas NÃO no direto?
  const idsDirect = new Set(cod65direct.map(r => r.id));
  const somenteJoin = cod65join.filter(r => !idsDirect.has(r.id));

  if (somenteJoin.length > 0) {
    console.log(`\n🔴 Registros que aparecem como Cód 65 via JOIN mas têm plano_conta_id DIFERENTE (${somenteJoin.length}):`);
    somenteJoin.forEach(r => {
      console.log(`  ID: ${r.id} | data: ${r.data} | plano_conta_id: ${r.plano_conta_id} | despesas: R$ ${Number(r.despesas).toFixed(2)}`);
    });
    console.log('\n→ Esses são os registros INTRUSOS no total do dashboard.');
  }

  // Quais IDs estão no direto mas NÃO no join?
  const idsJoin = new Set(cod65join.map(r => r.id));
  const somenteDirecto = cod65direct.filter(r => !idsJoin.has(r.id));
  if (somenteDirecto.length > 0) {
    console.log(`\n🟡 Registros com plano_conta_id=Cód65 que NÃO aparecem no join (${somenteDirecto.length}):`);
    somenteDirecto.forEach(r => {
      console.log(`  ID: ${r.id} | data: ${r.data} | plano_conta_id: ${r.plano_conta_id} | despesas: R$ ${Number(r.despesas).toFixed(2)}`);
    });
  }
}

run().catch(console.error);
