import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://lpcxpytidoyzcbfiqsll.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxwY3hweXRpZG95emNiZmlxc2xsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0NzA5Mjg1NCwiZXhwIjoyMDYyNjY4ODU0fQ.x4HpVhaFtNgKpnBQ65mxqNKeHJbRoSBbrwuGcqCGzN0';
const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  const { data: empresas } = await supabase.from('empresas').select('id').limit(1);
  const empresa_id = empresas[0].id;

  // Pega o plano_conta_id do código 65
  const { data: plano } = await supabase
    .from('plano_contas')
    .select('id, codigo, nome')
    .eq('empresa_id', empresa_id)
    .eq('codigo', '65');
  
  console.log('Plano contas Cód 65:', plano);

  if (!plano?.length) return;
  const planoId = plano[0].id;

  // Busca todos os registros
  let allRows = [];
  let page = 0;
  while (true) {
    const { data, error } = await supabase
      .from('lancamentos_conta_corrente')
      .select('id, data, historico, despesas, parceiro:parceiros(nome)')
      .eq('empresa_id', empresa_id)
      .eq('plano_conta_id', planoId)
      .gt('despesas', 0)
      .order('data', { ascending: false })
      .range(page * 1000, (page + 1) * 1000 - 1);
    if (error) throw error;
    if (!data?.length) break;
    allRows = [...allRows, ...data];
    if (data.length < 1000) break;
    page++;
  }

  const total = allRows.reduce((s, r) => s + Number(r.despesas), 0);
  console.log(`\nTotal no banco Cód 65: R$ ${total.toFixed(2)}`);
  console.log(`Quantidade de registros: ${allRows.length}`);

  // Lista os 10 maiores para ver se tem algo suspeito
  const sorted = [...allRows].sort((a, b) => Number(b.despesas) - Number(a.despesas));
  console.log('\n📋 10 maiores despesas Cód 65:');
  sorted.slice(0, 10).forEach(r => {
    console.log(`  ${r.data} | R$ ${Number(r.despesas).toFixed(2)} | ${r.historico} | ${r.parceiro?.nome || '-'}`);
  });

  // Verifica se existe tabela lancamentos_manutencao com registros
  console.log('\n📋 Verificando lancamentos_manutencao...');
  const { data: manut, error: manutErr } = await supabase
    .from('lancamentos_manutencao')
    .select('id, data, despesas')
    .eq('empresa_id', empresa_id)
    .gt('despesas', 0)
    .limit(5);
  
  if (manutErr) {
    console.log('Erro ou tabela não existe:', manutErr.message);
  } else {
    const totalManut = (manut || []).reduce((s, r) => s + Number(r.despesas), 0);
    console.log(`lancamentos_manutencao: ${manut?.length || 0} registros, total R$ ${totalManut.toFixed(2)}`);
    manut?.forEach(r => console.log(`  ${r.data} | R$ ${Number(r.despesas).toFixed(2)}`));
  }
}

run().catch(console.error);
