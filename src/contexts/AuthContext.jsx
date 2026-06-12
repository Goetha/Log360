import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

const AuthContext = createContext({});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [empresaId, setEmpresaId] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Timeout de segurança — nunca fica preso
    const timeout = setTimeout(() => setLoading(false), 5000);

    // Pega sessão atual imediatamente
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setUser(session.user);
        supabase
          .from('profiles')
          .select('empresa_id')
          .eq('id', session.user.id)
          .single()
          .then(({ data }) => {
            if (data) setEmpresaId(data.empresa_id);
            setLoading(false);
            clearTimeout(timeout);
          });
      } else {
        setLoading(false);
        clearTimeout(timeout);
      }
    });

    // Escuta mudanças de auth
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (event === 'SIGNED_OUT') {
          setUser(null);
          setEmpresaId(null);
        }
        if (event === 'SIGNED_IN' && session?.user) {
          setUser(session.user);
          supabase
            .from('profiles')
            .select('empresa_id')
            .eq('id', session.user.id)
            .single()
            .then(({ data }) => {
              if (data) setEmpresaId(data.empresa_id);
            });
        }
        // Ignora TOKEN_REFRESHED e outros eventos — não reseta o loading
      }
    );

    return () => {
      subscription.unsubscribe();
      clearTimeout(timeout);
    };
  }, []);

  async function signIn(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  }

  async function signUp(email, password, nome) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { nome } },
    });
    if (error) throw error;
    return data;
  }

  async function signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  }

  return (
    <AuthContext.Provider value={{ user, empresaId, loading, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
