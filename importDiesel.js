import fs from 'fs';
import csv from 'csv-parser';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://lpcxpytidoyzcbfiqsll.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxwY3hweXRpZG95emNiZmlxc2xsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0NzA5Mjg1NCwiZXhwIjoyMDYyNjY4ODU0fQ.x4HpVhaFtNgKpnBQ65mxqNKeHJbRoSBbrwuGcqCGzN0';
const supabase = createClient(supabaseUrl, supabaseKey);

const CSV_FILE = '/Users/mac/Downloads/CONTA CORRENTE RIO LOG (17) (1) - CONTAS A PAGAR DIESEL.csv';

const parseNumber = (val) => {
  if (!val) return null;
  if (typeof val === 'number') return val;
  const str = String(val).replace(/R\$|\./g, '').replace(',', '.').trim();
  const num = parseFloat(str);
  return isNaN(num) ? null : num;
};

const parseDate = (val) => {
  if (!val) return null;
  const parts = String(val).trim().split('/');
  if (parts.length === 3) {
    let year = parts[2];
    if (year.length === 2) {
      year = `20${year}`;
    }
    return `${year}-${parts[1]}-${parts[0]}`;
  }
  return null;
};

async function run() {
  const { data: empresas } = await supabase.from('empresas').select('id').limit(1);
  if (!empresas || empresas.length === 0) return console.log('No empresa found');
  const empresa_id = empresas[0].id;

  const { data: parceirosList } = await supabase.from('parceiros').select('id, nome').eq('empresa_id', empresa_id);
  const parceirosMap = new Map();
  parceirosList?.forEach(p => parceirosMap.set(p.nome.toUpperCase(), p.id));

  const records = [];
  
  console.log('Reading CSV...');
  fs.createReadStream(CSV_FILE)
    .pipe(csv({
      skipLines: 2, // skip line 1 (headers) and line 2 (sums/blanks)
      headers: ['DATA_EMISSAO', 'DATA_PAGAMENTO', 'BLANK', 'DOCUMENTO', 'FORNECEDOR', 'OBS', 'PLACA', 'KM', 'QUANTIDADE', 'RS_A_PAGAR', 'RS_UNIT', 'NEG', 'MEDIA', 'RS_PAGO', 'DESCONTO', 'SALDO', 'DATA_VCTO', 'EXTRA']
    }))
    .on('data', (row) => {
      const dataStr = row.DATA_EMISSAO ? row.DATA_EMISSAO.trim() : '';
      if (!dataStr || !dataStr.match(/^\d{2}\/\d{2}\/\d{4}$/)) return;

      const dateStr = parseDate(dataStr);
      if (!dateStr) return;

      const fornecedorNome = (row.FORNECEDOR || '').trim().toUpperCase();
      let parceiroId = null;
      if (fornecedorNome) {
        parceiroId = parceirosMap.get(fornecedorNome) || null;
      }

      const km = parseNumber(row.KM);
      const quantidade = parseNumber(row.QUANTIDADE);
      const valor_a_pagar = parseNumber(row.RS_A_PAGAR) || 0;
      const valor_unitario = parseNumber(row.RS_UNIT);
      const valor_pago = parseNumber(row.RS_PAGO) || 0;
      const desconto = parseNumber(row.DESCONTO) || 0;
      const saldo = parseNumber(row.SALDO) || 0;
      const media_consumo = parseNumber(row.MEDIA);

      records.push({
        empresa_id,
        data_emissao: dateStr,
        data_pagamento: parseDate(row.DATA_PAGAMENTO),
        documento: (row.DOCUMENTO || '').trim() || null,
        fornecedor_id: parceiroId,
        observacao: (row.OBS || '').trim() || null,
        placa: (row.PLACA || '').trim() || null,
        km,
        quantidade,
        valor_a_pagar,
        valor_unitario,
        negociacao: (row.NEG || '').trim() || null,
        media_consumo,
        valor_pago,
        desconto,
        saldo,
        data_vencimento: parseDate(row.DATA_VCTO),
      });
    })
    .on('end', async () => {
      console.log(`Parsed ${records.length} records. Uploading to lancamentos_diesel...`);

      // Deletar antigos
      await supabase.from('lancamentos_diesel').delete({ count: 'exact' }).eq('empresa_id', empresa_id);
      
      const batchSize = 500;
      for (let i = 0; i < records.length; i += batchSize) {
        const batch = records.slice(i, i + batchSize);
        const { error } = await supabase.from('lancamentos_diesel').insert(batch);
        if (error) {
          console.error(`Error inserting batch ${i}:`, error.message);
        } else {
          console.log(`Inserted batch ${i} to ${i + batch.length}`);
        }
      }
      console.log('Import finished!');
    });
}

run();
