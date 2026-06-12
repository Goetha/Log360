import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://lpcxpytidoyzcbfiqsll.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxwY3hweXRpZG95emNiZmlxc2xsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0NzA5Mjg1NCwiZXhwIjoyMDYyNjY4ODU0fQ.x4HpVhaFtNgKpnBQ65mxqNKeHJbRoSBbrwuGcqCGzN0';
const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  const { data: empresas } = await supabase.from('empresas').select('id').limit(1);
  if (!empresas || empresas.length === 0) return;
  const empresa_id = empresas[0].id;

  const receitas = [
    { codigo: '1', nome: 'FRETE FR' },
    { codigo: '2', nome: 'FRETES' },
    { codigo: '3', nome: 'RECURSOS ALVARO' },
    { codigo: '4', nome: 'RECURSOS CLODO' },
    { codigo: '5', nome: 'RENDIMENTOS APL. FIN.' },
    { codigo: '6', nome: 'VENDA DE BENS' },
    { codigo: '7', nome: 'DESCONTOS' },
    { codigo: '8', nome: 'REEMBOLSO DE DESPESAS' },
    { codigo: '9', nome: 'EMPRESTIMO FCO F.C' },
    { codigo: '10', nome: 'TRANSFERENCIA' }
  ];

  for (const r of receitas) {
    const { error } = await supabase
      .from('plano_contas')
      .update({ tipo: 'receita', nome: r.nome })
      .eq('empresa_id', empresa_id)
      .eq('codigo', r.codigo);
      
    if (error) {
      console.error(`Error updating code ${r.codigo}:`, error);
    } else {
      console.log(`Updated code ${r.codigo} to receita - ${r.nome}`);
    }
  }
}

run();
