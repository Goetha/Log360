import React, { useState } from 'react';
import ConfigTabs from '../components/configuracoes/ConfigTabs';
import TabPlanoContas from '../components/configuracoes/TabPlanoContas';
import TabContasBancarias from '../components/configuracoes/TabContasBancarias';
import TabParceiros from '../components/configuracoes/TabParceiros';
import TabOperacoes from '../components/configuracoes/TabOperacoes';
import TabVeiculos from '../components/configuracoes/TabVeiculos';

export default function Configuracoes() {
  const [activeTab, setActiveTab] = useState('plano-contas');

  const renderTab = () => {
    switch (activeTab) {
      case 'plano-contas': return <TabPlanoContas />;
      case 'contas-bancarias': return <TabContasBancarias />;
      case 'parceiros': return <TabParceiros />;
      case 'operacoes': return <TabOperacoes />;
      case 'veiculos': return <TabVeiculos />;
      default: return null;
    }
  };

  return (
    <div className="config-container">
      <div className="page-header">
        <h1 className="page-title">⚙️ Configurações</h1>
        <p className="page-subtitle">Gerencie os cadastros base do sistema</p>
      </div>

      <ConfigTabs activeTab={activeTab} onTabChange={setActiveTab} />

      <div role="tabpanel" aria-labelledby={`tab-${activeTab}`}>
        {renderTab()}
      </div>
    </div>
  );
}
