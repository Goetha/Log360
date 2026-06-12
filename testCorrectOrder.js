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

  const dataNoId = await fetchAll(
    supabase.from('lancamentos_conta_corrente')
      .select('id, despesas, plano_conta:plano_contas(codigo)')
      .eq('empresa_id', empresaId)
      .order('data', { ascending: false })
      .order('created_at', { ascending: false })
  );

  const dataWithId = await fetchAll(
    supabase.from('lancamentos_conta_corrente')
      .select('id, despesas, plano_conta:plano_contas(codigo)')
      .eq('empresa_id', empresaId)
      .order('data', { ascending: false })
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
  );

  const cod65NoId = dataNoId.filter(r => String(r.plano_conta?.codigo) === '65');
  const sumNoId = cod65NoId.reduce((s, r) => s + Number(r.despesas), 0);

  const cod65WithId = dataWithId.filter(r => String(r.plano_conta?.codigo) === '65');
  const sumWithId = cod65WithId.reduce((s, r) => s + Number(r.despesas), 0);

  console.log(`SEM .order('id') - Qtd: ${cod65NoId.length}, Soma: ${sumNoId.toFixed(2)}`);
  console.log(`COM .order('id') - Qtd: ${cod65WithId.length}, Soma: ${sumWithId.toFixed(2)}`);

  const idsNoId = cod65NoId.map(r => r.id);
  const uniqueIdsNoId = new Set(idsNoId);
  console.log(`Duplicados SEM .order('id'): ${idsNoId.length - uniqueIdsNoId.size}`);

  const idsWithId = cod65WithId.map(r => r.id);
  const uniqueIdsWithId = new Set(idsWithId);
  console.log(`Duplicados COM .order('id'): ${idsWithId.length - uniqueIdsWithId.size}`);
}

run();
