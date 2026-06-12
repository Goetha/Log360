import React, { useState } from 'react';
import '../../styles/configuracoes.css';

const TABS = [
  { id: 'plano-contas', label: 'Plano de Contas', icon: '📋' },
  { id: 'contas-bancarias', label: 'Contas Bancárias', icon: '🏦' },
  { id: 'parceiros', label: 'Parceiros', icon: '🤝' },
  { id: 'operacoes', label: 'Operações', icon: '🚛' },
  { id: 'veiculos', label: 'Veículos', icon: '🚗' },
];

export default function ConfigTabs({ activeTab, onTabChange }) {
  return (
    <nav className="config-tabs-nav" role="tablist">
      {TABS.map((tab) => (
        <button
          key={tab.id}
          className={`config-tab-btn ${activeTab === tab.id ? 'active' : ''}`}
          onClick={() => onTabChange(tab.id)}
          role="tab"
          aria-selected={activeTab === tab.id}
          id={`tab-${tab.id}`}
        >
          <span style={{ marginRight: '6px' }}>{tab.icon}</span>
          {tab.label}
        </button>
      ))}
    </nav>
  );
}
