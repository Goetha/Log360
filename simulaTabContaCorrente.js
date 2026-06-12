import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://lpcxpytidoyzcbfiqsll.supabase.co';
const serviceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxwY3hweXRpZG95emNiZmlxc2xsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0NzA5Mjg1NCwiZXhwIjoyMDYyNjY4ODU0fQ.x4HpVhaFtNgKpnBQ65mxqNKeHJbRoSBbrwuGcqCGzN0';
const supabase = createClient(supabaseUrl, serviceKey);

async function run() {
  let allData = [];
  let fetchMore = true;
  let from = 0;
  const limit = 1000;

  while (fetchMore) {
    const { data, error } = await supabase
      .from('lancamentos_conta_corrente')
      .select(`
        *,
        parceiro:parceiros(id, nome),
        plano_conta:plano_contas(id, codigo, nome)
      `)
      .order('data', { ascending: false })
      .order('created_at', { ascending: false })
      .range(from, from + limit - 1);

    if (error) throw error;
    
    allData = [...allData, ...(data || [])];
    
    if (data && data.length === limit) {
      from += limit;
    } else {
      fetchMore = false;
    }
  }

  console.log('Total recebido pelo useContaCorrente:', allData.length);
  
  const cod65 = allData.filter(r => String(r.plano_conta?.codigo) === '65' && Number(r.despesas) > 0);
  const total65 = cod65.reduce((acc, row) => acc + (Number(row.despesas) || 0), 0);
  console.log(`Total Cód 65 no useContaCorrente (COM duplicadas paginadas): R$ ${total65.toFixed(2)}`);

  // Dedup in UI using Set or object by id (not explicitly done by React, but let's check)
  // Actually TabContaCorrente DOES NOT dedup! It just renders.
  const uniqueIds = new Set(allData.map(r => r.id));
  console.log('Unique IDs:', uniqueIds.size);
}

run().catch(console.error);
