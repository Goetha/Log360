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
    } else {
      break;
    }
  }
  return allData;
}

async function run() {
  const { data: empresas } = await supabase.from('empresas').select('id').limit(1);
  const empresaId = empresas[0].id;

  const ccData = await fetchAll(
    supabase.from('lancamentos_conta_corrente')
      .select('id, data, created_at, receitas, despesas, saldo, plano_conta:plano_contas(codigo, nome)')
      .eq('empresa_id', empresaId)
      .order('data', { ascending: false })
      .order('created_at', { ascending: false })
  );

  // Acha os IDs duplicados
  const seen = new Map();
  const duplicados = [];
  for (const r of ccData) {
    if (seen.has(r.id)) {
      duplicados.push(r);
    } else {
      seen.set(r.id, r);
    }
  }

  console.log(`\n🔴 Registros DUPLICADOS pela paginação do fetchAll: ${duplicados.length}`);
  duplicados.forEach((r, i) => {
    console.log(`\n  [${i+1}] ID: ${r.id}`);
    console.log(`       Data:      ${r.data}`);
    console.log(`       created_at: ${r.created_at}`);
    console.log(`       Cód:       ${r.plano_conta?.codigo || '(sem código)'}`);
    console.log(`       Receitas:  R$ ${Number(r.receitas).toFixed(2)}`);
    console.log(`       Despesas:  R$ ${Number(r.despesas).toFixed(2)}`);
  });

  const totalDup = duplicados.reduce((s, r) => s + Number(r.despesas), 0);
  console.log(`\n   Total despesas dos duplicados: R$ ${totalDup.toFixed(2)}`);
  console.log(`   Isso explica a diferença de R$ 267,81? ${Math.abs(totalDup - 267.81) < 0.01 ? '✅ SIM!' : '❌ Não exato — ver abaixo'}`);

  // Em qual virada de página acontece o duplicado?
  console.log('\n📋 Verificando em qual página o registro aparece duplicado...');
  for (let p = 0; p < 4; p++) {
    const { data } = await supabase
      .from('lancamentos_conta_corrente')
      .select('id, data, created_at, despesas, plano_conta:plano_contas(codigo)')
      .eq('empresa_id', empresaId)
      .order('data', { ascending: false })
      .order('created_at', { ascending: false })
      .range(p * 1000, p * 1000 + 4);
    
    const dupId = duplicados[0]?.id;
    const found = data?.find(r => r.id === dupId);
    if (found) console.log(`  → Duplicado encontrado na página ${p} (offset ${p*1000})`);
  }

  // Solução: adicionar .order('id') como tiebreaker no useDashboard
  console.log('\n✅ SOLUÇÃO: Adicionar .order("id") como tiebreaker no fetchAll do useDashboard evita a duplicação na paginação.');
}

run().catch(console.error);
