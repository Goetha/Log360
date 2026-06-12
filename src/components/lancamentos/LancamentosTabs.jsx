import React from 'react';
import { Landmark, Wallet, Fuel, FileText, Users, Wrench, Tag, TrendingUp } from 'lucide-react';
import '../../styles/configuracoes.css';

const TABS = [
  { id: 'conta-corrente', label: 'Conta Corrente', icon: <Landmark size={15}/> },
  { id: 'caixa', label: 'Caixa', icon: <Wallet size={15}/> },
  { id: 'diesel', label: 'Diesel a Pagar', icon: <Fuel size={15}/> },
  { id: 'contas-receber', label: 'Contas a Receber', icon: <FileText size={15}/> },
  { id: 'salario', label: 'Salário', icon: <Users size={15}/> },
  { id: 'manutencao', label: 'Manutenção', icon: <Wrench size={15}/> },
  { id: 'pedagio', label: 'Pedágio', icon: <Tag size={15}/> },
  { id: 'custo-capital', label: 'Custo Capital', icon: <TrendingUp size={15}/> },
];

export default function LancamentosTabs({ activeTab, onTabChange }) {
  return (
    <nav className="config-tabs-nav" role="tablist" style={{ overflowX: 'auto', whiteSpace: 'nowrap', borderBottom: '1px solid #e4e4e7', display: 'flex', gap: 16 }}>
      {TABS.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            role="tab"
            aria-selected={isActive}
            id={`tab-${tab.id}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '12px 4px',
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              fontSize: 14,
              fontWeight: isActive ? 600 : 400,
              color: isActive ? '#0a0a0a' : '#71717a',
              borderBottom: isActive ? '2px solid #0a0a0a' : '2px solid transparent',
              marginBottom: -1,
              transition: 'all 0.15s ease'
            }}
          >
            {React.cloneElement(tab.icon, { color: isActive ? '#0a0a0a' : '#71717a' })}
            {tab.label}
          </button>
        );
      })}
    </nav>
  );
}
