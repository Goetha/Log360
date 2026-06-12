import React, { useState, useMemo } from 'react';
import Modal from '../shared/Modal';
import ConfirmDialog from '../shared/ConfirmDialog';
import DataTable from '../shared/DataTable';
import FormField from '../shared/FormField';
import ModalConciliacao from '../shared/ModalConciliacao';
import { usePedagio } from '../../hooks/usePedagio';
import { useParceiros } from '../../hooks/useParceiros';
import { usePlanoContas } from '../../hooks/usePlanoContas';
import { useVeiculos } from '../../hooks/useVeiculos';
import { useColumnVisibility } from '../../hooks/useColumnVisibility';
import ColumnTogglePopover from '../shared/ColumnTogglePopover';

const formatCurrency = (val) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(val) || 0);

export default function TabPedagio() {
  const { items, isLoading, createItem, updateItem, deleteItem } = usePedagio();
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
  const ALL_COLUMNS_PEDAGIO = [{"key":"data","label":"Data"},{"key":"competencia","label":"Comp."},{"key":"documento","label":"Nº Doc"},{"key":"parceiro","label":"Parceiro"},{"key":"historico","label":"Histórico"},{"key":"placa","label":"Placa"},{"key":"km","label":"KM"},{"key":"quantidade","label":"Qtd"},{"key":"plano_conta_cod","label":"Cód"},{"key":"plano_conta_nome","label":"Conta"},{"key":"receitas","label":"Receitas"},{"key":"despesas","label":"Despesas"},{"key":"saldo","label":"Saldo"}];
  const DEFAULT_VISIBLE_PEDAGIO = ["data","parceiro","historico","placa","plano_conta_cod","plano_conta_nome","despesas"];
  const { visibleKeys, toggleColumn } = useColumnVisibility(
    'pedagio',
    ALL_COLUMNS_PEDAGIO.map(c => c.key),
    DEFAULT_VISIBLE_PEDAGIO
  );
  const [colPopoverOpen, setColPopoverOpen] = React.useState(false);

  // Form states — matching DB schema: data, competencia, documento, parceiro_id, historico, placa, km, quantidade, plano_conta_id, receitas, despesas
  const [data, setData] = useState(new Date().toISOString().split('T')[0]);
  const [competencia, setCompetencia] = useState('');
  const [documento, setDocumento] = useState('');
  const [parceiroId, setParceiroId] = useState('');
  const [historico, setHistorico] = useState('');
  const [placa, setPlaca] = useState('');
  const [km, setKm] = useState('');
  const [quantidade, setQuantidade] = useState('');
  const [planoContaId, setPlanoContaId] = useState('');
  const [receitas, setReceitas] = useState('0');
  const [despesas, setDespesas] = useState('');

  const fornecedores = parceiros.filter(p => p.tipo === 'fornecedor');

  const resetForm = () => {
    setData(new Date().toISOString().split('T')[0]);
    setCompetencia(''); setDocumento(''); setParceiroId('');
    setHistorico(''); setPlaca(''); setKm(''); setQuantidade('');
    setPlanoContaId(''); setReceitas('0'); setDespesas('');
    setEditingItem(null);
  };

  const openCreate = () => { resetForm(); setModalOpen(true); };

  const openEdit = (item) => {
    setEditingItem(item);
    setData(item.data);
    setCompetencia(item.competencia || '');
    setDocumento(item.documento || '');
    setParceiroId(item.parceiro_id || '');
    setHistorico(item.historico || '');
    setPlaca(item.placa || '');
    setKm(item.km || '');
    setQuantidade(item.quantidade || '');
    setPlanoContaId(item.plano_conta_id || '');
    setReceitas(item.receitas || '0');
    setDespesas(item.despesas || '');
    setModalOpen(true);
  };

  const openDelete = (item) => { setDeletingItem(item); setConfirmOpen(true); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        data,
        competencia,
        documento,
        parceiro_id: parceiroId || null,
        historico,
        placa,
        km: km ? Number(km) : null,
        quantidade: quantidade ? Number(quantidade) : null,
        plano_conta_id: planoContaId || null,
        receitas: receitas ? Number(receitas) : 0,
        despesas: despesas ? Number(despesas) : 0,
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

  // Spec: 12 colunas — DATA, Comp., Nº DOC, PARCEIRO, HISTÓRICO, PLACA, KM, QTDADE, CÓD(69), CONTA(PEDAGIO), RECEITAS(0), DESPESAS
  const columns = [
    { key: 'status', label: 'Status', render: (_, row) => row.conciliado ? <span className="badge badge-success">Conciliado</span> : <span className="badge badge-warning">Pendente</span> },
    { key: 'data', label: 'DATA', render: (val) => new Date(val.includes('T') ? val : val + 'T12:00:00').toLocaleDateString('pt-BR') },
    { key: 'competencia', label: 'Comp.' },
    { key: 'documento', label: 'Nº DOC' },
    { key: 'parceiro', label: 'PARCEIRO', render: (val) => val?.nome || '—' },
    { key: 'historico', label: 'HISTÓRICO' },
    { key: 'placa', label: 'PLACA' },
    { key: 'km', label: 'KM' },
    { key: 'quantidade', label: 'QTDADE' },
    { key: 'plano_conta_cod', label: 'CÓD.', render: (_, row) => row.plano_conta?.codigo || '—' },
    { key: 'plano_conta_nome', label: 'CONTA', render: (_, row) => row.plano_conta?.nome || '—' },
    { key: 'receitas', label: 'RECEITAS', render: (val) => val > 0 ? <span style={{color:"#16a34a", fontWeight: 500}}>R$ {Number(val).toFixed(2)}</span> : '—' },
    { key: 'despesas', label: 'DESPESAS', render: (val) => val > 0 ? <span style={{color:"#dc2626", fontWeight: 500}}>R$ {Number(val).toFixed(2)}</span> : '—' },
  ];

  const fonte = useMemo(() => filteredItems.length > 0 ? filteredItems : items, [filteredItems, items]);
  const totalDespesas = fonte.reduce((acc, row) => acc + (Number(row.despesas) || 0), 0);
  const qtdLancamentos = fonte.length;
  const pendentesConciliar = fonte.filter(i => !i.conciliado).length;
  const mediaLancamento = qtdLancamentos > 0 ? (totalDespesas / qtdLancamentos) : 0;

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
          allColumns={ALL_COLUMNS_PEDAGIO}
          visibleKeys={visibleKeys}
          onToggle={toggleColumn}
          isOpen={colPopoverOpen}
          onClose={() => setColPopoverOpen(false)}
          onButtonClick={() => setColPopoverOpen(o => !o)}
        />
        <button className="btn btn-primary" onClick={openCreate}>+ Novo Pedágio</button>
      </div>
      <div className="kpi-grid">
        <div className="stat-card">
          <div style={{ fontSize: 11, color: "#71717a", textTransform: "uppercase", fontWeight: 500, letterSpacing: "0.05em" }}>Total de Despesas</div>
          <div style={{ fontSize: 24, fontWeight: 700, color: "#dc2626", marginTop: '4px' }}>
            {formatCurrency(totalDespesas)}
          </div>
        </div>
        <div className="stat-card">
          <div style={{ fontSize: 11, color: "#71717a", textTransform: "uppercase", fontWeight: 500, letterSpacing: "0.05em" }}>Lançamentos</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--foreground)', marginTop: '4px' }}>
            {qtdLancamentos}
          </div>
        </div>
        <div className="stat-card">
          <div style={{ fontSize: 11, color: "#71717a", textTransform: "uppercase", fontWeight: 500, letterSpacing: "0.05em" }}>Pendentes Conciliação</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--warning)', marginTop: '4px' }}>
            {pendentesConciliar}
          </div>
        </div>
        <div className="stat-card">
          <div style={{ fontSize: 11, color: "#71717a", textTransform: "uppercase", fontWeight: 500, letterSpacing: "0.05em" }}>Média por Lançamento</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--foreground)', marginTop: '4px' }}>
            {formatCurrency(mediaLancamento)}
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
        title={editingItem ? 'Editar Pedágio' : 'Novo Pedágio'}
      >
        <form onSubmit={handleSubmit}>
          <div className="veiculo-form-grid">
            <FormField label="DATA" id="p-data" type="date" value={data} onChange={e => setData(e.target.value)} required />
            <FormField label="Comp." id="p-comp" placeholder="MM/AAAA" value={competencia} onChange={e => setCompetencia(e.target.value)} />
            <FormField label="Nº DOC" id="p-doc" value={documento} onChange={e => setDocumento(e.target.value)} />
            
            <FormField 
              label="PARCEIRO (Operadora)" id="p-parc" type="select" value={parceiroId} onChange={e => setParceiroId(e.target.value)}
              options={fornecedores.map(p => ({ value: p.id, label: p.nome }))} placeholder="Selecione..." required
            />
            <FormField label="PLACA" id="p-placa" type="select" value={placa} onChange={e => setPlaca(e.target.value)}
              options={veiculos.map(v => ({ value: v.placa, label: v.placa }))} placeholder="Selecione..." required />
            
            <FormField label="KM" id="p-km" type="number" value={km} onChange={e => setKm(e.target.value)} />
            <FormField label="QTDADE" id="p-qtd" type="number" value={quantidade} onChange={e => setQuantidade(e.target.value)} />
            
            <FormField 
              label="CÓD / CONTA (Ex: 69 - Pedágio)" id="p-conta" type="select" value={planoContaId} onChange={e => setPlanoContaId(e.target.value)}
              options={planoContas.map(p => ({ value: p.id, label: `${p.codigo} - ${p.nome}` }))} placeholder="Selecione..." required
            />

            <FormField label="RECEITAS (R$)" id="p-rec" type="number" step="0.01" value={receitas} onChange={e => setReceitas(e.target.value)} />
            <FormField label="DESPESAS (R$)" id="p-desp" type="number" step="0.01" value={despesas} onChange={e => setDespesas(e.target.value)} required />

            <div className="veiculo-form-full">
              <FormField label="HISTÓRICO (Descrição)" id="p-hist" type="textarea" value={historico} onChange={e => setHistorico(e.target.value)} required />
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
        message="Deseja realmente excluir este pedágio?"
        isLoading={saving}
      />

      <ModalConciliacao
        isOpen={conciliacaoOpen}
        onClose={() => setConciliacaoOpen(false)}
        selectedItems={items.filter(i => selectedRows.includes(i.id)).map(i => ({...i, valor: i.despesas}))}
        sourceTable="lancamentos_pedagio"
        tipoLancamento="despesa"
        historicoPadrao="Conciliação de Pedágios (Despesas)"
        onSuccess={() => {
          setSelectedRows([]);
          window.location.reload();
        }}
      />
    </div>
  );
}
