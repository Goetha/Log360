import React, { useState } from 'react';
import Modal from '../shared/Modal';
import ConfirmDialog from '../shared/ConfirmDialog';
import DataTable from '../shared/DataTable';
import FormField from '../shared/FormField';
import { usePlanoContas } from '../../hooks/usePlanoContas';

export default function TabPlanoContas() {
  const { items, isLoading, createItem, updateItem, deleteItem } = usePlanoContas();
  
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [deletingItem, setDeletingItem] = useState(null);
  const [saving, setSaving] = useState(false);

  // Form state
  const [codigo, setCodigo] = useState('');
  const [nome, setNome] = useState('');
  const [tipo, setTipo] = useState('');

  const resetForm = () => {
    setCodigo('');
    setNome('');
    setTipo('');
    setEditingItem(null);
  };

  const openCreate = () => {
    resetForm();
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditingItem(item);
    setCodigo(item.codigo);
    setNome(item.nome);
    setTipo(item.tipo);
    setModalOpen(true);
  };

  const openDelete = (item) => {
    setDeletingItem(item);
    setConfirmOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingItem) {
        await updateItem(editingItem.id, { codigo, nome, tipo });
      } else {
        await createItem({ codigo, nome, tipo });
      }
      setModalOpen(false);
      resetForm();
    } catch (err) {
      // Toast já tratado no hook
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setSaving(true);
    try {
      await deleteItem(deletingItem.id);
      setConfirmOpen(false);
      setDeletingItem(null);
    } catch (err) {
      // Toast já tratado no hook
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    { key: 'codigo', label: 'Código' },
    { key: 'nome', label: 'Nome' },
    {
      key: 'tipo',
      label: 'Tipo',
      render: (value) => (
        <span className={`badge badge-${value}`}>
          {value === 'receita' ? 'Receita' : 'Despesa'}
        </span>
      ),
    },
  ];

  return (
    <div className="config-tab-content animate-fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-5)' }}>
        <div></div>
        <button className="btn btn-primary" onClick={openCreate}>
          + Novo Plano de Contas
        </button>
      </div>

      <DataTable
        title="Plano de Contas"
        columns={columns}
        data={items}
        onEdit={openEdit}
        onDelete={openDelete}
        isLoading={isLoading}
        searchKeys={['codigo', 'nome', 'tipo']}
        searchPlaceholder="Buscar por código, nome ou tipo..."
      />

      {/* Modal de criação/edição */}
      <Modal
        isOpen={modalOpen}
        onClose={() => { setModalOpen(false); resetForm(); }}
        title={editingItem ? 'Editar Plano de Contas' : 'Novo Plano de Contas'}
      >
        <form onSubmit={handleSubmit}>
          <FormField
            label="Código"
            id="plano-codigo"
            placeholder="Ex: 1.1.01"
            value={codigo}
            onChange={(e) => setCodigo(e.target.value)}
            required
          />
          <FormField
            label="Nome"
            id="plano-nome"
            placeholder="Ex: Frete Rodoviário"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            required
          />
          <FormField
            label="Tipo"
            id="plano-tipo"
            type="select"
            placeholder="Selecione o tipo"
            value={tipo}
            onChange={(e) => setTipo(e.target.value)}
            required
            options={[
              { value: 'receita', label: 'Receita' },
              { value: 'despesa', label: 'Despesa' },
            ]}
          />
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

      {/* Confirm delete */}
      <ConfirmDialog
        isOpen={confirmOpen}
        onClose={() => { setConfirmOpen(false); setDeletingItem(null); }}
        onConfirm={handleDelete}
        title="Excluir Plano de Contas"
        message={`Deseja excluir o plano "${deletingItem?.nome}" (${deletingItem?.codigo})?`}
        isLoading={saving}
      />
    </div>
  );
}
