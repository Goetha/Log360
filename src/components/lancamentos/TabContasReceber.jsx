import React, { useState, useMemo } from 'react';
import Modal from '../shared/Modal';
import ConfirmDialog from '../shared/ConfirmDialog';
import DataTable from '../shared/DataTable';
import FormField from '../shared/FormField';
import ModalConciliacao from '../shared/ModalConciliacao';
import { useContasReceber } from '../../hooks/useContasReceber';
import { useParceiros } from '../../hooks/useParceiros';
import { usePlanoContas } from '../../hooks/usePlanoContas';
import { useVeiculos } from '../../hooks/useVeiculos';
import { useColumnVisibility } from '../../hooks/useColumnVisibility';
import ColumnTogglePopover from '../shared/ColumnTogglePopover';

export default function TabContasReceber() {
  const { items, isLoading, createItem, updateItem, deleteItem } = useContasReceber();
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
  const ALL_COLUMNS_CONTAS_RECEBER = [{"key":"status","label":"Status"},{"key":"data","label":"Data"},{"key":"doc_magna","label":"Nº Doc. Magna"},{"key":"doc_riolog","label":"Nº Doc. RioLog"},{"key":"pagador","label":"Pagador"},{"key":"cliente","label":"Cliente"},{"key":"placa","label":"Placa"},{"key":"origem","label":"Origem"},{"key":"destino","label":"Destino"},{"key":"peso","label":"Peso"},{"key":"temperatura","label":"Temp. ºC"},{"key":"km","label":"KM"},{"key":"meta_consumo","label":"Meta"},{"key":"litros_meta","label":"Lts Meta"},{"key":"data_agenda","label":"Agenda"},{"key":"data_chegada","label":"Chegada"},{"key":"data_descarga","label":"Descarga"},{"key":"data_vencimento","label":"Vencimento"},{"key":"valor_icms","label":"ICMS"},{"key":"valor_seguro","label":"Seguro"},{"key":"valor_receber_sicms","label":"R$ a Rec. S/ICMS"},{"key":"valor_recebido","label":"R$ Recebido"},{"key":"descontos_acrescimos","label":"Desc./Acresc."},{"key":"saldo","label":"Saldo"},{"key":"data_recebimento","label":"Data Recebimento"}];
  const DEFAULT_VISIBLE_CONTAS_RECEBER = ["status","data","pagador","cliente","placa","origem","destino","valor_receber_sicms","valor_recebido","saldo","data_vencimento"];
  const { visibleKeys, toggleColumn } = useColumnVisibility(
    'contas_receber',
    ALL_COLUMNS_CONTAS_RECEBER.map(c => c.key),
    DEFAULT_VISIBLE_CONTAS_RECEBER
  );
  const [colPopoverOpen, setColPopoverOpen] = React.useState(false);

  // Form states
  const [data, setData] = useState(new Date().toISOString().split('T')[0]);
  const [docMagna, setDocMagna] = useState('');
  const [docRiolog, setDocRiolog] = useState('');
  const [pagadorId, setPagadorId] = useState('');
  const [clienteId, setClienteId] = useState('');
  const [placa, setPlaca] = useState('');
  const [origem, setOrigem] = useState('');
  const [destino, setDestino] = useState('');
  const [peso, setPeso] = useState('');
  const [temperatura, setTemperatura] = useState('');
  const [km, setKm] = useState('');
  const [metaConsumo, setMetaConsumo] = useState('');
  const [litrosMeta, setLitrosMeta] = useState('');
  
  // Datetimes need formatting for inputs
  const formatDateTimeLocal = (dateString) => {
    if (!dateString) return '';
    const d = new Date(dateString);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  };
  
  const [dataAgenda, setDataAgenda] = useState('');
  const [dataChegada, setDataChegada] = useState('');
  const [dataDescarga, setDataDescarga] = useState('');
  
  const [dataVencimento, setDataVencimento] = useState('');
  const [valorIcms, setValorIcms] = useState('');
  const [valorSeguro, setValorSeguro] = useState('');
  const [valorReceberSicms, setValorReceberSicms] = useState('');
  const [valorRecebido, setValorRecebido] = useState('');
  const [descontosAcrescimos, setDescontosAcrescimos] = useState('');
  const [dataRecebimento, setDataRecebimento] = useState('');
  const [planoContaId, setPlanoContaId] = useState('');

  const clientes = parceiros.filter(p => p.tipo === 'cliente');
  const pagadores = parceiros; // O pagador pode ser qualquer um

  const resetForm = () => {
    setData(new Date().toISOString().split('T')[0]);
    setDocMagna(''); setDocRiolog(''); setPagadorId(''); setClienteId('');
    setPlaca(''); setOrigem(''); setDestino(''); setPeso(''); setTemperatura('');
    setKm(''); setMetaConsumo(''); setLitrosMeta('');
    setDataAgenda(''); setDataChegada(''); setDataDescarga('');
    setDataVencimento(''); setValorIcms(''); setValorSeguro('');
    setValorReceberSicms(''); setValorRecebido(''); setDescontosAcrescimos('');
    setDataRecebimento(''); setPlanoContaId('');
    setEditingItem(null);
  };

  const openCreate = () => { resetForm(); setModalOpen(true); };

  const openEdit = (item) => {
    setEditingItem(item);
    setData(item.data);
    setDocMagna(item.doc_magna || ''); setDocRiolog(item.doc_riolog || '');
    setPagadorId(item.pagador_id || ''); setClienteId(item.cliente_id || '');
    setPlaca(item.placa || ''); setOrigem(item.origem || '');
    setDestino(item.destino || ''); setPeso(item.peso || '');
    setTemperatura(item.temperatura || ''); setKm(item.km || '');
    setMetaConsumo(item.meta_consumo || ''); setLitrosMeta(item.litros_meta || '');
    setDataAgenda(formatDateTimeLocal(item.data_agenda));
    setDataChegada(formatDateTimeLocal(item.data_chegada));
    setDataDescarga(formatDateTimeLocal(item.data_descarga));
    setDataVencimento(item.data_vencimento || '');
    setValorIcms(item.valor_icms || ''); setValorSeguro(item.valor_seguro || '');
    setValorReceberSicms(item.valor_receber_sicms || '');
    setValorRecebido(item.valor_recebido || '');
    setDescontosAcrescimos(item.descontos_acrescimos || '');
    setDataRecebimento(item.data_recebimento || '');
    setPlanoContaId(item.plano_conta_id || '');
    setModalOpen(true);
  };

  const openDelete = (item) => { setDeletingItem(item); setConfirmOpen(true); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        data, doc_magna: docMagna, doc_riolog: docRiolog,
        pagador_id: pagadorId || null, cliente_id: clienteId || null,
        placa, origem, destino,
        peso: peso ? Number(peso) : null,
        temperatura: temperatura ? Number(temperatura) : null,
        km: km ? Number(km) : null,
        meta_consumo: metaConsumo ? Number(metaConsumo) : null,
        litros_meta: litrosMeta ? Number(litrosMeta) : null,
        data_agenda: dataAgenda ? new Date(dataAgenda).toISOString() : null,
        data_chegada: dataChegada ? new Date(dataChegada).toISOString() : null,
        data_descarga: dataDescarga ? new Date(dataDescarga).toISOString() : null,
        data_vencimento: dataVencimento || null,
        valor_icms: valorIcms ? Number(valorIcms) : 0,
        valor_seguro: valorSeguro ? Number(valorSeguro) : 0,
        valor_receber_sicms: valorReceberSicms ? Number(valorReceberSicms) : 0,
        valor_recebido: valorRecebido ? Number(valorRecebido) : 0,
        descontos_acrescimos: descontosAcrescimos ? Number(descontosAcrescimos) : 0,
        data_recebimento: dataRecebimento || null,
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

  const fmtDate = (val) => val ? new Date(val.includes('T') ? val : val + 'T12:00:00').toLocaleDateString('pt-BR') : '—';
  const fmtDateTime = (val) => {
    if (!val) return '—';
    const d = new Date(val);
    return `${d.toLocaleDateString('pt-BR')} ${d.toLocaleTimeString('pt-BR', {hour:'2-digit',minute:'2-digit'})}`;
  };
  const formatCurrency = (val) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(val) || 0);
  const fmtMoney = (val) => val ? formatCurrency(val) : '—';

  const columns = useMemo(() => [
    { key: 'status', label: 'Status', render: (_, row) => row.conciliado ? <span className="badge badge-success">Conciliado</span> : <span className="badge badge-warning">Pendente</span> },
    { key: 'data', label: 'DATA', render: (val) => fmtDate(val) },
    { key: 'doc_magna', label: 'Nº Doc. Magna.' },
    { key: 'doc_riolog', label: 'Nº Doc. Rio Log' },
    { key: 'pagador', label: 'PAGADOR', render: (val) => val?.nome || '—' },
    { key: 'cliente', label: 'CLIENTE', render: (val) => val?.nome || '—' },
    { key: 'placa', label: 'PLACA' },
    { key: 'origem', label: 'ORIGEM' },
    { key: 'destino', label: 'DESTINO' },
    { key: 'peso', label: 'PESO' },
    { key: 'temperatura', label: 'ºC' },
    { key: 'km', label: 'KM' },
    { key: 'meta_consumo', label: 'META' },
    { key: 'litros_meta', label: 'LTS META' },
    { key: 'data_agenda', label: 'AGENDA', render: (val) => fmtDateTime(val) },
    { key: 'data_chegada', label: 'CHEGADA', render: (val) => fmtDateTime(val) },
    { key: 'data_descarga', label: 'DESCARGA', render: (val) => fmtDateTime(val) },
    { key: 'data_vencimento', label: 'VENCIMENTO', render: (val) => fmtDate(val) },
    { key: 'valor_icms', label: 'ICMS', render: (val) => fmtMoney(val) },
    { key: 'valor_seguro', label: 'SEGURO', render: (val) => fmtMoney(val) },
    { key: 'valor_receber_sicms', label: 'R$ A RECEBER S/ICMS', render: (val) => <span style={{color:"#16a34a", fontWeight: 500}}>{fmtMoney(val)}</span> },
    { key: 'valor_recebido', label: 'R$ RECEBIDO', render: (val) => <span style={{color:"#16a34a", fontWeight: 500}}>{fmtMoney(val)}</span> },
    { key: 'descontos_acrescimos', label: '(-)DESC./ACRÉSC.(+)', render: (val) => fmtMoney(val) },
    { key: 'saldo', label: 'SALDO', render: (val) => <strong>{fmtMoney(val)}</strong> },
    { key: 'data_recebimento', label: 'DATA RECEBIMENTO', render: (val) => fmtDate(val) },
  ], []);

  const fonte = useMemo(() => filteredItems.length > 0 ? filteredItems : items, [filteredItems, items]);
  const pendentes = fonte.filter(i => !i.conciliado);
  const totalAReceber = pendentes.reduce((acc, row) => acc + (Number(row.valor_receber_sicms) || 0), 0);
  const totalRecebido = fonte.reduce((acc, row) => acc + (Number(row.valor_recebido) || 0), 0);
  const totalDescAcresc = fonte.reduce((acc, row) => acc + (Number(row.valor_recebido || 0) + Number(row.saldo || 0) - Number(row.valor_receber_sicms || 0)), 0);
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
          allColumns={ALL_COLUMNS_CONTAS_RECEBER}
          visibleKeys={visibleKeys}
          onToggle={toggleColumn}
          isOpen={colPopoverOpen}
          onClose={() => setColPopoverOpen(false)}
          onButtonClick={() => setColPopoverOpen(o => !o)}
        />
        <button className="btn btn-primary" onClick={openCreate}>+ Novo Frete</button>
      </div>
      <div className="kpi-grid">
        <div className="stat-card">
          <div style={{ fontSize: 11, color: "#71717a", textTransform: "uppercase", fontWeight: 500, letterSpacing: "0.05em" }}>Total a Receber (Pendentes)</div>
          <div style={{ fontSize: 24, fontWeight: 700, color: "#16a34a", marginTop: '4px' }}>
            {formatCurrency(totalAReceber)}
          </div>
        </div>
        <div className="stat-card">
          <div style={{ fontSize: 11, color: "#71717a", textTransform: "uppercase", fontWeight: 500, letterSpacing: "0.05em" }}>Total Recebido</div>
          <div style={{ fontSize: 24, fontWeight: 700, color: "#16a34a", marginTop: '4px' }}>
            {formatCurrency(totalRecebido)}
          </div>
        </div>
        <div className="stat-card">
          <div style={{ fontSize: 11, color: "#71717a", textTransform: "uppercase", fontWeight: 500, letterSpacing: "0.05em" }}>Saldo em Aberto</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--warning)', marginTop: '4px' }}>
            {formatCurrency(saldoAberto)}
          </div>
        </div>
        <div className="stat-card">
          <div style={{ fontSize: 11, color: "#71717a", textTransform: "uppercase", fontWeight: 500, letterSpacing: "0.05em" }}>Desc./Acrésc.</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, color: totalDescAcresc < 0 ? 'var(--destructive)' : totalDescAcresc > 0 ? 'var(--success)' : 'var(--foreground)', marginTop: '4px' }}>
            {formatCurrency(totalDescAcresc)}
          </div>
        </div>
        <div className="stat-card">
          <div style={{ fontSize: 11, color: "#71717a", textTransform: "uppercase", fontWeight: 500, letterSpacing: "0.05em" }}>Fretes Pendentes</div>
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
        title={editingItem ? 'Editar Frete' : 'Novo Frete'}
      >
        <form onSubmit={handleSubmit}>
          <div className="veiculo-form-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
            <FormField label="Data" id="cr-data" type="date" value={data} onChange={e => setData(e.target.value)} required />
            <FormField label="Nº Doc. Magna" id="cr-docm" value={docMagna} onChange={e => setDocMagna(e.target.value)} />
            <FormField label="Nº Doc. Rio Log" id="cr-docr" value={docRiolog} onChange={e => setDocRiolog(e.target.value)} />
            <FormField label="Placa" id="cr-placa" type="select" value={placa} onChange={e => setPlaca(e.target.value)}
              options={veiculos.map(v => ({ value: v.placa, label: v.placa }))} placeholder="Selecione..." />
            
            <FormField 
              label="Pagador" id="cr-pag" type="select" value={pagadorId} onChange={e => setPagadorId(e.target.value)}
              options={pagadores.map(p => ({ value: p.id, label: p.nome }))} placeholder="Selecione..." />
            <FormField 
              label="Cliente Final" id="cr-cli" type="select" value={clienteId} onChange={e => setClienteId(e.target.value)}
              options={clientes.map(p => ({ value: p.id, label: p.nome }))} placeholder="Selecione..." />
            <FormField label="Origem" id="cr-origem" value={origem} onChange={e => setOrigem(e.target.value)} />
            <FormField label="Destino" id="cr-destino" value={destino} onChange={e => setDestino(e.target.value)} />

            <FormField label="Peso (KG)" id="cr-peso" type="number" step="0.01" value={peso} onChange={e => setPeso(e.target.value)} />
            <FormField label="Temperatura (ºC)" id="cr-temp" type="number" step="0.01" value={temperatura} onChange={e => setTemperatura(e.target.value)} />
            <FormField label="KM Percorrido" id="cr-km" type="number" step="0.01" value={km} onChange={e => setKm(e.target.value)} />
            <FormField label="Meta Consumo" id="cr-meta" type="number" step="0.01" value={metaConsumo} onChange={e => setMetaConsumo(e.target.value)} />

            <FormField label="Agenda" id="cr-agenda" type="datetime-local" value={dataAgenda} onChange={e => setDataAgenda(e.target.value)} />
            <FormField label="Chegada" id="cr-chegada" type="datetime-local" value={dataChegada} onChange={e => setDataChegada(e.target.value)} />
            <FormField label="Descarga" id="cr-desc" type="datetime-local" value={dataDescarga} onChange={e => setDataDescarga(e.target.value)} />
            <FormField label="Data Vencimento" id="cr-dvcto" type="date" value={dataVencimento} onChange={e => setDataVencimento(e.target.value)} />

            <FormField label="Valor ICMS (R$)" id="cr-icms" type="number" step="0.01" value={valorIcms} onChange={e => setValorIcms(e.target.value)} />
            <FormField label="Valor Seguro (R$)" id="cr-seg" type="number" step="0.01" value={valorSeguro} onChange={e => setValorSeguro(e.target.value)} />
            <FormField label="A Receber (S/ICMS)" id="cr-vrec" type="number" step="0.01" value={valorReceberSicms} onChange={e => setValorReceberSicms(e.target.value)} />
            <FormField label="Recebido (R$)" id="cr-receb" type="number" step="0.01" value={valorRecebido} onChange={e => setValorRecebido(e.target.value)} />

            <FormField label="Descontos/Acrésc." id="cr-descacr" type="number" step="0.01" value={descontosAcrescimos} onChange={e => setDescontosAcrescimos(e.target.value)} />
            <FormField label="Data Recebimento" id="cr-drec" type="date" value={dataRecebimento} onChange={e => setDataRecebimento(e.target.value)} />
            <div style={{ gridColumn: 'span 2' }}>
              <FormField 
                label="Conta (Ex: Fretes)" id="cr-conta" type="select" value={planoContaId} onChange={e => setPlanoContaId(e.target.value)}
                options={planoContas.map(p => ({ value: p.id, label: `${p.codigo} - ${p.nome}` }))} placeholder="Selecione..." required
              />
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
        message="Deseja realmente excluir este frete?"
        isLoading={saving}
      />

      <ModalConciliacao
        isOpen={conciliacaoOpen}
        onClose={() => setConciliacaoOpen(false)}
        selectedItems={items.filter(i => selectedRows.includes(i.id))}
        sourceTable="lancamentos_contas_receber"
        tipoLancamento="receita"
        historicoPadrao="Conciliação de Fretes (Receitas)"
        onSuccess={() => {
          setSelectedRows([]);
          window.location.reload();
        }}
      />
    </div>
  );
}
