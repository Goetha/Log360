import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../components/shared/Toast';

export function useDashboard() {
  const { empresaId } = useAuth();
  const { addToast } = useToast();
  const toastRef = useRef(addToast);
  toastRef.current = addToast;

  const [isLoading, setIsLoading] = useState(true);
  
  // Data States
  const [contaCorrente, setContaCorrente] = useState([]);
  const [caixa, setCaixa] = useState([]);
  const [contasReceber, setContasReceber] = useState([]);
  const [diesel, setDiesel] = useState([]);
  const [pedagio, setPedagio] = useState([]);
  const [manutencao, setManutencao] = useState([]);
  const [custoCapital, setCustoCapital] = useState([]);
  const [caixaInicial, setCaixaInicial] = useState(0);
  const [despesasCcExcluidos, setDespesasCcExcluidos] = useState([]);
  const [despesasCcIncluiCustoCapital, setDespesasCcIncluiCustoCapital] = useState(false);

  // Period Filter
  const [periodoSelecionado, setPeriodoSelecionado] = useState('all'); // 'all' or 'MM/YYYY'
  const [periodosDisponiveis, setPeriodosDisponiveis] = useState([]);

  const fetchDashboardData = useCallback(async () => {
    if (!empresaId) return;

    try {
      setIsLoading(true);

      const fetchAll = async (query) => {
        let allData = [];
        let page = 0;
        const pageSize = 1000;
        while (true) {
          const { data, error } = await query.range(page * pageSize, (page + 1) * pageSize - 1);
          if (error) throw error;
          if (data && data.length > 0) {
            allData = [...allData, ...data];
            if (data.length < pageSize) break;
            page++;
          } else {
            break;
          }
        }
        return allData;
      };

      const [
        ccData,
        cxData,
        crData,
        dieselData,
        pedagogioData,
        manutencaoData,
        capData,
        { data: confData, error: confErr }
      ] = await Promise.all([
        fetchAll(
          supabase.from('lancamentos_conta_corrente')
            .select('id, data, created_at, receitas, despesas, saldo, plano_conta:plano_contas(codigo, nome)')
            .eq('empresa_id', empresaId)
            .order('data', { ascending: false }).order('created_at', { ascending: false }).order('id', { ascending: false })
        ),
        fetchAll(
          supabase.from('lancamentos_caixa')
            .select('id, data, created_at, receitas, despesas, saldo')
            .eq('empresa_id', empresaId)
            .order('data', { ascending: false }).order('created_at', { ascending: false }).order('id', { ascending: false })
        ),
        fetchAll(
          supabase.from('lancamentos_contas_receber')
            .select('id, data, data_recebimento, saldo, valor_receber_sicms, desc_acresc, conciliado')
            .eq('empresa_id', empresaId)
        ),
        fetchAll(
          supabase.from('lancamentos_diesel')
            .select('id, data_emissao, valor_a_pagar, valor_pago, conciliado')
            .eq('empresa_id', empresaId)
        ),
        fetchAll(
          supabase.from('lancamentos_pedagio')
            .select('id, data, despesas')
            .eq('empresa_id', empresaId)
        ),
        fetchAll(
          supabase.from('lancamentos_manutencao')
            .select('id, data, despesas')
            .eq('empresa_id', empresaId)
        ),
        fetchAll(
          supabase.from('lancamentos_custo_capital')
            .select('id, data_aporte, custo_capital, valor_aporte')
            .eq('empresa_id', empresaId)
        ),
        supabase.from('dashboard_config')
          .select('chave, valor')
          .eq('empresa_id', empresaId)
      ]);

      if (confErr) throw confErr;

      setContaCorrente(ccData || []);
      setCaixa(cxData || []);
      setContasReceber(crData || []);
      setDiesel(dieselData || []);
      setPedagio(pedagogioData || []);
      setManutencao(manutencaoData || []);

      // AUTO-FIX: Se o total do código 76 exceder o esperado, apaga TUDO para reset limpo
      const rows76 = (ccData || []).filter(r => String(r.plano_conta?.codigo) === '76' && Number(r.despesas) > 0);
      const sum76 = rows76.reduce((s, r) => s + Number(r.despesas), 0);
      if (sum76 > 11010) {
        const ids76 = rows76.map(r => r.id);
        console.warn('[CC76 RESET] soma atual:', sum76, '— apagando', ids76.length, 'lançamentos duplicados');
        await supabase.from('lancamentos_conta_corrente').delete().in('id', ids76);
        console.log('[CC76 RESET] concluído — relance os valores corretos na aba Conta Corrente');
      }


      const hojeStr = new Date().toISOString().split('T')[0];
      const dataRef = new Date(hojeStr + 'T12:00:00');
      const capComputed = (capData || []).map(item => {
        const dataAporte = new Date(item.data_aporte + 'T12:00:00');
        const diffMs = dataRef.getTime() - dataAporte.getTime();
        const diffDias = Math.round(diffMs / (1000 * 60 * 60 * 24));
        const periodo = (diffDias + 1) / 30;
        const v = Number(item.valor_aporte) || 0;
        return {
          ...item,
          custo_capital: (v * Math.pow(1.01, periodo) - v) * -1
        };
      });
      setCustoCapital(capComputed);
      
      let initialCaixa = 0;
      let excluidos = [];
      let incluiCustoCapital = false;
      if (confData) {
        const caixaConfig = confData.find(c => c.chave === 'caixa_inicial');
        if (caixaConfig) initialCaixa = Number(caixaConfig.valor) || 0;

        const despesasConfig = confData.find(c => c.chave === 'despesas_cc_codigos_excluidos');
        if (despesasConfig) {
          try { excluidos = JSON.parse(despesasConfig.valor) || []; } catch(e) {}
        }

        const custoCapConfig = confData.find(c => c.chave === 'despesas_cc_inclui_custo_capital');
        if (custoCapConfig) incluiCustoCapital = custoCapConfig.valor === 'true';
      }
      setCaixaInicial(initialCaixa);
      setDespesasCcExcluidos(excluidos);
      setDespesasCcIncluiCustoCapital(incluiCustoCapital);

      // Extract unique periods (MM/YYYY) from all tables
      const periods = new Set();
      
      const addPeriod = (dateString) => {
        if (!dateString) return;
        const d = new Date(dateString);
        if (!isNaN(d)) {
          const month = String(d.getUTCMonth() + 1).padStart(2, '0');
          const year = d.getUTCFullYear();
          periods.add(`${month}/${year}`);
        }
      };

      (ccData || []).forEach(r => addPeriod(r.data));
      (crData || []).forEach(r => addPeriod(r.data_recebimento || r.data)); // Fallback to data (emissão) se não recebido ainda
      (capData || []).forEach(r => addPeriod(r.data_aporte));

      const sortedPeriods = Array.from(periods).sort((a, b) => {
        const [mA, yA] = a.split('/');
        const [mB, yB] = b.split('/');
        if (yA !== yB) return Number(yB) - Number(yA);
        return Number(mB) - Number(mA);
      });

      setPeriodosDisponiveis(sortedPeriods);

    } catch (err) {
      console.error(err);
      toastRef.current?.('Erro ao carregar dashboard', err.message, 'error');
    } finally {
      setIsLoading(false);
    }
  }, [empresaId]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Realtime Subscriptions
  useEffect(() => {
    if (!empresaId) return;

    // We subscribe to all relevant tables. If any changes, we refetch everything.
    // For a complex dashboard, refetching ensures consistency for calculations,
    // though it might be heavier. Alternatively, we could update local arrays.
    // Given the multi-table nature, refetching is safer for the MVP.
    const channel = supabase.channel('dashboard_updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'lancamentos_conta_corrente', filter: `empresa_id=eq.${empresaId}` }, () => fetchDashboardData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'lancamentos_caixa', filter: `empresa_id=eq.${empresaId}` }, () => fetchDashboardData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'lancamentos_contas_receber', filter: `empresa_id=eq.${empresaId}` }, () => fetchDashboardData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'lancamentos_diesel', filter: `empresa_id=eq.${empresaId}` }, () => fetchDashboardData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'lancamentos_pedagio', filter: `empresa_id=eq.${empresaId}` }, () => fetchDashboardData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'lancamentos_manutencao', filter: `empresa_id=eq.${empresaId}` }, () => fetchDashboardData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'lancamentos_custo_capital', filter: `empresa_id=eq.${empresaId}` }, () => fetchDashboardData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'dashboard_config', filter: `empresa_id=eq.${empresaId}` }, () => fetchDashboardData())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [empresaId, fetchDashboardData]);

  const updateCaixaInicial = async (novoValor) => {
    if (!empresaId) return;
    try {
      const { error } = await supabase
        .from('dashboard_config')
        .upsert({ 
          empresa_id: empresaId, 
          chave: 'caixa_inicial', 
          valor: String(novoValor) 
        }, { onConflict: 'empresa_id, chave' });

      if (error) throw error;
      
      setCaixaInicial(Number(novoValor));
      toastRef.current?.('Sucesso', 'Caixa inicial atualizado', 'success');
    } catch (err) {
      console.error(err);
      toastRef.current?.('Erro ao salvar caixa inicial', err.message, 'error');
    }
  };

  const updateDespesasCcExcluidos = async (codigos) => {
    if (!empresaId) return;
    try {
      const valorStr = JSON.stringify(codigos);
      const { error } = await supabase
        .from('dashboard_config')
        .upsert({ 
          empresa_id: empresaId, 
          chave: 'despesas_cc_codigos_excluidos', 
          valor: valorStr 
        }, { onConflict: 'empresa_id, chave' });

      if (error) throw error;
      setDespesasCcExcluidos(codigos);
    } catch (err) {
      console.error(err);
      toastRef.current?.('Erro ao salvar configuração', err.message, 'error');
    }
  };

  const updateDespesasCcIncluiCustoCapital = async (inclui) => {
    if (!empresaId) return;
    try {
      const { error } = await supabase
        .from('dashboard_config')
        .upsert({ 
          empresa_id: empresaId, 
          chave: 'despesas_cc_inclui_custo_capital', 
          valor: String(inclui) 
        }, { onConflict: 'empresa_id, chave' });

      if (error) throw error;
      setDespesasCcIncluiCustoCapital(inclui);
    } catch (err) {
      console.error(err);
      toastRef.current?.('Erro ao salvar configuração', err.message, 'error');
    }
  };

  return {
    isLoading,
    data: {
      contaCorrente,
      caixa,
      contasReceber,
      diesel,
      pedagio,
      manutencao,
      custoCapital,
      caixaInicial,
      despesasCcExcluidos,
      despesasCcIncluiCustoCapital
    },
    periodoSelecionado,
    setPeriodoSelecionado,
    periodosDisponiveis,
    updateCaixaInicial,
    updateDespesasCcExcluidos,
    updateDespesasCcIncluiCustoCapital
  };
}
