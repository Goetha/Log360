import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../components/shared/Toast';

export function useContaCorrente() {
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
      let fetchMore = true;
      let from = 0;
      const limit = 1000;

      while (fetchMore) {
        const { data, error } = await supabase
          .from('lancamentos_conta_corrente')
          .select(`
            *,
            parceiro:parceiros(id, nome),
            plano_conta:plano_contas(id, codigo, nome)
          `)
          .order('data', { ascending: false })
          .order('created_at', { ascending: false })
          .order('id', { ascending: false })
          .range(from, from + limit - 1);

        if (error) throw error;
        
        allData = [...allData, ...(data || [])];
        
        if (data && data.length === limit) {
          from += limit;
        } else {
          fetchMore = false;
        }
      }

      setItems(allData);
    } catch (err) {
      console.error(err);
      toastRef.current?.('Erro ao buscar conta corrente', err.message, 'error');
    } finally {
      setIsLoading(false);
    }
  }, [empresaId]);

  useEffect(() => {
    if (!empresaId) return;
    fetchItems();
  }, [empresaId, fetchItems]);

  // Busca o saldo do registro mais recente para calcular o próximo
  const getUltimoSaldo = useCallback(async () => {
    const { data } = await supabase
      .from('lancamentos_conta_corrente')
      .select('saldo')
      .eq('empresa_id', empresaId)
      .order('data', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(1)
      .single();
    return data?.saldo || 0;
  }, [empresaId]);

  const createItem = async (item) => {
    try {
      const saldoAnterior = await getUltimoSaldo();
      const novoSaldo = saldoAnterior + (Number(item.receitas) || 0) - (Number(item.despesas) || 0);

      const { data, error } = await supabase
        .from('lancamentos_conta_corrente')
        .insert([{ ...item, empresa_id: empresaId, saldo: novoSaldo }])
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
        .from('lancamentos_conta_corrente')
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
        .from('lancamentos_conta_corrente')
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
