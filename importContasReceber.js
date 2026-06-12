import fs from 'fs';
import csv from 'csv-parser';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://lpcxpytidoyzcbfiqsll.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxwY3hweXRpZG95emNiZmlxc2xsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0NzA5Mjg1NCwiZXhwIjoyMDYyNjY4ODU0fQ.x4HpVhaFtNgKpnBQ65mxqNKeHJbRoSBbrwuGcqCGzN0';
const supabase = createClient(supabaseUrl, supabaseKey);

const CSV_FILE = '/Users/mac/Downloads/CONTA CORRENTE RIO LOG (17) (1) - CONTAS A RECEBER.csv';

const parseNumber = (val) => {
  if (!val) return null;
  const str = String(val).replace(/R\$|\./g, '').replace(',', '.').trim();
  const num = parseFloat(str);
  return isNaN(num) ? null : num;
};

const parseDate = (val) => {
  if (!val) return null;
  // Remove time portion if present (e.g. "27/02/24 14:30" → "27/02/24")
  const str = String(val).trim().split(' ')[0];
  // Must look like DD/MM/YY or DD/MM/YYYY
  if (!str.match(/^\d{2}\/\d{2}\/\d{2,4}$/)) return null;
  const parts = str.split('/');
  let year = parts[2];
  if (year.length === 2) year = `20${year}`;
  const month = parts[1].padStart(2, '0');
  const day = parts[0].padStart(2, '0');
  // Basic sanity check
  const d = new Date(`${year}-${month}-${day}`);
  if (isNaN(d.getTime())) return null;
  return `${year}-${month}-${day}`;
};

async function run() {
  const { data: empresas } = await supabase.from('empresas').select('id').limit(1);
  if (!empresas?.length) return console.log('No empresa found');
  const empresa_id = empresas[0].id;

  // Build parceiros map (by nome uppercase)
  const { data: parceirosList } = await supabase.from('parceiros').select('id, nome').eq('empresa_id', empresa_id);
  const parceirosMap = new Map();
  parceirosList?.forEach(p => parceirosMap.set(p.nome.toUpperCase().trim(), p.id));

  const records = [];

  console.log('Reading CSV...');
  fs.createReadStream(CSV_FILE)
    .pipe(csv({
      skipLines: 1, // skip the totals row (line 2)
      headers: [
        'DATA', 'DOC_MAGNA', 'DOC_RIOLOG', 'PAGADOR', 'CLIENTE',
        'PLACA', 'ORIGEM', 'DESTINO', 'PESO', 'TEMPERATURA',
        'KM', 'META', 'LTS_META', 'AGENDA', 'CHEGADA',
        'DESCARGA', 'VENCIMENTO', 'ICMS', 'SEGURO', 'OBS',
        'RS_RECEBER_SICMS', 'BLANK', 'RS_RECEBIDO', 'DESC_ACRESCIMOS', 'SALDO',
        'DATA_RECEBIMENTO'
      ]
    }))
    .on('data', (row) => {
      const dataStr = (row.DATA || '').trim();
      if (!dataStr.match(/^\d{2}\/\d{2}\/\d{4}$/)) return;

      const dateStr = parseDate(dataStr);
      if (!dateStr) return;

      const pagadorNome = (row.PAGADOR || '').trim().toUpperCase();
      const clienteNome = (row.CLIENTE || '').trim().toUpperCase();

      const pagadorId = parceirosMap.get(pagadorNome) || null;
      const clienteId = parceirosMap.get(clienteNome) || null;

      records.push({
        empresa_id,
        data: dateStr,
        doc_magna: (row.DOC_MAGNA || '').trim() || null,
        doc_riolog: (row.DOC_RIOLOG || '').trim() || null,
        pagador_id: pagadorId,
        cliente_id: clienteId,
        placa: (row.PLACA || '').trim() || null,
        origem: (row.ORIGEM || '').trim() || null,
        destino: (row.DESTINO || '').trim() || null,
        peso: parseNumber(row.PESO),
        temperatura: parseNumber(row.TEMPERATURA),
        km: parseNumber(row.KM),
        meta_consumo: parseNumber(row.META),
        litros_meta: parseNumber(row.LTS_META),
        data_agenda: parseDate(row.AGENDA),
        data_chegada: parseDate(row.CHEGADA),
        data_descarga: parseDate(row.DESCARGA),
        data_vencimento: parseDate(row.VENCIMENTO),
        valor_icms: parseNumber(row.ICMS) || 0,
        valor_seguro: parseNumber(row.SEGURO) || 0,
        valor_receber_sicms: parseNumber(row.RS_RECEBER_SICMS) || 0,
        valor_recebido: parseNumber(row.RS_RECEBIDO) || 0,
        descontos_acrescimos: parseNumber(row.DESC_ACRESCIMOS) || 0,
        saldo: parseNumber(row.SALDO) || 0,
        data_recebimento: parseDate(row.DATA_RECEBIMENTO),
      });
    })
    .on('end', async () => {
      console.log(`Parsed ${records.length} records. Uploading to lancamentos_contas_receber...`);

      // Limpar antes de importar
      const { error: delError } = await supabase
        .from('lancamentos_contas_receber')
        .delete()
        .eq('empresa_id', empresa_id);
      if (delError) console.error('Delete error:', delError.message);

      const batchSize = 500;
      for (let i = 0; i < records.length; i += batchSize) {
        const batch = records.slice(i, i + batchSize);
        const { error } = await supabase.from('lancamentos_contas_receber').insert(batch);
        if (error) {
          console.error(`Error at batch ${i}:`, error.message);
        } else {
          console.log(`Inserted ${i} → ${i + batch.length}`);
        }
      }
      console.log('Done!');
    });
}

run();
