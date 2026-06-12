import React, { useState, useMemo } from 'react';
import Modal from '../shared/Modal';
import ConfirmDialog from '../shared/ConfirmDialog';
import DataTable from '../shared/DataTable';
import FormField from '../shared/FormField';
import ModalConciliacao from '../shared/ModalConciliacao';
import { useDiesel } from '../../hooks/useDiesel';
import { useParceiros } from '../../hooks/useParceiros';
import { usePlanoContas } from '../../hooks/usePlanoContas';
import { useVeiculos } from '../../hooks/useVeiculos';
import { useColumnVisibility } from '../../hooks/useColumnVisibility';
import ColumnTogglePopover from '../shared/ColumnTogglePopover';

const formatCurrency = (val) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(val) || 0);

export default function TabDiesel() {
  const { items, isLoading, createItem, updateItem, deleteItem } = useDiesel();
  const { items: parceiros } = useParceiros();
  const { items: planoContas } = usePlanoContas();
  const { items: veiculos } = useVeiculos();
  
  console.log('[TabDiesel] render, isLoading:', isLoading, 'items length:', items.length);

  const [modalOpen, setModalOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [deletingItem, setDeletingItem] = useState(null);
  const [saving, setSaving] = useState(false);
  const [selectedRows, setSelectedRows] = useState([]);
  const [conciliacaoOpen, setConciliacaoOpen] = useState(false);
  const [filteredItems, setFilteredItems] = useState([]);
  // ── Column visibility ────────────────────────────────────────────────
  const ALL_COLUMNS_DIESEL = [{"key":"status","label":"Status"},{"key":"data_emissao","label":"Data Emissão"},{"key":"data_pagamento","label":"Data Pagamento"},{"key":"documento","label":"Documento"},{"key":"fornecedor","label":"Fornecedor"},{"key":"observacao","label":"Obs."},{"key":"placa","label":"Placa"},{"key":"km","label":"KM"},{"key":"quantidade","label":"Quantidade"},{"key":"valor_a_pagar","label":"R$ a Pagar"},{"key":"valor_unitario","label":"R$ Unit."},{"key":"negociacao","label":"Neg."},{"key":"media_consumo","label":"Média"},{"key":"valor_pago","label":"R$ Pago"},{"key":"desconto","label":"Desconto"},{"key":"saldo","label":"Saldo"},{"key":"data_vencimento","label":"Data Vcto."}];
  const DEFAULT_VISIBLE_DIESEL = ["status","data_emissao","fornecedor","placa","quantidade","valor_a_pagar","valor_pago","saldo","data_vencimento"];
  const { visibleKeys, toggleColumn } = useColumnVisibility(
    'diesel',
    ALL_COLUMNS_DIESEL.map(c => c.key),
    DEFAULT_VISIBLE_DIESEL
  );
  const [colPopoverOpen, setColPopoverOpen] = React.useState(false);

  // Form states
  const [dataEmissao, setDataEmissao] = useState(new Date().toISOString().split('T')[0]);
  const [dataPagamento, setDataPagamento] = useState('');
  const [documento, setDocumento] = useState('');
  const [fornecedorId, setFornecedorId] = useState('');
  const [observacao, setObservacao] = useState('');
  const [placa, setPlaca] = useState('');
  const [km, setKm] = useState('');
  const [quantidade, setQuantidade] = useState('');
  const [valorAPagar, setValorAPagar] = useState('');
  const [valorUnitario, setValorUnitario] = useState('');
  const [negociacao, setNegociacao] = useState('');
  const [mediaConsumo, setMediaConsumo] = useState('');
  const [valorPago, setValorPago] = useState('');
  const [desconto, setDesconto] = useState('');
  const [dataVencimento, setDataVencimento] = useState('');
  const [planoContaId, setPlanoContaId] = useState('');

  const fornecedores = parceiros.filter(p => p.tipo === 'fornecedor');

  const resetForm = () => {
    setDataEmissao(new Date().toISOString().split('T')[0]);
    setDataPagamento('');
    setDocumento('');
    setFornecedorId('');
    setObservacao('');
    setPlaca('');
    setKm('');
    setQuantidade('');
    setValorAPagar('');
    setValorUnitario('');
    setNegociacao('');
    setMediaConsumo('');
    setValorPago('');
    setDesconto('');
    setDataVencimento('');
    setPlanoContaId('');
    setEditingItem(null);
  };

  const openCreate = () => { resetForm(); setModalOpen(true); };

  const openEdit = (item) => {
    setEditingItem(item);
    setDataEmissao(item.data_emissao);
    setDataPagamento(item.data_pagamento || '');
    setDocumento(item.documento || '');
    setFornecedorId(item.fornecedor_id || '');
    setObservacao(item.observacao || '');
    setPlaca(item.placa || '');
    setKm(item.km || '');
    setQuantidade(item.quantidade || '');
    setValorAPagar(item.valor_a_pagar || '');
    setValorUnitario(item.valor_unitario || '');
    setNegociacao(item.negociacao || '');
    setMediaConsumo(item.media_consumo || '');
    setValorPago(item.valor_pago || '');
    setDesconto(item.desconto || '');
    setDataVencimento(item.data_vencimento || '');
    setPlanoContaId(item.plano_conta_id || '');
    setModalOpen(true);
  };

  const openDelete = (item) => { setDeletingItem(item); setConfirmOpen(true); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        data_emissao: dataEmissao,
        data_pagamento: dataPagamento || null,
        documento,
        fornecedor_id: fornecedorId || null,
        observacao,
        placa,
        km: km ? Number(km) : null,
        quantidade: quantidade ? Number(quantidade) : null,
        valor_a_pagar: valorAPagar ? Number(valorAPagar) : 0,
        valor_unitario: valorUnitario ? Number(valorUnitario) : 0,
        negociacao,
        media_consumo: mediaConsumo ? Number(mediaConsumo) : null,
        valor_pago: valorPago ? Number(valorPago) : 0,
        desconto: desconto ? Number(desconto) : 0,
        data_vencimento: dataVencimento || null,
        plano_conta_id: planoContaId || null,
      };
      
      if (editingItem) {
        await updateItem(editingItem.id, payload);
      } else {
        await createItem(payload);
      }
      setModalOpen(false);
      resetForm();
    } catch (err) { } finally { setSaving(false); }
  };

  const handleDelete = async () => {
    setSaving(true);
    try {
      await deleteItem(deletingItem.id);
      setConfirmOpen(false);
      setDeletingItem(null);
    } catch (err) { } finally { setSaving(false); }
  };

  const handleConciliar = () => {
    if (selectedRows.length === 0) return;
    setConciliacaoOpen(true);
  };

  const columns = [
    { key: 'status', label: 'Status', render: (_, row) => row.conciliado ? <span className="badge badge-success">Conciliado</span> : <span className="badge badge-warning">Pendente</span> },
    { key: 'data_emissao', label: 'DATA EMISSÃO', render: (val) => new Date(val.includes('T') ? val : val + 'T12:00:00').toLocaleDateString('pt-BR') },
    { key: 'data_pagamento', label: 'DATA PAGAMENTO', render: (val) => val ? new Date(val.includes('T') ? val : val + 'T12:00:00').toLocaleDateString('pt-BR') : '—' },
    { key: 'documento', label: 'DOCUMENTO' },
    { key: 'fornecedor', label: 'FORNECEDOR', render: (val) => val?.nome || '—' },
    { key: 'observacao', label: 'OBS.' },
    { key: 'placa', label: 'PLACA' },
    { key: 'km', label: 'KM' },
    { key: 'quantidade', label: 'QUANTIDADE', render: (val) => val ? `${val} L` : '—' },
    { key: 'valor_a_pagar', label: 'R$ A PAGAR', render: (val) => <span style={{color:"#dc2626", fontWeight: 500}}>{formatCurrency(val)}</span> },
    { key: 'valor_unitario', label: 'R$ UNIT', render: (val) => val ? `R$ ${Number(val).toFixed(3)}` : '—' },
    { key: 'negociacao', label: 'NEG.' },
    { key: 'media_consumo', label: 'MÉDIA' },
    { key: 'valor_pago', label: 'R$ PAGO', render: (val) => <span style={{color:"#16a34a", fontWeight: 500}}>{formatCurrency(val)}</span> },
    { key: 'desconto', label: 'DESCONTO', render: (val) => val > 0 ? formatCurrency(val) : '—' },
    { key: 'saldo', label: 'SALDO', render: (val) => <strong>{formatCurrency(val)}</strong> },
    { key: 'data_vencimento', label: 'DATA VCTO', render: (val) => val ? new Date(val.includes('T') ? val : val + 'T12:00:00').toLocaleDateString('pt-BR') : '—' },
  ];

  const fonte = useMemo(() => filteredItems.length > 0 ? filteredItems : items, [filteredItems, items]);
  const pendentes = fonte.filter(i => !i.conciliado);
  const totalAPagar = pendentes.reduce((acc, row) => acc + (Number(row.valor_a_pagar) || 0), 0);
  const totalPago = fonte.reduce((acc, row) => acc + (Number(row.valor_pago) || 0), 0);
  const saldoAberto = pendentes.reduce((acc, row) => acc + (Number(row.saldo) || 0), 0);
  const qtdPendentes = pendentes.length;

  return (
    <div className="config-tab-content animate-fade-in">
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginBottom: 'var(--space-5)' }}>
        <button 
            className="btn btn-secondary" 
            onClick={handleConciliar}
            disabled={selectedRows.length === 0}
          >
            🔄 Conciliar ({selectedRows.length})
          </button>
        
        <ColumnTogglePopover
          allColumns={ALL_COLUMNS_DIESEL}
          visibleKeys={visibleKeys}
          onToggle={toggleColumn}
          isOpen={colPopoverOpen}
          onClose={() => setColPopoverOpen(false)}
          onButtonClick={() => setColPopoverOpen(o => !o)}
        />
        <button className="btn btn-primary" onClick={openCreate}>+ Novo Abastecimento</button>
      </div>
      <div className="kpi-grid">
        <div className="stat-card">
          <div style={{ fontSize: 11, color: "#71717a", textTransform: "uppercase", fontWeight: 500, letterSpacing: "0.05em" }}>Total a Pagar (Pendentes)</div>
          <div style={{ fontSize: 24, fontWeight: 700, color: "#dc2626", marginTop: '4px' }}>
            {formatCurrency(totalAPagar)}
          </div>
        </div>
        <div className="stat-card">
          <div style={{ fontSize: 11, color: "#71717a", textTransform: "uppercase", fontWeight: 500, letterSpacing: "0.05em" }}>Total Pago</div>
          <div style={{ fontSize: 24, fontWeight: 700, color: "#16a34a", marginTop: '4px' }}>
            {formatCurrency(totalPago)}
          </div>
        </div>
        <div className="stat-card">
          <div style={{ fontSize: 11, color: "#71717a", textTransform: "uppercase", fontWeight: 500, letterSpacing: "0.05em" }}>Saldo em Aberto</div>
          <div style={{ fontSize: 24, fontWeight: 700, color: "#dc2626", marginTop: '4px' }}>
            {formatCurrency(saldoAberto)}
          </div>
        </div>
        <div className="stat-card">
          <div style={{ fontSize: 11, color: "#71717a", textTransform: "uppercase", fontWeight: 500, letterSpacing: "0.05em" }}>Lançamentos Pendentes</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--foreground)', marginTop: '4px' }}>
            {qtdPendentes}
          </div>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={items}
        onEdit={(row) => !row.conciliado ? openEdit(row) : alert('Item conciliado não pode ser editado')}
        onDelete={(row) => !row.conciliado ? openDelete(row) : alert('Item conciliado não pode ser excluído')}
        visibleColumns={visibleKeys}
        isLoading={isLoading}
        selectable={true}
        selectedRowIds={selectedRows}
        onSelectionChange={setSelectedRows}
        onDataFiltered={setFilteredItems}
      />

      <Modal
        isOpen={modalOpen}
        onClose={() => { setModalOpen(false); resetForm(); }}
        title={editingItem ? 'Editar Abastecimento' : 'Novo Abastecimento'}
      >
        <form onSubmit={handleSubmit}>
          <div className="veiculo-form-grid">
            <FormField label="Data Emissão" id="d-emissao" type="date" value={dataEmissao} onChange={e => setDataEmissao(e.target.value)} required />
            <FormField label="Data Vencimento" id="d-vcto" type="date" value={dataVencimento} onChange={e => setDataVencimento(e.target.value)} />
            <FormField label="Data Pagamento" id="d-pag" type="date" value={dataPagamento} onChange={e => setDataPagamento(e.target.value)} />
            <FormField label="Documento (NF)" id="d-doc" value={documento} onChange={e => setDocumento(e.target.value)} />
            
            <FormField 
              label="Posto/Fornecedor" id="d-forn" type="select" value={fornecedorId} onChange={e => setFornecedorId(e.target.value)}
              options={fornecedores.map(p => ({ value: p.id, label: p.nome }))} placeholder="Selecione..."
            />
            <FormField label="Placa" id="d-placa" type="select" value={placa} onChange={e => setPlaca(e.target.value)}
              options={veiculos.map(v => ({ value: v.placa, label: v.placa }))} placeholder="Selecione (opcional)" />
            
            <FormField 
              label="Conta (Ex: Diesel Cavalo)" id="d-conta" type="select" value={planoContaId} onChange={e => setPlanoContaId(e.target.value)}
              options={planoContas.map(p => ({ value: p.id, label: `${p.codigo} - ${p.nome}` }))} placeholder="Selecione..." required
            />
            <FormField label="KM" id="d-km" type="number" value={km} onChange={e => setKm(e.target.value)} />
            
            <FormField label="Quantidade (Lts)" id="d-qtd" type="number" step="0.01" value={quantidade} onChange={e => setQuantidade(e.target.value)} />
            <FormField label="Valor Unitário (R$)" id="d-vunit" type="number" step="0.001" value={valorUnitario} onChange={e => setValorUnitario(e.target.value)} />
            
            <FormField label="Valor a Pagar (R$)" id="d-vpagar" type="number" step="0.01" value={valorAPagar} onChange={e => setValorAPagar(e.target.value)} />
            <FormField label="Valor Pago (R$)" id="d-vpago" type="number" step="0.01" value={valorPago} onChange={e => setValorPago(e.target.value)} />
            
            <FormField label="Média de Consumo" id="d-media" type="number" step="0.01" value={mediaConsumo} onChange={e => setMediaConsumo(e.target.value)} />
            <FormField label="Desconto (R$)" id="d-desc" type="number" step="0.01" value={desconto} onChange={e => setDesconto(e.target.value)} />
            
            <div className="veiculo-form-full">
              <FormField label="Negociação" id="d-neg" value={negociacao} onChange={e => setNegociacao(e.target.value)} />
              <FormField label="Observação" id="d-obs" type="textarea" value={observacao} onChange={e => setObservacao(e.target.value)} />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={() => { setModalOpen(false); resetForm(); }}>Cancelar</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? <span className="spinner"></span> : editingItem ? 'Salvar' : 'Criar'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={confirmOpen}
        onClose={() => { setConfirmOpen(false); setDeletingItem(null); }}
        onConfirm={handleDelete}
        message="Deseja realmente excluir este abastecimento de diesel?"
        isLoading={saving}
      />

      <ModalConciliacao
        isOpen={conciliacaoOpen}
        onClose={() => setConciliacaoOpen(false)}
        selectedItems={items.filter(i => selectedRows.includes(i.id))}
        sourceTable="lancamentos_diesel"
        tipoLancamento="despesa"
        historicoPadrao="Conciliação de Abastecimentos (Diesel)"
        onSuccess={() => {
          setSelectedRows([]);
          // hook items are auto-refetched or we could call fetchItems()
          // For simplicity, we can let user refresh or we can add fetchItems to useDiesel export.
          window.location.reload(); // Simple refresh for now to see updated DB state
        }}
      />
    </div>
  );
}
