import fs from 'fs';
import csv from 'csv-parser';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://lpcxpytidoyzcbfiqsll.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxwY3hweXRpZG95emNiZmlxc2xsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0NzA5Mjg1NCwiZXhwIjoyMDYyNjY4ODU0fQ.x4HpVhaFtNgKpnBQ65mxqNKeHJbRoSBbrwuGcqCGzN0';
const supabase = createClient(supabaseUrl, supabaseKey);

const CSV_FILE = '/Users/mac/Downloads/CONTA CORRENTE RIO LOG (17) (1) - CUSTO DE CAPITAL.csv';

const parseNumber = (val) => {
  if (!val) return null;
  // Handle formatted strings like "R$ 50.000,00" or "-15.845,79" or "27,67"
  const str = String(val).replace(/R\$|\./g, '').replace(',', '.').trim();
  const num = parseFloat(str);
  return isNaN(num) ? null : num;
};

const parseDate = (val) => {
  if (!val) return null;
  const str = String(val).trim().split(' ')[0];
  if (!str.match(/^\d{2}\/\d{2}\/\d{2,4}$/)) return null;
  const parts = str.split('/');
  let year = parts[2];
  if (year.length === 2) year = `20${year}`;
  const month = parts[1].padStart(2, '0');
  const day = parts[0].padStart(2, '0');
  const d = new Date(`${year}-${month}-${day}`);
  if (isNaN(d.getTime())) return null;
  return `${year}-${month}-${day}`;
};

async function run() {
  const { data: empresas } = await supabase.from('empresas').select('id').limit(1);
  if (!empresas?.length) return console.log('No empresa found');
  const empresa_id = empresas[0].id;

  const records = [];

  console.log('Reading CSV...');
  fs.createReadStream(CSV_FILE)
    .pipe(csv({ headers: false }))
    .on('data', (row) => {
      const dataStr = (row['0'] || '').trim();
      if (!dataStr.match(/^\d{2}\/\d{2}\/\d{4}$/)) return;

      const dateStr = parseDate(dataStr);
      if (!dateStr) return;

      const valorAporte = parseNumber(row['2']) || 0;
      const periodoMeses = parseNumber(row['3']) || 0;
      
      // We will also import custo_capital as it is on the spreadsheet, 
      // although the app calculates it automatically as well, but we should save the exact DB row
      const custoCapital = parseNumber(row['4']) || 0;

      records.push({
        empresa_id,
        data_aporte: dateStr,
        historico: (row['1'] || '').trim(),
        valor_aporte: valorAporte,
        periodo_meses: periodoMeses,
        custo_capital: custoCapital,
        conciliado: false
      });
    })
    .on('end', async () => {
      console.log(`Parsed ${records.length} records. Uploading to lancamentos_custo_capital...`);

      const { error: delError } = await supabase
        .from('lancamentos_custo_capital')
        .delete()
        .eq('empresa_id', empresa_id);
      if (delError) console.error('Delete error:', delError.message);

      const batchSize = 500;
      for (let i = 0; i < records.length; i += batchSize) {
        const batch = records.slice(i, i + batchSize);
        const { error } = await supabase.from('lancamentos_custo_capital').insert(batch);
        if (error) {
          console.error(`Error at batch ${i}:`, error.message);
        } else {
          console.log(`Inserted ${i} → ${i + batch.length}`);
        }
      }
      
      const totalValor = records.reduce((sum, r) => sum + r.valor_aporte, 0);
      const totalCusto = records.reduce((sum, r) => sum + r.custo_capital, 0);
      console.log(`Total Valor Aporte: R$ ${totalValor.toFixed(2)}`);
      console.log(`Total Custo Capital: R$ ${totalCusto.toFixed(2)}`);
      console.log('Done!');
    });
}

run();
