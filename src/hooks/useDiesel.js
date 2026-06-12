import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../components/shared/Toast';

export function useDiesel() {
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
      let allData = [];
      let from = 0;
      let to = 999;
      let hasMore = true;

      while (hasMore) {
        const { data, error } = await supabase
          .from('lancamentos_diesel')
          .select(`
            *,
            fornecedor:parceiros(id, nome),
            plano_conta:plano_contas(id, codigo, nome)
          `)
          .order('data_emissao', { ascending: false })
          .order('created_at', { ascending: false })
          .range(from, to);

        if (error) throw error;

        allData = [...allData, ...data];
        
        if (data.length < 1000) {
          hasMore = false;
        } else {
          from += 1000;
          to += 1000;
        }
      }

      setItems(allData);
    } catch (err) {
      console.error(err);
      toastRef.current?.('Erro ao buscar diesel a pagar', err.message, 'error');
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
      // Calculate derived fields if not provided
      const itemToSave = { ...item, empresa_id: empresaId };
      if (itemToSave.valor_a_pagar !== undefined && itemToSave.valor_pago !== undefined) {
        itemToSave.saldo = Number(itemToSave.valor_a_pagar) - Number(itemToSave.valor_pago);
      }
      
      const { data, error } = await supabase
        .from('lancamentos_diesel')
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
      // Recalculate saldo if values are provided
      if (itemToSave.valor_a_pagar !== undefined || itemToSave.valor_pago !== undefined) {
        const currentItem = items.find(i => i.id === id) || {};
        const vAPagar = itemToSave.valor_a_pagar !== undefined ? itemToSave.valor_a_pagar : currentItem.valor_a_pagar;
        const vPago = itemToSave.valor_pago !== undefined ? itemToSave.valor_pago : currentItem.valor_pago;
        itemToSave.saldo = Number(vAPagar || 0) - Number(vPago || 0);
      }

      const { data, error } = await supabase
        .from('lancamentos_diesel')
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
        .from('lancamentos_diesel')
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
