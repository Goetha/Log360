const fs = require('fs');
const path = require('path');

// ─── Column definitions per tab ──────────────────────────────────────────────
const TABS = {
  'TabContaCorrente.jsx': {
    tabKey: 'conta_corrente',
    allColumns: [
      { key: 'data', label: 'Data' },
      { key: 'competencia', label: 'Comp.' },
      { key: 'documento', label: 'Nº Doc' },
      { key: 'parceiro', label: 'Parceiro' },
      { key: 'historico', label: 'Histórico' },
      { key: 'placa', label: 'Placa' },
      { key: 'km', label: 'KM' },
      { key: 'quantidade', label: 'Qtd' },
      { key: 'plano_conta_cod', label: 'Cód' },
      { key: 'plano_conta_nome', label: 'Conta' },
      { key: 'receitas', label: 'Receitas' },
      { key: 'despesas', label: 'Despesas' },
      { key: 'saldo', label: 'Saldo' },
    ],
    defaultVisible: ['data', 'parceiro', 'historico', 'placa', 'plano_conta_cod', 'plano_conta_nome', 'receitas', 'despesas', 'saldo'],
  },
  'TabCaixa.jsx': {
    tabKey: 'caixa',
    allColumns: [
      { key: 'data', label: 'Data' },
      { key: 'competencia', label: 'Comp.' },
      { key: 'documento', label: 'Nº Doc' },
      { key: 'parceiro', label: 'Parceiro' },
      { key: 'historico', label: 'Histórico' },
      { key: 'placa', label: 'Placa' },
      { key: 'km', label: 'KM' },
      { key: 'quantidade', label: 'Qtd' },
      { key: 'plano_conta_cod', label: 'Cód' },
      { key: 'plano_conta_nome', label: 'Conta' },
      { key: 'receitas', label: 'Receitas' },
      { key: 'despesas', label: 'Despesas' },
      { key: 'saldo_dinamico', label: 'Saldo' },
    ],
    defaultVisible: ['data', 'parceiro', 'historico', 'placa', 'plano_conta_cod', 'plano_conta_nome', 'receitas', 'despesas', 'saldo_dinamico'],
  },
  'TabDiesel.jsx': {
    tabKey: 'diesel',
    allColumns: [
      { key: 'status', label: 'Status' },
      { key: 'data_emissao', label: 'Data Emissão' },
      { key: 'data_pagamento', label: 'Data Pagamento' },
      { key: 'documento', label: 'Documento' },
      { key: 'fornecedor', label: 'Fornecedor' },
      { key: 'observacao', label: 'Obs.' },
      { key: 'placa', label: 'Placa' },
      { key: 'km', label: 'KM' },
      { key: 'quantidade', label: 'Quantidade' },
      { key: 'valor_a_pagar', label: 'R$ a Pagar' },
      { key: 'valor_unitario', label: 'R$ Unit.' },
      { key: 'negociacao', label: 'Neg.' },
      { key: 'media_consumo', label: 'Média' },
      { key: 'valor_pago', label: 'R$ Pago' },
      { key: 'desconto', label: 'Desconto' },
      { key: 'saldo', label: 'Saldo' },
      { key: 'data_vencimento', label: 'Data Vcto.' },
    ],
    defaultVisible: ['status', 'data_emissao', 'fornecedor', 'placa', 'quantidade', 'valor_a_pagar', 'valor_pago', 'saldo', 'data_vencimento'],
  },
  'TabContasReceber.jsx': {
    tabKey: 'contas_receber',
    allColumns: [
      { key: 'status', label: 'Status' },
      { key: 'data', label: 'Data' },
      { key: 'doc_magna', label: 'Nº Doc. Magna' },
      { key: 'doc_riolog', label: 'Nº Doc. RioLog' },
      { key: 'pagador', label: 'Pagador' },
      { key: 'cliente', label: 'Cliente' },
      { key: 'placa', label: 'Placa' },
      { key: 'origem', label: 'Origem' },
      { key: 'destino', label: 'Destino' },
      { key: 'peso', label: 'Peso' },
      { key: 'temperatura', label: 'Temp. ºC' },
      { key: 'km', label: 'KM' },
      { key: 'meta_consumo', label: 'Meta' },
      { key: 'litros_meta', label: 'Lts Meta' },
      { key: 'data_agenda', label: 'Agenda' },
      { key: 'data_chegada', label: 'Chegada' },
      { key: 'data_descarga', label: 'Descarga' },
      { key: 'data_vencimento', label: 'Vencimento' },
      { key: 'valor_icms', label: 'ICMS' },
      { key: 'valor_seguro', label: 'Seguro' },
      { key: 'valor_receber_sicms', label: 'R$ a Rec. S/ICMS' },
      { key: 'valor_recebido', label: 'R$ Recebido' },
      { key: 'descontos_acrescimos', label: 'Desc./Acresc.' },
      { key: 'saldo', label: 'Saldo' },
      { key: 'data_recebimento', label: 'Data Recebimento' },
    ],
    defaultVisible: ['status', 'data', 'pagador', 'cliente', 'placa', 'origem', 'destino', 'valor_receber_sicms', 'valor_recebido', 'saldo', 'data_vencimento'],
  },
  'TabSalario.jsx': {
    tabKey: 'salario',
    allColumns: [
      { key: 'status', label: 'Status' },
      { key: 'data', label: 'Data' },
      { key: 'placa', label: 'Placa' },
      { key: 'favorecido', label: 'Favorecido' },
      { key: 'historico', label: 'Histórico' },
      { key: 'valor', label: 'Valor' },
    ],
    defaultVisible: ['status', 'data', 'placa', 'favorecido', 'historico', 'valor'],
  },
  'TabManutencao.jsx': {
    tabKey: 'manutencao',
    allColumns: [
      { key: 'data', label: 'Data' },
      { key: 'competencia', label: 'Comp.' },
      { key: 'documento', label: 'Nº Doc' },
      { key: 'parceiro', label: 'Parceiro' },
      { key: 'historico', label: 'Histórico' },
      { key: 'placa', label: 'Placa' },
      { key: 'km', label: 'KM' },
      { key: 'quantidade', label: 'Qtd' },
      { key: 'plano_conta_cod', label: 'Cód' },
      { key: 'plano_conta_nome', label: 'Conta' },
      { key: 'receitas', label: 'Receitas' },
      { key: 'despesas', label: 'Despesas' },
      { key: 'saldo', label: 'Saldo' },
    ],
    defaultVisible: ['data', 'parceiro', 'historico', 'placa', 'plano_conta_cod', 'plano_conta_nome', 'despesas'],
  },
  'TabPedagio.jsx': {
    tabKey: 'pedagio',
    allColumns: [
      { key: 'data', label: 'Data' },
      { key: 'competencia', label: 'Comp.' },
      { key: 'documento', label: 'Nº Doc' },
      { key: 'parceiro', label: 'Parceiro' },
      { key: 'historico', label: 'Histórico' },
      { key: 'placa', label: 'Placa' },
      { key: 'km', label: 'KM' },
      { key: 'quantidade', label: 'Qtd' },
      { key: 'plano_conta_cod', label: 'Cód' },
      { key: 'plano_conta_nome', label: 'Conta' },
      { key: 'receitas', label: 'Receitas' },
      { key: 'despesas', label: 'Despesas' },
      { key: 'saldo', label: 'Saldo' },
    ],
    defaultVisible: ['data', 'parceiro', 'historico', 'placa', 'plano_conta_cod', 'plano_conta_nome', 'despesas'],
  },
  'TabCustoCapital.jsx': {
    tabKey: 'custo_capital',
    allColumns: [
      { key: 'data_aporte', label: 'Data Aporte' },
      { key: 'historico', label: 'Histórico' },
      { key: 'valor_aporte', label: 'Valor Aporte' },
      { key: 'periodo_aporte', label: 'Período' },
      { key: 'custo_capital', label: 'Custo Capital' },
    ],
    defaultVisible: ['data_aporte', 'historico', 'valor_aporte', 'periodo_aporte', 'custo_capital'],
  },
};

