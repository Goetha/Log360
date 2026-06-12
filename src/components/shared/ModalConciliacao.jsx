import React, { useState } from 'react';
import Modal from './Modal';
import FormField from './FormField';
import { supabase } from '../../lib/supabaseClient';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from './Toast';

export default function ModalConciliacao({ 
  isOpen, 
  onClose, 
  selectedItems, 
  sourceTable, 
  tipoLancamento, // 'receita' ou 'despesa'
  historicoPadrao,
  onSuccess 
}) {
  const { empresaId } = useAuth();
  const { addToast } = useToast();
  
  const [destino, setDestino] = useState('conta_corrente');
  const [dataConciliacao, setDataConciliacao] = useState(new Date().toISOString().split('T')[0]);
  const [documento, setDocumento] = useState('');
  const [observacao, setObservacao] = useState('');
  const [saving, setSaving] = useState(false);

  // Calcula o total a ser conciliado
  const total = selectedItems.reduce((acc, item) => {
    // Para fretes é valor_recebido ou valor_receber_sicms, para o resto é valor, valor_pago, valor_a_pagar
    const val = item.valor || item.valor_pago || item.valor_a_pagar || item.valor_recebido || item.valor_receber_sicms || 0;
    return acc + Number(val);
  }, 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      // 1. Inserir na tabela de destino (caixa ou conta_corrente)
      const tabelaDestino = destino === 'caixa' ? 'lancamentos_caixa' : 'lancamentos_conta_corrente';

      // Busca o saldo mais recente da tabela destino para manter o saldo acumulado correto
      const { data: ultimoReg } = await supabase
        .from(tabelaDestino)
        .select('saldo')
        .eq('empresa_id', empresaId)
        .order('data', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      const saldoAnterior = ultimoReg?.saldo || 0;
      const receitas = tipoLancamento === 'receita' ? total : 0;
      const despesas = tipoLancamento === 'despesa' ? total : 0;
      const novoSaldo = saldoAnterior + receitas - despesas;

      const novoLancamento = {
        empresa_id: empresaId,
        data: dataConciliacao,
        documento,
        historico: `${historicoPadrao} - Ref a ${selectedItems.length} item(ns). ${observacao}`,
        receitas,
        despesas,
        saldo: novoSaldo,
      };

      const { error: insertError } = await supabase
        .from(tabelaDestino)
        .insert([novoLancamento]);

      if (insertError) throw insertError;

      const itemIds = selectedItems.map(i => i.id);
      
      const { error: updateError } = await supabase
        .from(sourceTable)
        .update({ conciliado: true })
        .in('id', itemIds);

      if (updateError) throw updateError;

      addToast('Sucesso', 'Conciliação realizada com sucesso!', 'success');
      onSuccess();
      onClose();
    } catch (err) {
      console.error(err);
      addToast('Erro na Conciliação', err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Conciliar Lançamentos">
      <form onSubmit={handleSubmit}>
        <div className="alert-info" style={{ marginBottom: '16px', padding: '12px', background: 'var(--card)', borderRadius: '8px' }}>
          <strong>Resumo da Conciliação:</strong>
          <ul style={{ margin: '8px 0 0 20px', color: 'var(--muted-foreground)' }}>
            <li>Itens selecionados: <strong>{selectedItems.length}</strong></li>
            <li>Tipo: <strong>{tipoLancamento === 'receita' ? 'Receita' : 'Despesa'}</strong></li>
            <li>Valor Total: <strong style={{ color: tipoLancamento === 'receita' ? 'var(--success)' : 'var(--destructive)' }}>R$ {total.toFixed(2)}</strong></li>
          </ul>
        </div>

        <div className="veiculo-form-grid" style={{ gridTemplateColumns: '1fr' }}>
          <FormField 
            label="Destino da Conciliação" 
            id="conc-destino" 
            type="select" 
            value={destino} 
            onChange={e => setDestino(e.target.value)} 
            options={[
              { value: 'conta_corrente', label: 'Conta Corrente' },
              { value: 'caixa', label: 'Caixa Interno' },
            ]}
            required
          />
          
          <FormField 
            label="Data da Conciliação" 
            id="conc-data" 
            type="date" 
            value={dataConciliacao} 
            onChange={e => setDataConciliacao(e.target.value)} 
            required 
          />

          <FormField 
            label="Nº Documento (Comprovante/Transferência)" 
            id="conc-doc" 
            value={documento} 
            onChange={e => setDocumento(e.target.value)} 
          />

          <FormField 
            label="Observação (Histórico adicional)" 
            id="conc-obs" 
            type="textarea" 
            value={observacao} 
            onChange={e => setObservacao(e.target.value)} 
          />
        </div>

        <div className="modal-footer" style={{ marginTop: '24px' }}>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn btn-primary" disabled={saving || selectedItems.length === 0}>
            {saving ? <span className="spinner"></span> : 'Confirmar Conciliação'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
