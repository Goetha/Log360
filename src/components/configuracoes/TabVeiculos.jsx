import React, { useState } from 'react';
import Modal from '../shared/Modal';
import ConfirmDialog from '../shared/ConfirmDialog';
import DataTable from '../shared/DataTable';
import FormField from '../shared/FormField';
import { useVeiculos } from '../../hooks/useVeiculos';

export default function TabVeiculos() {
  const { items, carretas, operacoes, isLoading, createItem, updateItem, deleteItem } = useVeiculos();
  
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [deletingItem, setDeletingItem] = useState(null);
  const [saving, setSaving] = useState(false);

  const [placa, setPlaca] = useState('');
  const [tipo, setTipo] = useState('');
  const [carretaId, setCarretaId] = useState('');
  const [operacaoId, setOperacaoId] = useState('');
  const [descricao, setDescricao] = useState('');

  const resetForm = () => {
    setPlaca('');
    setTipo('');
    setCarretaId('');
    setOperacaoId('');
    setDescricao('');
    setEditingItem(null);
  };

  const openCreate = () => { resetForm(); setModalOpen(true); };

  const openEdit = (item) => {
    setEditingItem(item);
    setPlaca(item.placa);
    setTipo(item.tipo);
    setCarretaId(item.carreta_id || '');
    setOperacaoId(item.operacao_id || '');
    setDescricao(item.descricao || '');
    setModalOpen(true);
  };

  const openDelete = (item) => { setDeletingItem(item); setConfirmOpen(true); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        placa: placa.toUpperCase(),
        tipo,
        carreta_id: carretaId || null,
        operacao_id: operacaoId || null,
        descricao,
      };
      if (editingItem) {
        await updateItem(editingItem.id, payload);
      } else {
        await createItem(payload);
      }
      setModalOpen(false);
      resetForm();
    } catch (err) { /* toast handled */ } finally { setSaving(false); }
  };

  const handleDelete = async () => {
    setSaving(true);
    try {
      await deleteItem(deletingItem.id);
      setConfirmOpen(false);
      setDeletingItem(null);
    } catch (err) { /* toast handled */ } finally { setSaving(false); }
  };

  // Carretas disponíveis para vincular (exclui o veículo que está sendo editado)
  const carretasDisponiveis = carretas.filter((c) => {
    if (editingItem && c.id === editingItem.id) return false;
    return true;
  });

  const columns = [
    { key: 'placa', label: 'Placa' },
    {
      key: 'tipo',
      label: 'Tipo',
      render: (value) => (
        <span className={`badge badge-${value}`}>
          {value === 'cavalo' ? 'Cavalo' : 'Carreta'}
        </span>
      ),
    },
    {
      key: 'carreta',
      label: 'Carreta Vinculada',
      render: (value) => value?.placa || '—',
    },
    {
      key: 'operacao',
      label: 'Operação',
      render: (value) => value?.nome || '—',
    },
    { key: 'descricao', label: 'Descrição', render: (value) => value || '—' },
  ];

  return (
    <div className="config-tab-content animate-fade-in">
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 'var(--space-5)' }}>
        <button className="btn btn-primary" onClick={openCreate}>+ Novo Veículo</button>
      </div>

      <DataTable
        title="Veículos"
        columns={columns}
        data={items}
        onEdit={openEdit}
        onDelete={openDelete}
        isLoading={isLoading}
        searchKeys={['placa', 'tipo', 'descricao']}
        searchPlaceholder="Buscar por placa, tipo ou descrição..."
      />

      <Modal
        isOpen={modalOpen}
        onClose={() => { setModalOpen(false); resetForm(); }}
        title={editingItem ? 'Editar Veículo' : 'Novo Veículo'}
      >
        <form onSubmit={handleSubmit}>
          <div className="veiculo-form-grid">
            <FormField
              label="Placa"
              id="veic-placa"
              placeholder="Ex: ABC1D23"
              value={placa}
              onChange={(e) => setPlaca(e.target.value)}
              required
            />
            <FormField
              label="Tipo"
              id="veic-tipo"
              type="select"
              placeholder="Selecione o tipo"
              value={tipo}
              onChange={(e) => { setTipo(e.target.value); if (e.target.value !== 'cavalo') setCarretaId(''); }}
              required
              options={[
                { value: 'cavalo', label: 'Cavalo' },
                { value: 'carreta', label: 'Carreta' },
              ]}
            />

            {tipo === 'cavalo' && (
              <FormField
                label="Carreta Vinculada"
                id="veic-carreta"
                type="select"
                placeholder="Nenhuma (opcional)"
                value={carretaId}
                onChange={(e) => setCarretaId(e.target.value)}
                options={carretasDisponiveis.map((c) => ({
                  value: c.id,
                  label: c.placa,
                }))}
              />
            )}

            <FormField
              label="Operação"
              id="veic-operacao"
              type="select"
              placeholder="Nenhuma (opcional)"
              value={operacaoId}
              onChange={(e) => setOperacaoId(e.target.value)}
              options={operacoes.map((op) => ({
                value: op.id,
                label: op.nome,
              }))}
            />

            <div className="veiculo-form-full">
              <FormField
                label="Descrição"
                id="veic-descricao"
                type="textarea"
                placeholder="Informações adicionais sobre o veículo..."
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={() => { setModalOpen(false); resetForm(); }}>
              Cancelar
            </button>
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
        title="Excluir Veículo"
        message={`Deseja excluir o veículo "${deletingItem?.placa}"?`}
        isLoading={saving}
      />
    </div>
  );
}
