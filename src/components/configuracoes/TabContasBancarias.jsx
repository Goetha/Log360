import React, { useState } from 'react';
import Modal from '../shared/Modal';
import ConfirmDialog from '../shared/ConfirmDialog';
import DataTable from '../shared/DataTable';
import FormField from '../shared/FormField';
import { useContasBancarias } from '../../hooks/useContasBancarias';

export default function TabContasBancarias() {
  const { items, isLoading, createItem, updateItem, deleteItem } = useContasBancarias();
  
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [deletingItem, setDeletingItem] = useState(null);
  const [saving, setSaving] = useState(false);

  const [banco, setBanco] = useState('');
  const [agencia, setAgencia] = useState('');
  const [conta, setConta] = useState('');

  const resetForm = () => {
    setBanco('');
    setAgencia('');
    setConta('');
    setEditingItem(null);
  };

  const openCreate = () => { resetForm(); setModalOpen(true); };

  const openEdit = (item) => {
    setEditingItem(item);
    setBanco(item.banco);
    setAgencia(item.agencia);
    setConta(item.conta);
    setModalOpen(true);
  };

  const openDelete = (item) => { setDeletingItem(item); setConfirmOpen(true); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingItem) {
        await updateItem(editingItem.id, { banco, agencia, conta });
      } else {
        await createItem({ banco, agencia, conta });
      }
      setModalOpen(false);
      resetForm();
    } catch (err) { /* toast handled in hook */ } finally { setSaving(false); }
  };

  const handleDelete = async () => {
    setSaving(true);
    try {
      await deleteItem(deletingItem.id);
      setConfirmOpen(false);
      setDeletingItem(null);
    } catch (err) { /* toast handled in hook */ } finally { setSaving(false); }
  };

  const columns = [
    { key: 'banco', label: 'Banco' },
    { key: 'agencia', label: 'Agência' },
    { key: 'conta', label: 'Conta' },
  ];

  return (
    <div className="config-tab-content animate-fade-in">
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 'var(--space-5)' }}>
        <button className="btn btn-primary" onClick={openCreate}>+ Nova Conta Bancária</button>
      </div>

      <DataTable
        title="Contas Bancárias"
        columns={columns}
        data={items}
        onEdit={openEdit}
        onDelete={openDelete}
        isLoading={isLoading}
        searchKeys={['banco', 'agencia', 'conta']}
        searchPlaceholder="Buscar por banco, agência ou conta..."
      />

      <Modal
        isOpen={modalOpen}
        onClose={() => { setModalOpen(false); resetForm(); }}
        title={editingItem ? 'Editar Conta Bancária' : 'Nova Conta Bancária'}
      >
        <form onSubmit={handleSubmit}>
          <FormField label="Banco" id="cb-banco" placeholder="Ex: Banco do Brasil" value={banco} onChange={(e) => setBanco(e.target.value)} required />
          <FormField label="Agência" id="cb-agencia" placeholder="Ex: 1234-5" value={agencia} onChange={(e) => setAgencia(e.target.value)} required />
          <FormField label="Conta" id="cb-conta" placeholder="Ex: 12345-6" value={conta} onChange={(e) => setConta(e.target.value)} required />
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
        title="Excluir Conta Bancária"
        message={`Deseja excluir a conta ${deletingItem?.banco} Ag: ${deletingItem?.agencia} Cc: ${deletingItem?.conta}?`}
        isLoading={saving}
      />
    </div>
  );
}
