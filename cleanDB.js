import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://lpcxpytidoyzcbfiqsll.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxwY3hweXRpZG95emNiZmlxc2xsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0NzA5Mjg1NCwiZXhwIjoyMDYyNjY4ODU0fQ.x4HpVhaFtNgKpnBQ65mxqNKeHJbRoSBbrwuGcqCGzN0';
const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  console.log('Deleting all records...');
  // The delete requires a filter, we can use neq on an impossible id, or just delete by empresa_id.
  // Getting the first empresa_id:
  const { data: empresas } = await supabase.from('empresas').select('id').limit(1);
  if (empresas && empresas.length > 0) {
    const { error, count } = await supabase
      .from('lancamentos_conta_corrente')
      .delete({ count: 'exact' })
      .eq('empresa_id', empresas[0].id);
    
    if (error) console.error('Error deleting:', error);
    else console.log(`Deleted all records for empresa_id ${empresas[0].id}`);
  }
}

run();
