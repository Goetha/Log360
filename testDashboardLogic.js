import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://lpcxpytidoyzcbfiqsll.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxwY3hweXRpZG95emNiZmlxc2xsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0NzA5Mjg1NCwiZXhwIjoyMDYyNjY4ODU0fQ.x4HpVhaFtNgKpnBQ65mxqNKeHJbRoSBbrwuGcqCGzN0';
const supabase = createClient(supabaseUrl, supabaseKey);

async function fetchAll(query) {
  let allData = [];
  let page = 0;
  const pageSize = 1000;
  while (true) {
    const { data, error } = await query.range(page * pageSize, (page + 1) * pageSize - 1);
    if (error) throw error;
    if (data && data.length > 0) {
      allData = [...allData, ...data];
      if (data.length < pageSize) break;
      page++;
    } else {
      break;
    }
  }
  return allData;
}

async function run() {
  const { data: empresas } = await supabase.from('empresas').select('id').limit(1);
  const empresaId = empresas[0].id;

  const contaCorrente = await fetchAll(
    supabase.from('lancamentos_conta_corrente')
      .select('id, data, created_at, receitas, despesas, saldo, plano_conta:plano_contas(codigo, nome)')
      .eq('empresa_id', empresaId)
      .order('data', { ascending: false })
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
  );

  const map = {};
  contaCorrente.forEach(r => {
    const cod = r.plano_conta?.codigo;
    const nome = r.plano_conta?.nome;
    if (cod && Number(r.despesas) > 0) {
      if (!map[cod]) map[cod] = { codigo: cod, nome: nome || '', total: 0, items: [] };
      map[cod].total += Number(r.despesas);
      map[cod].items.push(r);
    }
  });

  const allExpenseCodes = Object.values(map).sort((a,b) => Number(a.codigo) - Number(b.codigo));
  
  const cod65 = allExpenseCodes.find(c => String(c.codigo) === '65');
  console.log(`Cód 65 Total pela lógica do Dashboard: ${cod65 ? cod65.total.toFixed(2) : 0}`);
  
  if (cod65) {
      console.log(`Qtd Itens: ${cod65.items.length}`);
      const ids = cod65.items.map(i => i.id);
      const uniqueIds = new Set(ids);
      console.log(`Duplicados no JS do Dashboard: ${ids.length - uniqueIds.size}`);
  }
}

run();
