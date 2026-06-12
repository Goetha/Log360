import React, { useState, useMemo } from 'react';
import Modal from '../shared/Modal';
import ConfirmDialog from '../shared/ConfirmDialog';
import DataTable from '../shared/DataTable';
import FormField from '../shared/FormField';
import ModalConciliacao from '../shared/ModalConciliacao';
import { useSalario } from '../../hooks/useSalario';
import { useParceiros } from '../../hooks/useParceiros';
import { usePlanoContas } from '../../hooks/usePlanoContas';
import { useVeiculos } from '../../hooks/useVeiculos';
import { useColumnVisibility } from '../../hooks/useColumnVisibility';
import ColumnTogglePopover from '../shared/ColumnTogglePopover';

const formatCurrency = (val) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(val) || 0);

export default function TabSalario() {
  const { items, isLoading, createItem, updateItem, deleteItem } = useSalario();
  const { items: parceiros } = useParceiros();
  const { items: planoContas } = usePlanoContas();
  const { items: veiculos } = useVeiculos();
  
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [deletingItem, setDeletingItem] = useState(null);
  const [saving, setSaving] = useState(false);
  const [selectedRows, setSelectedRows] = useState([]);
  const [conciliacaoOpen, setConciliacaoOpen] = useState(false);
  const [filteredItems, setFilteredItems] = useState([]);
  // ── Column visibility ────────────────────────────────────────────────
  const ALL_COLUMNS_SALARIO = [{"key":"status","label":"Status"},{"key":"data","label":"Data"},{"key":"placa","label":"Placa"},{"key":"favorecido","label":"Favorecido"},{"key":"historico","label":"Histórico"},{"key":"valor","label":"Valor"}];
  const DEFAULT_VISIBLE_SALARIO = ["status","data","placa","favorecido","historico","valor"];
  const { visibleKeys, toggleColumn } = useColumnVisibility(
    'salario',
    ALL_COLUMNS_SALARIO.map(c => c.key),
    DEFAULT_VISIBLE_SALARIO
  );
  const [colPopoverOpen, setColPopoverOpen] = React.useState(false);

  // Form states — matching DB: data, placa, favorecido_id, historico, valor
  const [data, setData] = useState(new Date().toISOString().split('T')[0]);
  const [placa, setPlaca] = useState('');
  const [favorecidoId, setFavorecidoId] = useState('');
  const [historico, setHistorico] = useState('');
  const [valor, setValor] = useState('');
  const [planoContaId, setPlanoContaId] = useState('');

  const resetForm = () => {
    setData(new Date().toISOString().split('T')[0]);
    setPlaca(''); setFavorecidoId(''); setHistorico('');
    setValor(''); setPlanoContaId('');
    setEditingItem(null);
  };

  const openCreate = () => { resetForm(); setModalOpen(true); };

  const openEdit = (item) => {
    setEditingItem(item);
    setData(item.data);
    setPlaca(item.placa || '');
    setFavorecidoId(item.favorecido_id || '');
    setHistorico(item.historico || '');
    setValor(item.valor || '');
    setPlanoContaId(item.plano_conta_id || '');
    setModalOpen(true);
  };

  const openDelete = (item) => { setDeletingItem(item); setConfirmOpen(true); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        data,
        placa,
        favorecido_id: favorecidoId || null,
        historico,
        valor: valor ? Number(valor) : 0,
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

  // Spec: 5 colunas — DATA, PLACA, FAVORECIDO, HISTÓRICO, VALOR
  const columns = [
    { key: 'status', label: 'Status', render: (_, row) => row.conciliado ? <span className="badge badge-success">Conciliado</span> : <span className="badge badge-warning">Pendente</span> },
    { key: 'data', label: 'DATA', render: (val) => new Date(val.includes('T') ? val : val + 'T12:00:00').toLocaleDateString('pt-BR') },
    { key: 'placa', label: 'PLACA' },
    { key: 'favorecido', label: 'FAVORECIDO', render: (val) => val?.nome || '—' },
    { key: 'historico', label: 'HISTÓRICO' },
    { key: 'valor', label: 'VALOR', render: (val) => <strong style={{color:'var(--destructive)'}}>R$ {Number(val).toFixed(2)}</strong> },
  ];

  const fonte = useMemo(() => filteredItems.length > 0 ? filteredItems : items, [filteredItems, items]);
  const totalPago = fonte.reduce((acc, row) => acc + (Number(row.valor) || 0), 0);
  const qtdPagamentos = fonte.length;
  const maiorPagamento = fonte.reduce((max, row) => Math.max(max, Number(row.valor) || 0), 0);
  const pendentesConciliar = fonte.filter(i => !i.conciliado).length;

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
          allColumns={ALL_COLUMNS_SALARIO}
          visibleKeys={visibleKeys}
          onToggle={toggleColumn}
          isOpen={colPopoverOpen}
          onClose={() => setColPopoverOpen(false)}
          onButtonClick={() => setColPopoverOpen(o => !o)}
        />
        <button className="btn btn-primary" onClick={openCreate}>+ Novo Salário</button>
      </div>
      <div className="kpi-grid">
        <div className="stat-card">
          <div style={{ fontSize: 11, color: "#71717a", textTransform: "uppercase", fontWeight: 500, letterSpacing: "0.05em" }}>Total Pago (Período)</div>
          <div style={{ fontSize: 24, fontWeight: 700, color: "#dc2626", marginTop: '4px' }}>
            {formatCurrency(totalPago)}
          </div>
        </div>
        <div className="stat-card">
          <div style={{ fontSize: 11, color: "#71717a", textTransform: "uppercase", fontWeight: 500, letterSpacing: "0.05em" }}>Maior Pagamento</div>
          <div style={{ fontSize: 24, fontWeight: 700, color: "#dc2626", marginTop: '4px' }}>
            {formatCurrency(maiorPagamento)}
          </div>
        </div>
        <div className="stat-card">
          <div style={{ fontSize: 11, color: "#71717a", textTransform: "uppercase", fontWeight: 500, letterSpacing: "0.05em" }}>Pagamentos</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--foreground)', marginTop: '4px' }}>
            {qtdPagamentos}
          </div>
        </div>
        <div className="stat-card">
          <div style={{ fontSize: 11, color: "#71717a", textTransform: "uppercase", fontWeight: 500, letterSpacing: "0.05em" }}>Pendentes Conciliação</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--warning)', marginTop: '4px' }}>
            {pendentesConciliar}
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
        title={editingItem ? 'Editar Salário' : 'Novo Salário'}
      >
        <form onSubmit={handleSubmit}>
          <div className="veiculo-form-grid">
            <FormField label="DATA" id="s-data" type="date" value={data} onChange={e => setData(e.target.value)} required />
            <FormField label="PLACA" id="s-placa" type="select" value={placa} onChange={e => setPlaca(e.target.value)}
              options={veiculos.map(v => ({ value: v.placa, label: v.placa }))} placeholder="Selecione..." required />
            
            <FormField 
              label="FAVORECIDO (Colaborador)" id="s-fav" type="select" value={favorecidoId} onChange={e => setFavorecidoId(e.target.value)}
              options={parceiros.map(p => ({ value: p.id, label: p.nome }))} placeholder="Selecione..." required
            />
            <FormField label="VALOR (R$)" id="s-val" type="number" step="0.01" value={valor} onChange={e => setValor(e.target.value)} required />

            <div style={{ gridColumn: 'span 2' }}>
              <FormField 
                label="Conta (Ex: Salários)" id="s-conta" type="select" value={planoContaId} onChange={e => setPlanoContaId(e.target.value)}
                options={planoContas.map(p => ({ value: p.id, label: `${p.codigo} - ${p.nome}` }))} placeholder="Selecione..."
              />
            </div>
            <div className="veiculo-form-full">
              <FormField label="HISTÓRICO (Salário, Adiantamento, Rescisão...)" id="s-hist" type="textarea" value={historico} onChange={e => setHistorico(e.target.value)} required />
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
        message="Deseja realmente excluir este salário?"
        isLoading={saving}
      />

      <ModalConciliacao
        isOpen={conciliacaoOpen}
        onClose={() => setConciliacaoOpen(false)}
        selectedItems={items.filter(i => selectedRows.includes(i.id))}
        sourceTable="lancamentos_salario"
        tipoLancamento="despesa"
        historicoPadrao="Conciliação de Salários (Despesas)"
        onSuccess={() => {
          setSelectedRows([]);
          window.location.reload();
        }}
      />
    </div>
  );
}
