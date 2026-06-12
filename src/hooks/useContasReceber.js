import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../components/shared/Toast';

export function useContasReceber() {
  const { empresaId } = useAuth();
  const { addToast } = useToast();
  const toastRef = useRef(addToast);
  toastRef.current = addToast;
  
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchItems = useCallback(async () => {
    if (!empresaId) return;

    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from('lancamentos_contas_receber')
        .select(`
          *,
          pagador:parceiros!pagador_id(id, nome),
          cliente:parceiros!cliente_id(id, nome),
          plano_conta:plano_contas(id, codigo, nome)
        `)
        .order('data', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) throw error;
      setItems(data || []);
    } catch (err) {
      console.error(err);
      toastRef.current?.('Erro ao buscar contas a receber', err.message, 'error');
    } finally {
      setIsLoading(false);
    }
  }, [empresaId]);

  useEffect(() => {
    if (!empresaId) return;
    fetchItems();
  }, [empresaId, fetchItems]);

  const createItem = async (item) => {
    try {
      const itemToSave = { ...item, empresa_id: empresaId };
      if (itemToSave.valor_receber_sicms !== undefined && itemToSave.valor_recebido !== undefined) {
        itemToSave.saldo = Number(itemToSave.valor_receber_sicms) - Number(itemToSave.valor_recebido);
      }
      
      const { data, error } = await supabase
        .from('lancamentos_contas_receber')
        .insert([itemToSave])
        .select();

      if (error) throw error;
      toastRef.current?.('Sucesso', 'Lançamento salvo com sucesso!', 'success');
      await fetchItems();
      return data[0];
    } catch (err) {
      console.error(err);
      toastRef.current?.('Erro ao cadastrar lançamento', err.message, 'error');
      throw err;
    }
  };

  const updateItem = async (id, item) => {
    try {
      const itemToSave = { ...item };
      if (itemToSave.valor_receber_sicms !== undefined || itemToSave.valor_recebido !== undefined) {
        const currentItem = items.find(i => i.id === id) || {};
        const vAReceber = itemToSave.valor_receber_sicms !== undefined ? itemToSave.valor_receber_sicms : currentItem.valor_receber_sicms;
        const vRecebido = itemToSave.valor_recebido !== undefined ? itemToSave.valor_recebido : currentItem.valor_recebido;
        itemToSave.saldo = Number(vAReceber || 0) - Number(vRecebido || 0);
      }

      const { data, error } = await supabase
        .from('lancamentos_contas_receber')
        .update(itemToSave)
        .eq('id', id)
        .select();

      if (error) throw error;
      toastRef.current?.('Sucesso', 'Lançamento atualizado com sucesso!', 'success');
      await fetchItems();
      return data[0];
    } catch (err) {
      console.error(err);
      toastRef.current?.('Erro ao atualizar lançamento', err.message, 'error');
      throw err;
    }
  };

  const deleteItem = async (id) => {
    try {
      const { error } = await supabase
        .from('lancamentos_contas_receber')
        .delete()
        .eq('id', id);

      if (error) throw error;
      toastRef.current?.('Sucesso', 'Lançamento excluído com sucesso!', 'success');
      await fetchItems();
    } catch (err) {
      console.error(err);
      toastRef.current?.('Erro ao excluir lançamento', err.message, 'error');
      throw err;
    }
  };

  return {
    items,
    isLoading,
    fetchItems,
    createItem,
    updateItem,
    deleteItem,
  };
}
