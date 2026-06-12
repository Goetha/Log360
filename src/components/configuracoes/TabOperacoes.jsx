import React, { useState } from 'react';
import Modal from '../shared/Modal';
import ConfirmDialog from '../shared/ConfirmDialog';
import DataTable from '../shared/DataTable';
import FormField from '../shared/FormField';
import { useOperacoes } from '../../hooks/useOperacoes';

export default function TabOperacoes() {
  const { items, isLoading, createItem, updateItem, deleteItem } = useOperacoes();
  
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [deletingItem, setDeletingItem] = useState(null);
  const [saving, setSaving] = useState(false);

  const [nome, setNome] = useState('');

  const resetForm = () => { setNome(''); setEditingItem(null); };
  const openCreate = () => { resetForm(); setModalOpen(true); };

  const openEdit = (item) => {
    setEditingItem(item);
    setNome(item.nome);
    setModalOpen(true);
  };

  const openDelete = (item) => { setDeletingItem(item); setConfirmOpen(true); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingItem) {
        await updateItem(editingItem.id, { nome });
      } else {
        await createItem({ nome });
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

  const columns = [
    { key: 'nome', label: 'Nome da Operação' },
  ];

  return (
    <div className="config-tab-content animate-fade-in">
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 'var(--space-5)' }}>
        <button className="btn btn-primary" onClick={openCreate}>+ Nova Operação</button>
      </div>

      <DataTable
        title="Operações"
        columns={columns}
        data={items}
        onEdit={openEdit}
        onDelete={openDelete}
        isLoading={isLoading}
        searchKeys={['nome']}
        searchPlaceholder="Buscar operação..."
      />

      <Modal
        isOpen={modalOpen}
        onClose={() => { setModalOpen(false); resetForm(); }}
        title={editingItem ? 'Editar Operação' : 'Nova Operação'}
      >
        <form onSubmit={handleSubmit}>
          <FormField label="Nome" id="op-nome" placeholder="Ex: Frigo, Granel, Carga Seca..." value={nome} onChange={(e) => setNome(e.target.value)} required />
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
        title="Excluir Operação"
        message={`Deseja excluir a operação "${deletingItem?.nome}"?`}
        isLoading={saving}
      />
    </div>
  );
}
