import { createClient } from '@supabase/supabase-js';
const supabase = createClient('https://lpcxpytidoyzcbfiqsll.supabase.co', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxwY3hweXRpZG95emNiZmlxc2xsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0NzA5Mjg1NCwiZXhwIjoyMDYyNjY4ODU0fQ.x4HpVhaFtNgKpnBQ65mxqNKeHJbRoSBbrwuGcqCGzN0');
async function run() {
  const { data, error } = await supabase.from('lancamentos_manutencao').select('*').limit(1);
  if (data) {
    console.log('Columns:', data.length > 0 ? Object.keys(data[0]).join(', ') : 'Empty table');
    if (data.length === 0) {
      const { error: e } = await supabase.from('lancamentos_manutencao').insert({ data: '2024-01-01' });
      console.log('Insert error:', e?.message);
    }
  } else {
    console.error('Select error:', error?.message);
  }
}
run();
