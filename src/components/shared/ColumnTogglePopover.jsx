import React, { useEffect, useRef } from 'react';
import { Columns } from 'lucide-react';

/**
 * ColumnTogglePopover
 *
 * @param {Object[]} allColumns   - [{key, label}]
 * @param {string[]} visibleKeys  - currently visible keys
 * @param {Function} onToggle     - (key) => void
 * @param {boolean}  isOpen       - controlled open state
 * @param {Function} onClose      - callback to close
 * @param {Function} onButtonClick - callback when the trigger button is clicked
 */
export default function ColumnTogglePopover({
  allColumns,
  visibleKeys,
  onToggle,
  isOpen,
  onClose,
  onButtonClick,
}) {
  const popoverRef = useRef(null);

  // Close on outside click
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [isOpen, onClose]);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [isOpen, onClose]);

  const visibleCount = visibleKeys.length;

  return (
    <div ref={popoverRef} style={{ position: 'relative', display: 'inline-block' }}>
      {/* Trigger button */}
      <button
        onClick={onButtonClick}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '8px 14px',
          background: isOpen ? '#f4f4f5' : '#ffffff',
          border: '1px solid #e4e4e7',
          borderRadius: 8,
          cursor: 'pointer',
          fontSize: 13,
          fontWeight: 500,
          color: '#0a0a0a',
          transition: 'background 0.15s',
          whiteSpace: 'nowrap',
        }}
        title="Gerenciar colunas visíveis"
      >
        <Columns size={14} color="#71717a" />
        Colunas
        <span style={{
          background: '#18181b',
          color: '#fff',
          borderRadius: 10,
          fontSize: 11,
          fontWeight: 600,
          padding: '0 6px',
          minWidth: 18,
          textAlign: 'center',
          lineHeight: '18px',
        }}>
          {visibleCount}
        </span>
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div style={{
          position: 'absolute',
          top: 'calc(100% + 8px)',
          right: 0,
          zIndex: 1000,
          background: '#ffffff',
          border: '1px solid #e4e4e7',
          borderRadius: 10,
          boxShadow: '0 8px 24px rgba(0,0,0,0.10)',
          minWidth: 220,
          overflow: 'hidden',
          animation: 'fadeIn 0.12s ease',
        }}>
          {/* Header */}
          <div style={{
            padding: '10px 16px',
            fontSize: 11,
            fontWeight: 600,
            color: '#71717a',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            borderBottom: '1px solid #f4f4f5',
          }}>
            Colunas visíveis
          </div>

          {/* Column list */}
          <div style={{ maxHeight: 320, overflowY: 'auto', padding: '4px 0' }}>
            {allColumns.map((col) => {
              const checked = visibleKeys.includes(col.key);
              const isLastVisible = checked && visibleCount <= 3;

              return (
                <label
                  key={col.key}
                  title={isLastVisible ? 'Mínimo de 3 colunas visíveis' : undefined}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '8px 16px',
                    cursor: isLastVisible ? 'not-allowed' : 'pointer',
                    opacity: isLastVisible ? 0.45 : 1,
                    transition: 'background 0.1s',
                    fontSize: 13,
                    color: '#0a0a0a',
                    userSelect: 'none',
                  }}
                  onMouseEnter={e => { if (!isLastVisible) e.currentTarget.style.background = '#f9f9f9'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
                >
                  {/* Custom checkbox */}
                  <span style={{
                    width: 16,
                    height: 16,
                    flexShrink: 0,
                    borderRadius: 4,
                    border: `1.5px solid ${checked ? '#18181b' : '#d4d4d8'}`,
                    background: checked ? '#18181b' : '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.15s',
                  }}>
                    {checked && (
                      <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                        <path d="M1 4L3.5 6.5L9 1" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    )}
                  </span>

                  <span style={{
                    flex: 1,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}>
                    {col.label}
                  </span>

                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={isLastVisible}
                    onChange={() => onToggle(col.key)}
                    style={{ display: 'none' }}
                  />
                </label>
              );
            })}
          </div>

          {/* Footer hint */}
          <div style={{
            padding: '8px 16px',
            fontSize: 11,
            color: '#a1a1aa',
            borderTop: '1px solid #f4f4f5',
          }}>
            Mín. 3 colunas visíveis · Salvo automaticamente
          </div>
        </div>
      )}
    </div>
  );
}
