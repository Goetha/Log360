import fs from 'fs';
import csv from 'csv-parser';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = 'https://lpcxpytidoyzcbfiqsll.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxwY3hweXRpZG95emNiZmlxc2xsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0NzA5Mjg1NCwiZXhwIjoyMDYyNjY4ODU0fQ.x4HpVhaFtNgKpnBQ65mxqNKeHJbRoSBbrwuGcqCGzN0';
const supabase = createClient(supabaseUrl, supabaseKey);

// We need an empresa_id for the inserts. Let's get the first one.
async function getEmpresaId() {
  const { data, error } = await supabase.from('empresas').select('id').limit(1);
  if (error || !data.length) throw new Error('No empresa found');
  return data[0].id;
}

// Helper to parse " R$  50.000,00 " into 50000.00
function parseMoney(value) {
  if (!value) return 0;
  const str = String(value).replace(/R\$/g, '').replace(/\./g, '').replace(',', '.').trim();
  const num = parseFloat(str);
  return isNaN(num) ? 0 : num;
}

// Convert "DD/MM/YYYY" to "YYYY-MM-DD"
function parseDate(value) {
  if (!value) return null;
  const parts = String(value).split('/');
  if (parts.length === 3) {
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  }
  return null;
}

async function run() {
  const empresaId = await getEmpresaId();
  
  // Cache for Plano de Contas
  const { data: planoContasDb } = await supabase.from('plano_contas').select('*').eq('empresa_id', empresaId);
  const planoContasMap = new Map();
  planoContasDb?.forEach(pc => {
    planoContasMap.set(`${pc.codigo}-${pc.nome.trim().toLowerCase()}`, pc.id);
  });

  // Cache for Parceiros
  const { data: parceirosDb } = await supabase.from('parceiros').select('*').eq('empresa_id', empresaId);
  const parceirosMap = new Map();
  parceirosDb?.forEach(p => {
    parceirosMap.set(p.nome.trim().toLowerCase(), p.id);
  });

  const results = [];
  const filePath = '/Users/mac/Downloads/CONTA CORRENTE RIO LOG (17) (1).xlsx - CONTA CORRENTE.csv';

  console.log('Reading CSV...');
  fs.createReadStream(filePath)
    .pipe(csv({
      skipLines: 4, // Skip headers
      headers: ['DATA', 'COMP', 'DOC', 'PARCEIRO', 'HISTORICO', 'PLACA', 'KM', 'QTDADE', 'COD', 'CONTA', 'RECEITAS', 'DESPESAS', 'SALDO_CSV', 'BLANK1', 'BLANK2']
    }))
    .on('data', (data) => {
      // Validate if it's a real data row (must have a date)
      if (data.DATA && data.DATA.match(/^\d{2}\/\d{2}\/\d{4}$/)) {
        results.push(data);
      }
    })
    .on('end', async () => {
      console.log(`Parsed ${results.length} rows.`);
      
      const recordsToInsert = [];

      for (let i = 0; i < results.length; i++) {
        const row = results[i];
        
        let plano_conta_id = null;
        if (row.COD && row.CONTA) {
          const key = `${row.COD}-${row.CONTA.trim().toLowerCase()}`;
          if (planoContasMap.has(key)) {
            plano_conta_id = planoContasMap.get(key);
          } else {
            console.log(`Creating Plano de Conta: ${row.COD} - ${row.CONTA}`);
            const { data: newPc, error } = await supabase
              .from('plano_contas')
              .insert({ codigo: row.COD, nome: row.CONTA.trim(), tipo: 'despesa', empresa_id: empresaId })
              .select();
            
            if (error) console.error(error);
            else if (newPc && newPc.length > 0) {
              plano_conta_id = newPc[0].id;
              planoContasMap.set(key, plano_conta_id);
            }
          }
        }

        let parceiro_id = null;
        if (row.PARCEIRO) {
          const pName = row.PARCEIRO.trim().toLowerCase();
          if (parceirosMap.has(pName)) {
            parceiro_id = parceirosMap.get(pName);
          }
          // Note: Instruction #1 was to NOT auto-create parceiros.
        }

        recordsToInsert.push({
          empresa_id: empresaId,
          data: parseDate(row.DATA),
          competencia: row.COMP || null,
          documento: row.DOC || null,
          parceiro_id,
          historico: row.HISTORICO || null,
          placa: row.PLACA || null,
          km: parseMoney(row.KM) || null,
          quantidade: parseMoney(row.QTDADE) || null,
          plano_conta_id,
          receitas: parseMoney(row.RECEITAS),
          despesas: parseMoney(row.DESPESAS),
          saldo: parseMoney(row.SALDO_CSV), // Instruction #3: Keep the exact saldo from the CSV
        });
      }

      console.log(`Prepared ${recordsToInsert.length} records.`);
      if (recordsToInsert.length > 0) {
        console.log('--- FIRST RECORD PREVIEW ---');
        console.dir(recordsToInsert[0], { depth: null });
        console.log('--- LAST RECORD PREVIEW ---');
        console.dir(recordsToInsert[recordsToInsert.length - 1], { depth: null });
      }

      console.log(`Inserting ${recordsToInsert.length} records into lancamentos_conta_corrente...`);
      const BATCH_SIZE = 500;
      for (let i = 0; i < recordsToInsert.length; i += BATCH_SIZE) {
        const batch = recordsToInsert.slice(i, i + BATCH_SIZE);
        const { error } = await supabase.from('lancamentos_conta_corrente').insert(batch);
        if (error) {
          console.error(`Error inserting batch ${i}:`, error);
        } else {
          console.log(`Inserted batch ${i} to ${i + BATCH_SIZE}`);
        }
      }
      
      console.log('Import finished!');
    });
}

run().catch(console.error);