const dir = '/Users/mac/Log360/src/components/lancamentos';

for (const [fileName, { tabKey, allColumns, defaultVisible }] of Object.entries(TABS)) {
  const filePath = path.join(dir, fileName);
  let code = fs.readFileSync(filePath, 'utf-8');

  // 1. Add imports (after the last existing import line)
  const importBlock = `import { useColumnVisibility } from '../../hooks/useColumnVisibility';\nimport ColumnTogglePopover from '../shared/ColumnTogglePopover';`;

  // Only add if not already there
  if (!code.includes('useColumnVisibility')) {
    // Insert right before `const formatCurrency` or before `export default function`
    code = code.replace(
      /^(import .+\n)+/m,
      (match) => match + importBlock + '\n'
    );
    // But that might double-up. Let's do it more precisely:
    // Find last import line index
  }

  // Actually, find the last `import` statement and add after it
  if (!code.includes('useColumnVisibility')) {
    const lines = code.split('\n');
    let lastImportIdx = 0;
    lines.forEach((line, i) => {
      if (line.startsWith('import ')) lastImportIdx = i;
    });
    lines.splice(lastImportIdx + 1, 0, importBlock);
    code = lines.join('\n');
  }

  // 2. After the hook declarations (after `const [filteredItems, setFilteredItems] = useState([]);`),
  //    insert the useColumnVisibility hook call and popover state
  const hookCall = `
  // ── Column visibility ────────────────────────────────────────────────
  const ALL_COLUMNS_${tabKey.toUpperCase()} = ${JSON.stringify(allColumns)};
  const DEFAULT_VISIBLE_${tabKey.toUpperCase()} = ${JSON.stringify(defaultVisible)};
  const { visibleKeys, toggleColumn } = useColumnVisibility(
    '${tabKey}',
    ALL_COLUMNS_${tabKey.toUpperCase()}.map(c => c.key),
    DEFAULT_VISIBLE_${tabKey.toUpperCase()}
  );
  const [colPopoverOpen, setColPopoverOpen] = React.useState(false);`;

  if (!code.includes('useColumnVisibility(')) {
    // Insert after filteredItems state line
    code = code.replace(
      /const \[filteredItems, setFilteredItems\] = useState\(\[\]\);/,
      `const [filteredItems, setFilteredItems] = useState([]);${hookCall}`
    );
  }

  // 3. Add the ColumnTogglePopover button next to the "Novo" button
  // Find the button area — look for the button-row div and add the Colunas button
  // Pattern: <button className="btn btn-primary" onClick={openCreate}>...
  // We want to add the Colunas button right before the primary button
  const novoBtnRegex = /(<button className="btn btn-primary" onClick=\{open(?:Create|Abastecimento|Frete|Salario|Pedagio|Manutencao)\}>)/;
  if (!code.includes('ColumnTogglePopover') && novoBtnRegex.test(code)) {
    const colToggleJSX = `<ColumnTogglePopover
          allColumns={ALL_COLUMNS_${tabKey.toUpperCase()}}
          visibleKeys={visibleKeys}
          onToggle={toggleColumn}
          isOpen={colPopoverOpen}
          onClose={() => setColPopoverOpen(false)}
          onButtonClick={() => setColPopoverOpen(o => !o)}
        />
        `;
    code = code.replace(novoBtnRegex, `${colToggleJSX}$1`);
  }

  // For tabs with a different open* function name (like openCreate vs just btn-primary)
  // Also catch "+ Novo Lançamento", "+ Novo Abastecimento", etc.
  if (!code.includes('ColumnTogglePopover')) {
    // Try a more general pattern: last btn-primary button before DataTable
    const generalPattern = /(<button className="btn btn-primary"[^>]*>(?:Novo|novo)[^<]*<\/button>)/;
    if (generalPattern.test(code)) {
      const colToggleJSX = `<ColumnTogglePopover
          allColumns={ALL_COLUMNS_${tabKey.toUpperCase()}}
          visibleKeys={visibleKeys}
          onToggle={toggleColumn}
          isOpen={colPopoverOpen}
          onClose={() => setColPopoverOpen(false)}
          onButtonClick={() => setColPopoverOpen(o => !o)}
        />
        `;
      code = code.replace(generalPattern, `${colToggleJSX}$1`);
    }
  }

  // 4. Pass visibleColumns to DataTable
  if (!code.includes('visibleColumns={visibleKeys}')) {
    code = code.replace(
      /(<DataTable\b[^/]*?)(\s+isLoading=)/g,
      `$1\n        visibleColumns={visibleKeys}$2`
    );
  }

  fs.writeFileSync(filePath, code, 'utf-8');
  console.log(`✅ Updated ${fileName}`);
}

console.log('\nAll tabs updated.');
