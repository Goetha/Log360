import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../components/shared/Toast';

export function useCaixa() {
  const { empresaId } = useAuth();
  const { addToast } = useToast();
  const toastRef = useRef(addToast);
  toastRef.current = addToast;
  
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchItems = useCallback(async () => {
    console.log('[useCaixa] fetchItems called, empresaId:', empresaId);
    if (!empresaId) return;

    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from('lancamentos_caixa')
        .select(`
          *,
          parceiro:parceiros(id, nome),
          plano_conta:plano_contas(id, codigo, nome)
        `)
        .order('data', { ascending: false })
        .order('created_at', { ascending: false });

      if (error) throw error;
      setItems(data || []);
    } catch (err) {
      console.error(err);
      toastRef.current?.('Erro ao buscar caixa', err.message, 'error');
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
      const { data, error } = await supabase
        .from('lancamentos_caixa')
        .insert([{ ...item, empresa_id: empresaId }])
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
      const { data, error } = await supabase
        .from('lancamentos_caixa')
        .update(item)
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
        .from('lancamentos_caixa')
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
