import fs from 'fs';
import { parse } from 'csv-parse';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://lpcxpytidoyzcbfiqsll.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxwY3hweXRpZG95emNiZmlxc2xsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0NzA5Mjg1NCwiZXhwIjoyMDYyNjY4ODU0fQ.x4HpVhaFtNgKpnBQ65mxqNKeHJbRoSBbrwuGcqCGzN0';
const supabase = createClient(supabaseUrl, supabaseKey);

const EMPRESA_ID = 'a0000000-0000-0000-0000-000000000001'; // Default empresa ID
const FILE_PATH = '/Users/mac/Downloads/CONTA CORRENTE RIO LOG (17) (1).xlsx - CONTA CORRENTE.csv';

// Cache for foreign keys
const parceirosCache = {};
const planoContasCache = {};

function parseCurrency(str) {
  if (!str) return null;
  // Remove R$, spaces, and periods (thousand separators)
  let clean = str.replace(/R\$/g, '').replace(/\s/g, '').replace(/\./g, '');
  // Replace comma with dot
  clean = clean.replace(/,/g, '.');
  const val = parseFloat(clean);
  return isNaN(val) ? null : val;
}

function parseDate(str) {
  if (!str) return null;
  // Format is DD/MM/YYYY
  const parts = str.trim().split('/');
  if (parts.length === 3) {
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  }
  return null;
}

async function getOrCreateParceiro(nome) {
  if (!nome || !nome.trim()) return null;
  const cleanNome = nome.trim();
  if (parceirosCache[cleanNome]) return parceirosCache[cleanNome];

  let { data, error } = await supabase
    .from('parceiros')
    .select('id')
    .eq('nome', cleanNome)
    .eq('empresa_id', EMPRESA_ID)
    .single();

  if (!data) {
    // Create new
    const res = await supabase.from('parceiros').insert({
      empresa_id: EMPRESA_ID,
      nome: cleanNome,
      tipo: 'fornecedor'
    }).select('id').single();
    if (res.error) {
      console.error('Error creating parceiro:', res.error);
      return null;
    }
    data = res.data;
  }
  parceirosCache[cleanNome] = data.id;
  return data.id;
}

async function getOrCreatePlanoConta(codigo, nome) {
  if (!nome || !nome.trim()) return null;
  const cleanNome = nome.trim();
  const cleanCodigo = codigo ? codigo.trim() : '';
  const key = `${cleanCodigo}-${cleanNome}`;
  
  if (planoContasCache[key]) return planoContasCache[key];

  let { data, error } = await supabase
    .from('plano_contas')
    .select('id')
    .eq('nome', cleanNome)
    .eq('empresa_id', EMPRESA_ID)
    .single();

  if (!data && cleanCodigo) {
     const res2 = await supabase
       .from('plano_contas')
       .select('id')
       .eq('codigo', cleanCodigo)
       .eq('empresa_id', EMPRESA_ID)
       .single();
     data = res2.data;
  }

  if (!data) {
    // Create new
    const res = await supabase.from('plano_contas').insert({
      empresa_id: EMPRESA_ID,
      codigo: cleanCodigo || '9.9.99', // generic code if missing
      nome: cleanNome,
      tipo: 'despesa' // Default to despesa if unknown
    }).select('id').single();
    if (res.error) {
      console.error('Error creating plano conta:', res.error);
      return null;
    }
    data = res.data;
  }
  planoContasCache[key] = data.id;
  return data.id;
}

async function processFile() {
  const records = [];
  
  const parser = fs.createReadStream(FILE_PATH).pipe(
    parse({
      from_line: 6, // Skip first 5 lines (header is on line 4, data starts at line 6 typically based on the head output)
      relax_column_count: true,
      skip_empty_lines: true
    })
  );

  for await (const record of parser) {
    const dataStr = record[0];
    if (!dataStr || !dataStr.includes('/')) continue; // Skip lines that don't start with a date

    records.push(record);
  }

  console.log(`Found ${records.length} valid records to import.`);

  for (let i = 0; i < records.length; i++) {
    const row = records[i];
    
    // col 0: DATA (19/02/2024)
    // col 1: Comp.
    // col 2: Nº DOC
    // col 3: PARCEIRO
    // col 4: HISTÓRICO
    // col 5: PLACA
    // col 6: KM
    // col 7: QTDADE
    // col 8: CÓD.
    // col 9: CONTA
    // col 10: RECEITAS
    // col 11: DESPESAS
    // col 12: SALDO
    // col 13: CONCILIADO

    const data = parseDate(row[0]);
    const competencia = row[1]?.trim() || null;
    const documento = row[2]?.trim() || null;
    const parceiroNome = row[3]?.trim();
    const historico = row[4]?.trim() || null;
    const placa = row[5]?.trim() || null;
    const km = parseFloat(row[6]) || null;
    const quantidade = parseFloat(row[7]) || null;
    const codConta = row[8]?.trim();
    const nomeConta = row[9]?.trim();
    const receitas = parseCurrency(row[10]);
    const despesas = parseCurrency(row[11]);
    const conciliadoStr = row[13]?.trim()?.toUpperCase();
    const conciliado = conciliadoStr === 'CONCILIADO';

    const parceiro_id = await getOrCreateParceiro(parceiroNome);
    const plano_conta_id = await getOrCreatePlanoConta(codConta, nomeConta);

    const payload = {
      empresa_id: EMPRESA_ID,
      data,
      competencia,
      documento,
      parceiro_id,
      historico,
      placa,
      km,
      quantidade,
      plano_conta_id,
      receitas,
      despesas
    };

    const { error } = await supabase.from('lancamentos_conta_corrente').insert([payload]);
    if (error) {
      console.error(`Error inserting row ${i+1}:`, error.message);
    } else {
      if (i % 50 === 0) console.log(`Imported ${i+1}/${records.length} rows...`);
    }
  }

  console.log('Import completed successfully!');
}

processFile().catch(console.error);
