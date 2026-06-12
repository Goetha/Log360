import { createClient } from '@supabase/supabase-js';
const supabase = createClient('https://lpcxpytidoyzcbfiqsll.supabase.co', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxwY3hweXRpZG95emNiZmlxc2xsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0NzA5Mjg1NCwiZXhwIjoyMDYyNjY4ODU0fQ.x4HpVhaFtNgKpnBQ65mxqNKeHJbRoSBbrwuGcqCGzN0');
async function run() {
  // Insert a dummy row to see the schema error for each field
  const { data, error } = await supabase.from('lancamentos_contas_receber').select('*').limit(1);
  if (error) console.error(error.message);
  else if (data.length > 0) console.log('Columns:', Object.keys(data[0]).join(', '));
  else {
    // Table is empty - try inserting minimal row to discover schema
    const { error: e2 } = await supabase.from('lancamentos_contas_receber').insert({ empresa_id: 'a0000000-0000-0000-0000-000000000001', data: '2024-01-01' });
    console.error('Insert error (reveals schema):', e2?.message);
  }
}
run();
