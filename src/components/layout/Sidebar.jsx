import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import '../../styles/layout.css';

export default function Sidebar() {
  const { profile, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = async () => {
    try {
      await signOut();
    } catch (err) {
      console.error('Erro ao sair:', err.message);
    }
  };

  const getInitials = (name) => {
    if (!name) return 'U';
    return name
      .split(' ')
      .map((n) => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  };

  return (
    <aside className={`sidebar ${collapsed ? 'sidebar-collapsed' : ''}`}>
      <div className="sidebar-header">
        <div className="sidebar-brand">
          <div className="sidebar-brand-icon">L</div>
          <div className="sidebar-brand-text">
            <h2>Log<span>360</span></h2>
            <p>{profile?.empresas?.nome || 'Transportadora'}</p>
          </div>
        </div>
        <button 
          className="sidebar-toggle" 
          onClick={() => setCollapsed(!collapsed)}
          title={collapsed ? 'Expandir menu' : 'Minimizar menu'}
        >
          {collapsed ? '»' : '«'}
        </button>
      </div>

      <nav className="sidebar-nav">
        <div className="sidebar-section-label">Menu Principal</div>
        
        <NavLink 
          to="/lancamentos" 
          className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
          title="Lançamentos"
        >
          <span className="sidebar-link-icon">💸</span>
          <span className="sidebar-link-text">Lançamentos</span>
        </NavLink>

        <NavLink 
          to="/dashboard" 
          className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
          title="Dashboard"
        >
          <span className="sidebar-link-icon">📊</span>
          <span className="sidebar-link-text">Dashboard</span>
        </NavLink>

        <NavLink 
          to="/configuracoes" 
          className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
          title="Configurações"
        >
          <span className="sidebar-link-icon">⚙️</span>
          <span className="sidebar-link-text">Configurações</span>
        </NavLink>
      </nav>

      <div className="sidebar-footer">
        <button
          className="sidebar-theme-toggle"
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Mudar para modo claro' : 'Mudar para modo escuro'}
          aria-label="Alternar tema"
        >
          <span className="sidebar-theme-icon">{theme === 'dark' ? '☀️' : '🌙'}</span>
          <span className="sidebar-link-text">{theme === 'dark' ? 'Modo Claro' : 'Modo Escuro'}</span>
        </button>
        <div className="sidebar-user">
          <div className="sidebar-user-avatar">
            {getInitials(profile?.nome || 'Usuário')}
          </div>
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">{profile?.nome || 'Usuário Log360'}</div>
            <div className="sidebar-user-email">{profile?.email || 'carregando...'}</div>
          </div>
          <button 
            className="sidebar-logout" 
            onClick={handleLogout} 
            title="Sair da conta"
            aria-label="Sair"
          >
            🚪
          </button>
        </div>
      </div>
    </aside>
  );
}
