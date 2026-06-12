import { createClient } from '@supabase/supabase-js';
const supabase = createClient('https://lpcxpytidoyzcbfiqsll.supabase.co', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxwY3hweXRpZG95emNiZmlxc2xsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0NzA5Mjg1NCwiZXhwIjoyMDYyNjY4ODU0fQ.x4HpVhaFtNgKpnBQ65mxqNKeHJbRoSBbrwuGcqCGzN0');
async function run() {
  const { data, error } = await supabase.rpc('get_table_columns', { table_name: 'lancamentos_manutencao' });
  if (error) {
    // If rpc fails, try selecting with a wrong column to trigger an error message that lists columns
    const { error: e2 } = await supabase.from('lancamentos_manutencao').select('coluna_falsa');
    console.error('Columns error:', e2?.message);
  } else {
    console.log(data);
  }
}
run();
