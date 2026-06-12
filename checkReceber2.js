import { createClient } from '@supabase/supabase-js';
const supabase = createClient('https://lpcxpytidoyzcbfiqsll.supabase.co', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxwY3hweXRpZG95emNiZmlxc2xsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0NzA5Mjg1NCwiZXhwIjoyMDYyNjY4ODU0fQ.x4HpVhaFtNgKpnBQ65mxqNKeHJbRoSBbrwuGcqCGzN0');
async function run() {
  const { data, error } = await supabase.from('lancamentos_contas_receber').select('*').limit(5);
  if (error) { console.error(error.message); return; }
  if (data.length > 0) console.log('Columns:', Object.keys(data[0]).join('\n'));
  else console.log('Empty table — checking via count');
  const { count } = await supabase.from('lancamentos_contas_receber').select('*', { count: 'exact', head: true });
  console.log('Count:', count);
}
run();
