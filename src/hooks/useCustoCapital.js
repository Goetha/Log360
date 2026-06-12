import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../components/shared/Toast';

export function useCustoCapital() {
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
        .from('lancamentos_custo_capital')
        .select('*')
        .order('data_aporte', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      const hojeStr = new Date().toISOString().split('T')[0];
      const dataRef = new Date(hojeStr + 'T12:00:00');
      
      const computedData = (data || []).map(item => {
        const dataAporte = new Date(item.data_aporte + 'T12:00:00');
        const diffMs = dataRef.getTime() - dataAporte.getTime();
        const diffDias = Math.round(diffMs / (1000 * 60 * 60 * 24));
        const periodo = (diffDias + 1) / 30;
        const v = Number(item.valor_aporte) || 0;
        const custoCapital = (v * Math.pow(1.01, periodo) - v) * -1;
        
        return {
          ...item,
          periodo_meses: Number(periodo.toFixed(2)),
          custo_capital: custoCapital
        };
      });
      
      setItems(computedData);
    } catch (err) {
      console.error(err);
      toastRef.current?.('Erro ao buscar custo de capital', err.message, 'error');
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
      
      const { data, error } = await supabase
        .from('lancamentos_custo_capital')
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

      const { data, error } = await supabase
        .from('lancamentos_custo_capital')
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
        .from('lancamentos_custo_capital')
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
