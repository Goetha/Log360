import React, { useState } from 'react';
import LancamentosTabs from '../components/lancamentos/LancamentosTabs';
import TabContaCorrente from '../components/lancamentos/TabContaCorrente';
import TabCaixa from '../components/lancamentos/TabCaixa';
import TabDiesel from '../components/lancamentos/TabDiesel';
import TabContasReceber from '../components/lancamentos/TabContasReceber';
import TabSalario from '../components/lancamentos/TabSalario';
import TabManutencao from '../components/lancamentos/TabManutencao';
import TabPedagio from '../components/lancamentos/TabPedagio';
import TabCustoCapital from '../components/lancamentos/TabCustoCapital';

export default function Lancamentos() {
  const [activeTab, setActiveTab] = useState('conta-corrente');

  const renderTab = () => {
    switch (activeTab) {
      case 'conta-corrente': return <TabContaCorrente />;
      case 'caixa': return <TabCaixa />;
      case 'diesel': return <TabDiesel />;
      case 'contas-receber': return <TabContasReceber />;
      case 'salario': return <TabSalario />;
      case 'manutencao': return <TabManutencao />;
      case 'pedagio': return <TabPedagio />;
      case 'custo-capital': return <TabCustoCapital />;
      default: return null;
    }
  };

  return (
    <div className="config-container">
      <div className="page-header">
        <h1 className="page-title" style={{ fontSize: 24, fontWeight: 700, color: '#0a0a0a' }}>Lançamentos</h1>
        <p className="page-subtitle">Registre e concilie as receitas e despesas da transportadora</p>
      </div>

      <LancamentosTabs activeTab={activeTab} onTabChange={setActiveTab} />

      <div role="tabpanel" aria-labelledby={`tab-${activeTab}`} style={{ minWidth: 0, width: '100%', boxSizing: 'border-box' }}>
        {renderTab()}
      </div>
    </div>
  );
}
