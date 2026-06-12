import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://lpcxpytidoyzcbfiqsll.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxwY3hweXRpZG95emNiZmlxc2xsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0NzA5Mjg1NCwiZXhwIjoyMDYyNjY4ODU0fQ.x4HpVhaFtNgKpnBQ65mxqNKeHJbRoSBbrwuGcqCGzN0';
const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  const { data } = await supabase.from('lancamentos_caixa').select('receitas, despesas, saldo, data, created_at')
    .order('data', { ascending: true })
    .order('created_at', { ascending: true });
  
  if (!data) return;
  const tR = data.reduce((s, r) => s + (Number(r.receitas) || 0), 0);
  const tD = data.reduce((s, r) => s + (Number(r.despesas) || 0), 0);
  console.log(`Receitas: ${tR}`);
  console.log(`Despesas: ${tD}`);
  console.log(`Difference: ${tR - tD}`);
  if (data.length > 0) {
    console.log(`Last Saldo: ${data[data.length-1].saldo}`);
  }
}

run();
