import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../components/shared/Toast';
import '../styles/login.css';

export default function Login() {
  const { signIn, signUp } = useAuth();
  const { addToast } = useToast();
  
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nome, setNome] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      if (isSignUp) {
        if (!nome.trim()) {
          throw new Error('Por favor, informe seu nome.');
        }
        await signUp(email, password, nome);
        addToast('Cadastro realizado!', 'Sua conta foi criada. Faça login para acessar o sistema.', 'success');
        setIsSignUp(false);
        setPassword('');
      } else {
        await signIn(email, password);
        addToast('Boas-vindas!', 'Acesso autorizado no Log360.', 'success');
      }
    } catch (err) {
      setError(err.message || 'Ocorreu um erro ao processar sua solicitação.');
      addToast('Ops!', err.message || 'Erro ao processar solicitação.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-logo">
          <h1>Log<span>360</span></h1>
          <p>Gestão Financeira & Operacional</p>
        </div>

        {error && <div className="login-error animate-fade-in">{error}</div>}

        <form className="login-form" onSubmit={handleSubmit}>
          {isSignUp && (
            <div className="form-group">
              <label className="form-label" htmlFor="nome">Nome Completo</label>
              <input
                id="nome"
                type="text"
                className="form-input"
                placeholder="Ex: Álvaro Transportes"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                required
              />
            </div>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="email">E-mail</label>
            <input
              id="email"
              type="email"
              className="form-input"
              placeholder="seu@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="password">Senha</label>
            <input
              id="password"
              type="password"
              className="form-input"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={isLoading}>
            {isLoading ? <span className="spinner"></span> : isSignUp ? 'Registrar' : 'Entrar'}
          </button>
        </form>

        <div className="login-footer">
          {isSignUp ? (
            <>
              Já tem uma conta?{' '}
              <a href="#" onClick={(e) => { e.preventDefault(); setIsSignUp(false); setError(''); }}>
                Faça login
              </a>
            </>
          ) : (
            <>
              Novo no Log360?{' '}
              <a href="#" onClick={(e) => { e.preventDefault(); setIsSignUp(true); setError(''); }}>
                Crie uma conta
              </a>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
