import React, { useState } from 'react';
import Modal from '../shared/Modal';
import ConfirmDialog from '../shared/ConfirmDialog';
import DataTable from '../shared/DataTable';
import FormField from '../shared/FormField';
import { useParceiros } from '../../hooks/useParceiros';

export default function TabParceiros() {
  const { items, isLoading, createItem, updateItem, deleteItem } = useParceiros();
  
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [deletingItem, setDeletingItem] = useState(null);
  const [saving, setSaving] = useState(false);

  const [nome, setNome] = useState('');
  const [tipo, setTipo] = useState('');

  const resetForm = () => { setNome(''); setTipo(''); setEditingItem(null); };
  const openCreate = () => { resetForm(); setModalOpen(true); };

  const openEdit = (item) => {
    setEditingItem(item);
    setNome(item.nome);
    setTipo(item.tipo);
    setModalOpen(true);
  };

  const openDelete = (item) => { setDeletingItem(item); setConfirmOpen(true); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingItem) {
        await updateItem(editingItem.id, { nome, tipo });
      } else {
        await createItem({ nome, tipo });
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
    { key: 'nome', label: 'Nome' },
    {
      key: 'tipo',
      label: 'Tipo',
      render: (value) => (
        <span className={`badge badge-${value}`}>
          {value === 'fornecedor' ? 'Fornecedor' : 'Cliente'}
        </span>
      ),
    },
  ];

  return (
    <div className="config-tab-content animate-fade-in">
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 'var(--space-5)' }}>
        <button className="btn btn-primary" onClick={openCreate}>+ Novo Parceiro</button>
      </div>

      <DataTable
        title="Parceiros"
        columns={columns}
        data={items}
        onEdit={openEdit}
        onDelete={openDelete}
        isLoading={isLoading}
        searchKeys={['nome', 'tipo']}
        searchPlaceholder="Buscar por nome ou tipo..."
      />

      <Modal
        isOpen={modalOpen}
        onClose={() => { setModalOpen(false); resetForm(); }}
        title={editingItem ? 'Editar Parceiro' : 'Novo Parceiro'}
      >
        <form onSubmit={handleSubmit}>
          <FormField label="Nome" id="parc-nome" placeholder="Ex: Transportes ABC" value={nome} onChange={(e) => setNome(e.target.value)} required />
          <FormField
            label="Tipo" id="parc-tipo" type="select" placeholder="Selecione o tipo"
            value={tipo} onChange={(e) => setTipo(e.target.value)} required
            options={[
              { value: 'fornecedor', label: 'Fornecedor' },
              { value: 'cliente', label: 'Cliente' },
            ]}
          />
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
        title="Excluir Parceiro"
        message={`Deseja excluir o parceiro "${deletingItem?.nome}"?`}
        isLoading={saving}
      />
    </div>
  );
}
