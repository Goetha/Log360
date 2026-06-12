import React, { useState, useMemo } from 'react';
import Modal from '../shared/Modal';
import ConfirmDialog from '../shared/ConfirmDialog';
import DataTable from '../shared/DataTable';
import FormField from '../shared/FormField';
import ModalConciliacao from '../shared/ModalConciliacao';
import { useCustoCapital } from '../../hooks/useCustoCapital';
import { useColumnVisibility } from '../../hooks/useColumnVisibility';
import ColumnTogglePopover from '../shared/ColumnTogglePopover';

const formatCurrency = (val) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(val) || 0);

export default function TabCustoCapital() {
  const { items, isLoading, createItem, updateItem, deleteItem } = useCustoCapital();
  
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [deletingItem, setDeletingItem] = useState(null);
  const [saving, setSaving] = useState(false);
  const [selectedRows, setSelectedRows] = useState([]);
  const [conciliacaoOpen, setConciliacaoOpen] = useState(false);
  const [filteredItems, setFilteredItems] = useState([]);
  // ── Column visibility ────────────────────────────────────────────────
  const ALL_COLUMNS_CUSTO_CAPITAL = [{"key":"data_aporte","label":"Data Aporte"},{"key":"historico","label":"Histórico"},{"key":"valor_aporte","label":"Valor Aporte"},{"key":"periodo_aporte","label":"Período"},{"key":"custo_capital","label":"Custo Capital"}];
  const DEFAULT_VISIBLE_CUSTO_CAPITAL = ["data_aporte","historico","valor_aporte","periodo_aporte","custo_capital"];
  const { visibleKeys, toggleColumn } = useColumnVisibility(
    'custo_capital',
    ALL_COLUMNS_CUSTO_CAPITAL.map(c => c.key),
    DEFAULT_VISIBLE_CUSTO_CAPITAL
  );
  const [colPopoverOpen, setColPopoverOpen] = React.useState(false);

  // Form states
  const [dataAporte, setDataAporte] = useState(new Date().toISOString().split('T')[0]);
  const [historico, setHistorico] = useState('');
  const [valorAporte, setValorAporte] = useState('');

  const resetForm = () => {
    setDataAporte(new Date().toISOString().split('T')[0]);
    setHistorico('');
    setValorAporte('');
    setEditingItem(null);
  };

  const openCreate = () => { resetForm(); setModalOpen(true); };

  const openEdit = (item) => {
    setEditingItem(item);
    setDataAporte(item.data_aporte);
    setHistorico(item.historico || '');
    setValorAporte(item.valor_aporte || '');
    setModalOpen(true);
  };

  const openDelete = (item) => { setDeletingItem(item); setConfirmOpen(true); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        data_aporte: dataAporte,
        historico,
        valor_aporte: valorAporte ? Number(valorAporte) : 0,
        // custo_capital is calculated by the hook automatically!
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
    { key: 'data_aporte', label: 'Data do Aporte', render: (val) => new Date(val.includes('T') ? val : val + 'T12:00:00').toLocaleDateString('pt-BR') },
    { key: 'historico', label: 'Histórico' },
    { key: 'periodo_meses', label: 'Período (Meses)', render: (val) => `${val} meses` },
    { key: 'valor_aporte', label: 'Valor do Aporte', render: (val) => formatCurrency(val) },
    { key: 'custo_capital', label: 'Custo de Capital (1%/mês)', render: (val) => <strong>{formatCurrency(val)}</strong> },
  ];

  const fonte = useMemo(() => filteredItems.length > 0 ? filteredItems : items, [filteredItems, items]);
  const totalAportado = fonte.reduce((acc, row) => acc + (Number(row.valor_aporte) || 0), 0);
  const custoCapitalTotal = fonte.reduce((acc, row) => acc + (Number(row.custo_capital) || 0), 0);
  const qtdAportes = fonte.length;
  const maiorAporte = fonte.reduce((max, row) => Math.max(max, Number(row.valor_aporte) || 0), 0);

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
          allColumns={ALL_COLUMNS_CUSTO_CAPITAL}
          visibleKeys={visibleKeys}
          onToggle={toggleColumn}
          isOpen={colPopoverOpen}
          onClose={() => setColPopoverOpen(false)}
          onButtonClick={() => setColPopoverOpen(o => !o)}
        />
        <button className="btn btn-primary" onClick={openCreate}>+ Novo Aporte</button>
      </div>
      <div className="kpi-grid">
        <div className="stat-card">
          <div style={{ fontSize: 11, color: "#71717a", textTransform: "uppercase", fontWeight: 500, letterSpacing: "0.05em" }}>Total Aportado</div>
          <div style={{ fontSize: 24, fontWeight: 700, color: "#16a34a", marginTop: '4px' }}>
            {formatCurrency(totalAportado)}
          </div>
        </div>
        <div className="stat-card">
          <div style={{ fontSize: 11, color: "#71717a", textTransform: "uppercase", fontWeight: 500, letterSpacing: "0.05em" }}>Custo de Capital Total</div>
          <div style={{ fontSize: 24, fontWeight: 700, color: "#dc2626", marginTop: '4px' }}>
            {formatCurrency(custoCapitalTotal)}
          </div>
        </div>
        <div className="stat-card">
          <div style={{ fontSize: 11, color: "#71717a", textTransform: "uppercase", fontWeight: 500, letterSpacing: "0.05em" }}>Maior Aporte</div>
          <div style={{ fontSize: 24, fontWeight: 700, color: "#16a34a", marginTop: '4px' }}>
            {formatCurrency(maiorAporte)}
          </div>
        </div>
        <div className="stat-card">
          <div style={{ fontSize: 11, color: "#71717a", textTransform: "uppercase", fontWeight: 500, letterSpacing: "0.05em" }}>Qtd. Aportes</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--foreground)', marginTop: '4px' }}>
            {qtdAportes}
          </div>
        </div>
      </div>

      <div className="alert-info" style={{ marginBottom: '16px', padding: '12px', background: 'rgba(59, 130, 246, 0.1)', color: 'var(--primary)', borderRadius: '8px' }}>
        <strong>Fórmula:</strong> O custo de capital é calculado automaticamente e recalcula em tempo real a cada dia que passa. Período atual: ((Hoje - Data do Aporte) + 1) / 30.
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
        title={editingItem ? 'Editar Aporte' : 'Novo Aporte'}
      >
        <form onSubmit={handleSubmit}>
          <div className="veiculo-form-grid" style={{ gridTemplateColumns: '1fr' }}>
            <FormField label="Data do Aporte" id="c-data" type="date" value={dataAporte} onChange={e => setDataAporte(e.target.value)} required />
            <FormField label="Histórico" id="c-hist" value={historico} onChange={e => setHistorico(e.target.value)} required />
            <FormField label="Valor do Aporte (R$)" id="c-valor" type="number" step="0.01" value={valorAporte} onChange={e => setValorAporte(e.target.value)} required />
            
            <div style={{ marginTop: '16px', padding: '16px', background: 'var(--card)', borderRadius: '8px', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: '0.9rem', color: 'var(--muted-foreground)' }}>Prévia do Custo de Capital Hoje:</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--destructive)' }}>
                R$ {(() => {
                  if (!dataAporte) return '0.00';
                  const hojeStr = new Date().toISOString().split('T')[0];
                  const dataRef = new Date(hojeStr + 'T12:00:00');
                  const dtAporte = new Date(dataAporte + 'T12:00:00');
                  const diffMs = dataRef.getTime() - dtAporte.getTime();
                  const diffDias = Math.round(diffMs / (1000 * 60 * 60 * 24));
                  const p = (diffDias + 1) / 30;
                  const v = Number(valorAporte) || 0;
                  return (((v * Math.pow(1.01, p)) - v) * -1).toFixed(2);
                })()}
              </div>
            </div>
          </div>

          <div className="modal-footer" style={{ marginTop: '24px' }}>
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
        message="Deseja realmente excluir este registro de Custo de Capital?"
        isLoading={saving}
      />

      <ModalConciliacao
        isOpen={conciliacaoOpen}
        onClose={() => setConciliacaoOpen(false)}
        selectedItems={items.filter(i => selectedRows.includes(i.id)).map(i => ({...i, valor: i.custo_capital}))}
        sourceTable="lancamentos_custo_capital"
        tipoLancamento="despesa"
        historicoPadrao="Conciliação de Custo de Capital (Despesas)"
        onSuccess={() => {
          setSelectedRows([]);
          window.location.reload();
        }}
      />
    </div>
  );
}
