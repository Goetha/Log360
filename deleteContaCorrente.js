import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://lpcxpytidoyzcbfiqsll.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxwY3hweXRpZG95emNiZmlxc2xsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0NzA5Mjg1NCwiZXhwIjoyMDYyNjY4ODU0fQ.x4HpVhaFtNgKpnBQ65mxqNKeHJbRoSBbrwuGcqCGzN0';
const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  console.log('🗑️  Deletando todos os registros de lancamentos_conta_corrente...');

  const { error } = await supabase
    .from('lancamentos_conta_corrente')
    .delete()
    .not('id', 'is', null); // deleta todos os registros (id nunca é null)

  if (error) {
    console.error('❌ Erro ao deletar:', error.message);
    return;
  }

  console.log('✅ Todos os registros de lancamentos_conta_corrente foram deletados com sucesso!');
}

run().catch(console.error);
