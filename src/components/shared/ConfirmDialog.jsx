import React from 'react';
import Modal from './Modal';

export default function ConfirmDialog({ isOpen, onClose, onConfirm, title, message, isLoading }) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title}>
      <div className="confirm-dialog-content">
        <div className="confirm-dialog-icon">⚠️</div>
        <div className="confirm-dialog-text">
          {message || 'Esta ação não poderá ser desfeita. Tem certeza que deseja prosseguir?'}
        </div>
      </div>
      <div className="modal-footer">
        <button 
          className="btn btn-secondary" 
          onClick={onClose} 
          disabled={isLoading}
        >
          Cancelar
        </button>
        <button 
          className="btn btn-danger" 
          onClick={onConfirm} 
          disabled={isLoading}
        >
          {isLoading ? <span className="spinner"></span> : 'Confirmar Exclusão'}
        </button>
      </div>
    </Modal>
  );
}
