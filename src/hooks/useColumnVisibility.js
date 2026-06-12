import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../contexts/AuthContext';

/**
 * useColumnVisibility
 *
 * @param {string} tabKey  - e.g. "conta_corrente"
 * @param {string[]} allKeys - ordered list of all column keys for this tab
 * @param {string[]} defaultVisible - keys visible by default (if no saved config)
 */
export function useColumnVisibility(tabKey, allKeys, defaultVisible) {
  const { empresaId } = useAuth();
  const chave = `colunas_visiveis_${tabKey}`;

  const [visibleKeys, setVisibleKeys] = useState(null); // null = loading
  const saveTimer = useRef(null);

  // Load from Supabase on mount
  useEffect(() => {
    if (!empresaId) return;

    (async () => {
      try {
        const { data, error } = await supabase
          .from('dashboard_config')
          .select('valor')
          .eq('empresa_id', empresaId)
          .eq('chave', chave)
          .maybeSingle();

        if (error) throw error;

        if (data?.valor) {
          const saved = JSON.parse(data.valor);
          // Only keep keys that still exist in allKeys
          const valid = saved.filter(k => allKeys.includes(k));
          setVisibleKeys(valid.length >= 3 ? valid : [...defaultVisible]);
        } else {
          setVisibleKeys([...defaultVisible]);
        }
      } catch (err) {
        console.error('[useColumnVisibility] load error', err);
        setVisibleKeys([...defaultVisible]);
      }
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [empresaId, chave]);

  // Persist to Supabase (debounced 600ms)
  const persist = useCallback(async (keys) => {
    if (!empresaId) return;
    try {
      await supabase
        .from('dashboard_config')
        .upsert(
          { empresa_id: empresaId, chave, valor: JSON.stringify(keys) },
          { onConflict: 'empresa_id, chave' }
        );
    } catch (err) {
      console.error('[useColumnVisibility] save error', err);
    }
  }, [empresaId, chave]);

  const toggleColumn = useCallback((key) => {
    setVisibleKeys(prev => {
      if (!prev) return prev;

      let next;
      if (prev.includes(key)) {
        // Must keep at least 3 visible
        if (prev.length <= 3) return prev;
        next = prev.filter(k => k !== key);
      } else {
        // Insert in original order
        next = allKeys.filter(k => [...prev, key].includes(k));
      }

      // Debounce save
      clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => persist(next), 600);

      return next;
    });
  }, [allKeys, persist]);

  const isLoading = visibleKeys === null;

  return { visibleKeys: visibleKeys ?? defaultVisible, isLoading, toggleColumn };
}
