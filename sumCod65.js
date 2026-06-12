import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://lpcxpytidoyzcbfiqsll.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxwY3hweXRpZG95emNiZmlxc2xsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0NzA5Mjg1NCwiZXhwIjoyMDYyNjY4ODU0fQ.x4HpVhaFtNgKpnBQ65mxqNKeHJbRoSBbrwuGcqCGzN0';
const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  const { data: empresas } = await supabase.from('empresas').select('id').limit(1);
  const empresaId = empresas[0].id;

  const { data: planoContas } = await supabase.from('plano_contas').select('id').eq('codigo', '65').eq('empresa_id', empresaId);
  const idsPlanoConta = planoContas.map(p => p.id);

  const { data, error } = await supabase
    .from('lancamentos_conta_corrente')
    .select('id, despesas')
    .eq('empresa_id', empresaId)
    .in('plano_conta_id', idsPlanoConta);

  let sum = 0;
  data.forEach(r => sum += Number(r.despesas));

  console.log(`Qtd real no banco: ${data.length}`);
  console.log(`Soma real no banco: ${sum.toFixed(2)}`);
}

run();
