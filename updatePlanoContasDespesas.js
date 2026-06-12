import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://lpcxpytidoyzcbfiqsll.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxwY3hweXRpZG95emNiZmlxc2xsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0NzA5Mjg1NCwiZXhwIjoyMDYyNjY4ODU0fQ.x4HpVhaFtNgKpnBQ65mxqNKeHJbRoSBbrwuGcqCGzN0';
const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
  const { data: empresas } = await supabase.from('empresas').select('id').limit(1);
  if (!empresas || empresas.length === 0) return;
  const empresa_id = empresas[0].id;

  const despesas = [
    { codigo: '51', nome: '13º SALÁRIO' },
    { codigo: '52', nome: 'ARLA' },
    { codigo: '53', nome: 'DESCARGA' },
    { codigo: '54', nome: 'DESPESA DE ESTRADA' },
    { codigo: '55', nome: 'DIESEL CAVALO' },
    { codigo: '56', nome: 'DIESEL EQ. FRIO' },
    { codigo: '57', nome: 'FÉRIAS' },
    { codigo: '58', nome: 'FGTS' },
    { codigo: '59', nome: 'ENTRADA FINANCIAMENTO CAPITAL SÓCIOS' },
    { codigo: '60', nome: 'PARCELA FINANCIAMENTO' },
    { codigo: '61', nome: 'SICOOB' },
    { codigo: '62', nome: 'INSS' },
    { codigo: '63', nome: 'TRANSFERENCIAS' },
    { codigo: '64', nome: 'MANUTENÇÃO CARRETA' },
    { codigo: '65', nome: 'MANUTENÇÃO CAVALO' },
    { codigo: '66', nome: 'MANUTENÇÃO EQ. FRIO' },
    { codigo: '67', nome: 'MULTAS' },
    { codigo: '68', nome: 'OUTROS' },
    { codigo: '69', nome: 'PEDÁGIO' },
    { codigo: '70', nome: 'MENSALIDADE RASTREADOR' },
    { codigo: '71', nome: 'RETIRADAS' },
    { codigo: '72', nome: 'SALÁRIO' },
    { codigo: '73', nome: 'SENSOR DE FADIGA' },
    { codigo: '74', nome: 'TAXAS' },
    { codigo: '75', nome: 'EQUIPAMENTOS RASTREADOR' },
    { codigo: '76', nome: 'LAVAÇÃO' },
    { codigo: '77', nome: 'TARIFA BANCARIA' },
    { codigo: '78', nome: 'EXAMES' },
    { codigo: '79', nome: 'IRPJ' },
    { codigo: '80', nome: 'CSLL' },
    { codigo: '81', nome: 'PIS' },
    { codigo: '82', nome: 'COFINS' },
    { codigo: '83', nome: 'SEGURO DE VIDA' },
    { codigo: '84', nome: 'CARTÃO ALIMENTAÇÃO' },
    { codigo: '85', nome: 'ICMS' },
    { codigo: '86', nome: 'SEGURO TOTAL CAMINHÃO / CARRETA' },
    { codigo: '87', nome: 'PNEUS NOVOS' },
    { codigo: '88', nome: 'TAXAS DETRAN' },
    { codigo: '89', nome: 'CONTABILIDADE' },
    { codigo: '90', nome: 'PNEUS RECAPE' },
    { codigo: '91', nome: 'UNIFORMES' },
    { codigo: '92', nome: 'DESPACHANTE' },
    { codigo: '93', nome: 'IPVA' },
    { codigo: '94', nome: 'MANUTENÇÃO RASTREADOR' },
    { codigo: '95', nome: 'PIS / COFINS' },
    { codigo: '96', nome: 'CONSÓRCIO MAGGI 881' },
    { codigo: '97', nome: 'CONSÓRCIO BANCO DO BRASIL' },
    { codigo: '98', nome: 'ENTRADA FINANCIAMENTO CAPITAL EMPRESA' },
    { codigo: '99', nome: 'TAXAS FCO' },
    { codigo: '100', nome: 'DIFAL' }
  ];

  for (const d of despesas) {
    const { error } = await supabase
      .from('plano_contas')
      .update({ tipo: 'despesa', nome: d.nome })
      .eq('empresa_id', empresa_id)
      .eq('codigo', d.codigo);
      
    if (error) {
      console.error(`Error updating code ${d.codigo}:`, error);
    } else {
      console.log(`Updated code ${d.codigo} to despesa - ${d.nome}`);
    }
  }
}

run();
