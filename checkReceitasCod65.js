import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://lpcxpytidoyzcbfiqsll.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxwY3hweXRpZG95emNiZmlxc2xsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0NzA5Mjg1NCwiZXhwIjoyMDYyNjY4ODU0fQ.x4HpVhaFtNgKpnBQ65mxqNKeHJbRoSBbrwuGcqCGzN0';
const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  const { data: empresas } = await supabase.from('empresas').select('id').limit(1);
  const empresa_id = empresas[0].id;

  const { data: plano } = await supabase
    .from('plano_contas').select('id').eq('empresa_id', empresa_id).eq('codigo', '65');
  const planoId = plano[0].id;

  // Busca TODOS os registros Cód 65 — incluindo receitas > 0
  let allRows = [];
  let page = 0;
  while (true) {
    const { data } = await supabase
      .from('lancamentos_conta_corrente')
      .select('id, data, historico, receitas, despesas, parceiro:parceiros(nome)')
      .eq('empresa_id', empresa_id)
      .eq('plano_conta_id', planoId)
      .order('data', { ascending: false })
      .range(page * 1000, (page + 1) * 1000 - 1);
    if (!data?.length) break;
    allRows = [...allRows, ...data];
    if (data.length < 1000) break;
    page++;
  }

  const totalDespesas = allRows.reduce((s, r) => s + Number(r.despesas || 0), 0);
  const totalReceitas = allRows.reduce((s, r) => s + Number(r.receitas || 0), 0);
  const totalLiquido = totalDespesas - totalReceitas;

  console.log(`\n📊 Cód 65 — todos os registros: ${allRows.length}`);
  console.log(`   SUM(despesas):          R$ ${totalDespesas.toFixed(2)}`);
  console.log(`   SUM(receitas):          R$ ${totalReceitas.toFixed(2)}`);
  console.log(`   Líquido (desp - rec):   R$ ${totalLiquido.toFixed(2)}`);
  console.log(`\n   Dashboard mostra: R$ ${totalDespesas.toFixed(2)}`);
  console.log(`   Lançamentos mostra: R$ ${totalLiquido.toFixed(2)}`);
  console.log(`   Diferença: R$ ${(totalDespesas - totalLiquido).toFixed(2)}`);

  // Mostra registros que têm RECEITAS > 0 (estornos/créditos)
  const comReceitas = allRows.filter(r => Number(r.receitas) > 0);
  console.log(`\n🔍 Registros Cód 65 com RECEITAS > 0 (estornos): ${comReceitas.length}`);
  comReceitas.forEach((r, i) => {
    console.log(`  [${i+1}] ID: ${r.id}`);
    console.log(`       Data:      ${r.data}`);
    console.log(`       Parceiro:  ${r.parceiro?.nome || '(sem parceiro)'}`);
    console.log(`       Histórico: ${r.historico}`);
    console.log(`       Receitas:  R$ ${Number(r.receitas).toFixed(2)}`);
    console.log(`       Despesas:  R$ ${Number(r.despesas).toFixed(2)}`);
  });
}

run().catch(console.error);
