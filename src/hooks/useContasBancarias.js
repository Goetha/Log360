import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../components/shared/Toast';

export function useContasBancarias() {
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
        .from('contas_bancarias')
        .select('*')
        .order('banco', { ascending: true });

      if (error) throw error;
      setItems(data || []);
    } catch (err) {
      console.error(err);
      toastRef.current?.('Erro ao buscar contas bancárias', err.message, 'error');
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
        .from('contas_bancarias')
        .insert([{ ...item, empresa_id: empresaId }])
        .select();

      if (error) throw error;
      toastRef.current?.('Sucesso', 'Conta bancária cadastrada com sucesso!', 'success');
      await fetchItems();
      return data[0];
    } catch (err) {
      console.error(err);
      toastRef.current?.('Erro ao cadastrar conta bancária', err.message, 'error');
      throw err;
    }
  };

  const updateItem = async (id, item) => {
    try {
      const { data, error } = await supabase
        .from('contas_bancarias')
        .update(item)
        .eq('id', id)
        .select();

      if (error) throw error;
      toastRef.current?.('Sucesso', 'Conta bancária atualizada com sucesso!', 'success');
      await fetchItems();
      return data[0];
    } catch (err) {
      console.error(err);
      toastRef.current?.('Erro ao atualizar conta bancária', err.message, 'error');
      throw err;
    }
  };

  const deleteItem = async (id) => {
    try {
      const { error } = await supabase
        .from('contas_bancarias')
        .delete()
        .eq('id', id);

      if (error) throw error;
      toastRef.current?.('Sucesso', 'Conta bancária excluída com sucesso!', 'success');
      await fetchItems();
    } catch (err) {
      console.error(err);
      toastRef.current?.('Erro ao excluir conta bancária', err.message, 'error');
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

