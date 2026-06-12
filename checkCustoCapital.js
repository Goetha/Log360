import { createClient } from '@supabase/supabase-js';
const supabase = createClient('https://lpcxpytidoyzcbfiqsll.supabase.co', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxwY3hweXRpZG95emNiZmlxc2xsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0NzA5Mjg1NCwiZXhwIjoyMDYyNjY4ODU0fQ.x4HpVhaFtNgKpnBQ65mxqNKeHJbRoSBbrwuGcqCGzN0');
async function run() {
  const { data, error } = await supabase.from('lancamentos_custo_capital').select('*').limit(1);
  if (data && data.length > 0) {
    console.log('Columns:', Object.keys(data[0]).join(', '));
  } else {
    const { error: e } = await supabase.from('lancamentos_custo_capital').insert({ data: '2024-01-01' });
    console.log('Insert error:', e?.message || 'table might not exist');
  }
}
run();
