import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://lpcxpytidoyzcbfiqsll.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxwY3hweXRpZG95emNiZmlxc2xsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0NzA5Mjg1NCwiZXhwIjoyMDYyNjY4ODU0fQ.x4HpVhaFtNgKpnBQ65mxqNKeHJbRoSBbrwuGcqCGzN0';
const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  const { count: totalCount } = await supabase.from('lancamentos_conta_corrente').select('*', { count: 'exact', head: true });
  const { count: missingCount } = await supabase.from('lancamentos_conta_corrente').select('*', { count: 'exact', head: true }).is('plano_conta_id', null);
  
  console.log(`Total records: ${totalCount}`);
  console.log(`Records missing plano_conta_id: ${missingCount}`);
}

run();
