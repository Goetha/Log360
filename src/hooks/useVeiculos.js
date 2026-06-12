import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../components/shared/Toast';

export function useVeiculos() {
  const { empresaId } = useAuth();
  const { addToast } = useToast();
  const toastRef = useRef(addToast);
  toastRef.current = addToast;
  
  const [items, setItems] = useState([]);
  const [carretas, setCarretas] = useState([]);
  const [operacoes, setOperacoes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchItems = useCallback(async () => {
    if (!empresaId) return;

    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from('veiculos')
        .select('*, operacao:operacoes(id, nome), carreta:carreta_id(id, placa)')
        .order('placa', { ascending: true });

      if (error) throw error;
      setItems(data || []);

      // Separar carretas disponíveis para vincular
      const carretasDisp = (data || []).filter((v) => v.tipo === 'carreta');
      setCarretas(carretasDisp);
    } catch (err) {
      console.error(err);
      toastRef.current?.('Erro ao buscar veículos', err.message, 'error');
    } finally {
      setIsLoading(false);
    }
  }, [empresaId]);

  const fetchOperacoes = useCallback(async () => {
    if (!empresaId) return;
    try {
      const { data, error } = await supabase
        .from('operacoes')
        .select('id, nome')
        .order('nome', { ascending: true });

      if (error) throw error;
      setOperacoes(data || []);
    } catch (err) {
      console.error(err);
    }
  }, [empresaId]);

  useEffect(() => {
    if (!empresaId) return;
    fetchItems();
    fetchOperacoes();
  }, [empresaId, fetchItems, fetchOperacoes]);

  const createItem = async (item) => {
    try {
      const payload = {
        placa: item.placa,
        tipo: item.tipo,
        descricao: item.descricao || null,
        operacao_id: item.operacao_id || null,
        carreta_id: item.tipo === 'cavalo' ? (item.carreta_id || null) : null,
        empresa_id: empresaId,
      };

      const { data, error } = await supabase
        .from('veiculos')
        .insert([payload])
        .select();

      if (error) throw error;
      toastRef.current?.('Sucesso', 'Veículo cadastrado com sucesso!', 'success');
      await fetchItems();
      return data[0];
    } catch (err) {
      console.error(err);
      toastRef.current?.('Erro ao cadastrar veículo', err.message, 'error');
      throw err;
    }
  };

  const updateItem = async (id, item) => {
    try {
      const payload = {
        placa: item.placa,
        tipo: item.tipo,
        descricao: item.descricao || null,
        operacao_id: item.operacao_id || null,
        carreta_id: item.tipo === 'cavalo' ? (item.carreta_id || null) : null,
      };

      const { data, error } = await supabase
        .from('veiculos')
        .update(payload)
        .eq('id', id)
        .select();

      if (error) throw error;
      toastRef.current?.('Sucesso', 'Veículo atualizado com sucesso!', 'success');
      await fetchItems();
      return data[0];
    } catch (err) {
      console.error(err);
      toastRef.current?.('Erro ao atualizar veículo', err.message, 'error');
      throw err;
    }
  };

  const deleteItem = async (id) => {
    try {
      const { error } = await supabase
        .from('veiculos')
        .delete()
        .eq('id', id);

      if (error) throw error;
      toastRef.current?.('Sucesso', 'Veículo excluído com sucesso!', 'success');
      await fetchItems();
    } catch (err) {
      console.error(err);
      toastRef.current?.('Erro ao excluir veículo', err.message, 'error');
      throw err;
    }
  };

  return {
    items,
    carretas,
    operacoes,
    isLoading,
    fetchItems,
    createItem,
    updateItem,
    deleteItem,
  };
}

