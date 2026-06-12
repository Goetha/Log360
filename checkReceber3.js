import { createClient } from '@supabase/supabase-js';
const supabase = createClient('https://lpcxpytidoyzcbfiqsll.supabase.co', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxwY3hweXRpZG95emNiZmlxc2xsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0NzA5Mjg1NCwiZXhwIjoyMDYyNjY4ODU0fQ.x4HpVhaFtNgKpnBQ65mxqNKeHJbRoSBbrwuGcqCGzN0');
async function run() {
  const { data } = await supabase.from('lancamentos_contas_receber').select('valor_receber_sicms, valor_recebido, saldo');
  const tReceber = data.reduce((s, r) => s + (Number(r.valor_receber_sicms) || 0), 0);
  const tRecebido = data.reduce((s, r) => s + (Number(r.valor_recebido) || 0), 0);
  const tSaldo = data.reduce((s, r) => s + (Number(r.saldo) || 0), 0);
  console.log(`Total registros: ${data.length}`);
  console.log(`Total A Receber (S/ICMS): R$ ${tReceber.toFixed(2)}`);
  console.log(`Total Recebido:           R$ ${tRecebido.toFixed(2)}`);
  console.log(`Total Saldo:              R$ ${tSaldo.toFixed(2)}`);
}
run();
