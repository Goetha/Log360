import React, { useState, useMemo } from 'react';
import Modal from '../shared/Modal';
import ConfirmDialog from '../shared/ConfirmDialog';
import DataTable from '../shared/DataTable';
import FormField from '../shared/FormField';
import { useCaixa } from '../../hooks/useCaixa';
import { useParceiros } from '../../hooks/useParceiros';
import { usePlanoContas } from '../../hooks/usePlanoContas';
import { useVeiculos } from '../../hooks/useVeiculos';
import { useColumnVisibility } from '../../hooks/useColumnVisibility';
import ColumnTogglePopover from '../shared/ColumnTogglePopover';

const formatCurrency = (val) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(val) || 0);

export default function TabCaixa() {
  const { items, isLoading, createItem, updateItem, deleteItem } = useCaixa();
  const { items: parceiros } = useParceiros();
  const { items: planoContas } = usePlanoContas();
  const { items: veiculos } = useVeiculos();
  
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [deletingItem, setDeletingItem] = useState(null);
  const [saving, setSaving] = useState(false);

  // Form states
  const [dataStr, setDataStr] = useState(new Date().toISOString().split('T')[0]);
  const [competencia, setCompetencia] = useState('');
  const [documento, setDocumento] = useState('');
  const [parceiroId, setParceiroId] = useState('');
  const [historico, setHistorico] = useState('');
  const [placa, setPlaca] = useState('');
  const [km, setKm] = useState('');
  const [quantidade, setQuantidade] = useState('');
  const [planoContaId, setPlanoContaId] = useState('');
  const [receitas, setReceitas] = useState('0');
  const [despesas, setDespesas] = useState('0');

  const resetForm = () => {
    setDataStr(new Date().toISOString().split('T')[0]);
    setCompetencia('');
    setDocumento('');
    setParceiroId('');
    setHistorico('');
    setPlaca('');
    setKm('');
    setQuantidade('');
    setPlanoContaId('');
    setReceitas('0');
    setDespesas('0');
    setEditingItem(null);
  };

  const openCreate = () => { resetForm(); setModalOpen(true); };

  const openEdit = (item) => {
    setEditingItem(item);
    setDataStr(item.data);
    setCompetencia(item.competencia || '');
    setDocumento(item.documento || '');
    setParceiroId(item.parceiro_id || '');
    setHistorico(item.historico || '');
    setPlaca(item.placa || '');
    setKm(item.km || '');
    setQuantidade(item.quantidade || '');
    setPlanoContaId(item.plano_conta_id || '');
    setReceitas(item.receitas || '0');
    setDespesas(item.despesas || '0');
    setModalOpen(true);
  };

  const openDelete = (item) => { setDeletingItem(item); setConfirmOpen(true); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        data: dataStr,
        competencia,
        documento,
        parceiro_id: parceiroId || null,
        historico,
        placa,
        km: km ? Number(km) : null,
        quantidade: quantidade ? Number(quantidade) : null,
        plano_conta_id: planoContaId || null,
        receitas: Number(receitas || 0),
        despesas: Number(despesas || 0),
      };
      // Saldo is calculated trigger/backend usually, or we can just send it empty.
      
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

  const [filteredItems, setFilteredItems] = useState([]);
  // ── Column visibility ────────────────────────────────────────────────
  const ALL_COLUMNS_CAIXA = [{"key":"data","label":"Data"},{"key":"competencia","label":"Comp."},{"key":"documento","label":"Nº Doc"},{"key":"parceiro","label":"Parceiro"},{"key":"historico","label":"Histórico"},{"key":"placa","label":"Placa"},{"key":"km","label":"KM"},{"key":"quantidade","label":"Qtd"},{"key":"plano_conta_cod","label":"Cód"},{"key":"plano_conta_nome","label":"Conta"},{"key":"receitas","label":"Receitas"},{"key":"despesas","label":"Despesas"},{"key":"saldo_dinamico","label":"Saldo"}];
  const DEFAULT_VISIBLE_CAIXA = ["data","parceiro","historico","placa","plano_conta_cod","plano_conta_nome","receitas","despesas","saldo_dinamico"];
  const { visibleKeys, toggleColumn } = useColumnVisibility(
    'caixa',
    ALL_COLUMNS_CAIXA.map(c => c.key),
    DEFAULT_VISIBLE_CAIXA
  );
  const [colPopoverOpen, setColPopoverOpen] = React.useState(false);

  const itemsWithDynamicSaldo = useMemo(() => {
    // Sort oldest to newest to compute running balance
    const ascItems = [...items].reverse();
    let currentSaldo = 0; // Saldo Inicial zerado para o Caixa
    const withSaldo = ascItems.map(item => {
      currentSaldo += (Number(item.receitas) || 0) - (Number(item.despesas) || 0);
      return { ...item, saldo_dinamico: currentSaldo };
    });
    // Reverse back to newest first for display
    return withSaldo.reverse();
  }, [items]);

  const columns = useMemo(() => [
    { key: 'data', label: 'DATA', style: { width: '7%' }, filterType: 'date', render: (val) => new Date(val.includes('T') ? val : val + 'T12:00:00').toLocaleDateString('pt-BR') },
    { key: 'competencia', label: 'COMP.', style: { width: '5%' }, filterType: 'category' },
    { key: 'documento', label: 'Nº DOC', style: { width: '5%' }, filterType: 'category' },
    { key: 'parceiro', label: 'PARCEIRO', style: { width: '14%' }, filterType: 'category', filterValue: row => row.parceiro?.nome, render: (val) => val?.nome || '—' },
    { key: 'historico', label: 'HISTÓRICO', style: { width: '14%' }, filterType: 'category' },
    { key: 'placa', label: 'PLACA', style: { width: '6%' }, filterType: 'category' },
    { key: 'km', label: 'KM', style: { width: '4%' }, filterType: 'category' },
    { key: 'quantidade', label: 'QTD', style: { width: '4%' }, filterType: 'category' },
    { key: 'plano_conta_cod', label: 'CÓD', style: { width: '3%' }, filterType: 'category', filterValue: row => row.plano_conta?.codigo, render: (_, row) => row.plano_conta?.codigo || '—' },
    { key: 'plano_conta_nome', label: 'CONTA', style: { width: '12%' }, filterType: 'category', filterValue: row => row.plano_conta?.nome, render: (_, row) => row.plano_conta?.nome || '—' },
    { key: 'receitas', label: 'RECEITAS', style: { width: '7%' }, filterType: 'category', render: (val) => val > 0 ? <span style={{color:"#16a34a", fontWeight: 500}}>{formatCurrency(val)}</span> : '—' },
    { key: 'despesas', label: 'DESPESAS', style: { width: '7%' }, filterType: 'category', render: (val) => val > 0 ? <span style={{color:"#dc2626", fontWeight: 500}}>{formatCurrency(val)}</span> : '—' },
    { key: 'saldo_dinamico', label: 'SALDO', style: { width: '7%' }, filterType: 'category', render: (val) => <strong>{formatCurrency(val)}</strong> },
  ], []);

  const totalReceitas = filteredItems.reduce((acc, row) => acc + (Number(row.receitas) || 0), 0);
  const totalDespesas = filteredItems.reduce((acc, row) => acc + (Number(row.despesas) || 0), 0);
  const saldoPeriodo = filteredItems.length > 0 ? filteredItems[0].saldo_dinamico : 0;

  return (
    <div className="config-tab-content animate-fade-in">
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginBottom: 'var(--space-5)' }}>
        
        
        <ColumnTogglePopover
          allColumns={ALL_COLUMNS_CAIXA}
          visibleKeys={visibleKeys}
          onToggle={toggleColumn}
          isOpen={colPopoverOpen}
          onClose={() => setColPopoverOpen(false)}
          onButtonClick={() => setColPopoverOpen(o => !o)}
        />
        <button className="btn btn-primary" onClick={openCreate}>Novo Lançamento</button>
      </div>
      <div className="kpi-grid">
        <div className="stat-card">
          <div style={{ fontSize: 11, color: "#71717a", textTransform: "uppercase", fontWeight: 500, letterSpacing: "0.05em" }}>Receitas do Período</div>
          <div style={{ fontSize: 24, fontWeight: 700, color: "#16a34a", marginTop: '4px' }}>
            {formatCurrency(totalReceitas)}
          </div>
        </div>
        <div className="stat-card">
          <div style={{ fontSize: 11, color: "#71717a", textTransform: "uppercase", fontWeight: 500, letterSpacing: "0.05em" }}>Despesas do Período</div>
          <div style={{ fontSize: 24, fontWeight: 700, color: "#dc2626", marginTop: '4px' }}>
            {formatCurrency(totalDespesas)}
          </div>
        </div>
        <div className="stat-card">
          <div style={{ fontSize: 11, color: "#71717a", textTransform: "uppercase", fontWeight: 500, letterSpacing: "0.05em" }}>Resultado (Líquido)</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, color: saldoPeriodo >= 0 ? 'var(--success)' : 'var(--destructive)', marginTop: '4px' }}>
            {formatCurrency(saldoPeriodo)}
          </div>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={itemsWithDynamicSaldo}
        onEdit={openEdit}
        onDelete={openDelete}
        visibleColumns={visibleKeys}
        isLoading={isLoading}
        onDataFiltered={setFilteredItems}
      />

      <Modal
        isOpen={modalOpen}
        onClose={() => { setModalOpen(false); resetForm(); }}
        title={editingItem ? 'Editar Lançamento' : 'Novo Lançamento'}
      >
        <form onSubmit={handleSubmit}>
          <div className="veiculo-form-grid">
            <FormField label="Data" id="cc-data" type="date" value={dataStr} onChange={e => setDataStr(e.target.value)} required />
            <FormField label="Competência" id="cc-comp" placeholder="MM/AAAA" value={competencia} onChange={e => setCompetencia(e.target.value)} />
            <FormField label="Nº DOC" id="cc-doc" value={documento} onChange={e => setDocumento(e.target.value)} />
            <FormField 
              label="Parceiro" id="cc-parc" type="select" value={parceiroId} onChange={e => setParceiroId(e.target.value)}
              options={parceiros.map(p => ({ value: p.id, label: p.nome }))} placeholder="Selecione..."
            />
            <FormField label="Placa" id="cc-placa" type="select" value={placa} onChange={e => setPlaca(e.target.value)}
              options={veiculos.map(v => ({ value: v.placa, label: v.placa }))} placeholder="Selecione (opcional)" />
            <FormField label="KM" id="cc-km" type="number" value={km} onChange={e => setKm(e.target.value)} />
            <FormField label="Quantidade" id="cc-qtd" type="number" value={quantidade} onChange={e => setQuantidade(e.target.value)} />
            <FormField 
              label="Plano de Conta" id="cc-conta" type="select" value={planoContaId} onChange={e => setPlanoContaId(e.target.value)} required
              options={planoContas.map(p => ({ value: p.id, label: `${p.codigo} - ${p.nome}` }))} placeholder="Selecione..."
            />
            <FormField label="Receitas (R$)" id="cc-rec" type="number" step="0.01" value={receitas} onChange={e => setReceitas(e.target.value)} />
            <FormField label="Despesas (R$)" id="cc-desp" type="number" step="0.01" value={despesas} onChange={e => setDespesas(e.target.value)} />
            <div className="veiculo-form-full">
              <FormField label="Histórico" id="cc-hist" type="textarea" value={historico} onChange={e => setHistorico(e.target.value)} required />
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
        message="Deseja realmente excluir este lançamento da Conta Corrente?"
        isLoading={saving}
      />
    </div>
  );
}
