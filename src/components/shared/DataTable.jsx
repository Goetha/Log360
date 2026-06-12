import React, { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import '../../styles/table.css';
import TableFilterMenu from './TableFilterMenu';
import { Pencil, Trash2 } from 'lucide-react';

export default function DataTable({ 
  title, 
  columns, 
  data = [], 
  onEdit, 
  onDelete, 
  searchPlaceholder = 'Buscar...', 
  searchKeys = [], 
  isLoading = false,
  selectable = false,
  selectedRowIds = [],
  onSelectionChange,
  onDataFiltered,
  visibleColumns, // optional: string[] of column keys to show
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const tableRef = useRef(null);

  // Context Menu state
  const [contextMenu, setContextMenu] = useState({ isOpen: false, x: 0, y: 0, row: null });
  
  // Close context menu when clicking outside
  useEffect(() => {
    if (!contextMenu.isOpen) return;
    const handleClickOutside = () => setContextMenu({ isOpen: false, x: 0, y: 0, row: null });
    document.addEventListener('click', handleClickOutside);
    // also close on scroll
    document.addEventListener('scroll', handleClickOutside, true);
    return () => {
      document.removeEventListener('click', handleClickOutside);
      document.removeEventListener('scroll', handleClickOutside, true);
    };
  }, [contextMenu.isOpen]);

  const handleContextMenu = (e, row) => {
    if (!onEdit && !onDelete) return; // Only show if actions exist
    e.preventDefault();
    setContextMenu({
      isOpen: true,
      x: e.clientX,
      y: e.clientY,
      row
    });
  };

  // --- Stable storage key based on column keys ---
  const storageKey = useMemo(() => {
    const id = columns.map(c => c.key).join('|');
    return `dt_layout_${id}`;
  }, [columns]);

  // --- Column order state (persisted) ---
  const [columnOrder, setColumnOrder] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.order && parsed.order.length === columns.length) {
          return parsed.order;
        }
      }
    } catch {}
    return columns.map((_, i) => i);
  });

  // Reset column order if columns array identity changes
  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.order && parsed.order.length === columns.length) {
          setColumnOrder(parsed.order);
          return;
        }
      }
    } catch {}
    setColumnOrder(columns.map((_, i) => i));
  }, [columns.length, storageKey]);

  const orderedColumns = useMemo(() => columnOrder.map(i => columns[i]).filter(Boolean), [columnOrder, columns]);

  // Filter to only visible columns when visibleColumns prop is provided
  const effectiveColumns = useMemo(() => {
    if (!visibleColumns || visibleColumns.length === 0) return orderedColumns;
    return orderedColumns.filter(col => visibleColumns.includes(col.key));
  }, [orderedColumns, visibleColumns]);

  // --- Column widths (px, persisted) ---
  const [colWidths, setColWidths] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.widths) return parsed.widths;
      }
    } catch {}
    return {};
  });
  const resizeRef = useRef(null);

  // Save to localStorage whenever order or widths change
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify({
        order: columnOrder,
        widths: colWidths,
      }));
    } catch {}
  }, [columnOrder, colWidths, storageKey]);

  // Initialize widths from the DOM only if no saved widths exist
  const initWidths = useCallback(() => {
    if (!tableRef.current) return;
    if (Object.keys(colWidths).length > 0) return; // Already have widths (from storage)
    const ths = tableRef.current.querySelectorAll('thead th[data-col-key]');
    const widths = {};
    ths.forEach(th => {
      widths[th.dataset.colKey] = th.getBoundingClientRect().width;
    });
    if (Object.keys(widths).length > 0) setColWidths(widths);
  }, []);

  useEffect(() => {
    const t = setTimeout(initWidths, 50);
    return () => clearTimeout(t);
  }, [orderedColumns, isLoading, initWidths]);

  // --- Resize handlers ---
  const onResizeStart = useCallback((e, colKey) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startWidth = colWidths[colKey] || 80;

    const onMouseMove = (ev) => {
      const diff = ev.clientX - startX;
      const newWidth = Math.max(40, startWidth + diff);
      setColWidths(prev => ({ ...prev, [colKey]: newWidth }));
    };

    const onMouseUp = () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  }, [colWidths]);

  // --- Drag-and-drop reorder ---
  const dragState = useRef({ dragIdx: null });
  const [dragOverIdx, setDragOverIdx] = useState(null);

  const onDragStart = useCallback((e, orderIdx) => {
    dragState.current.dragIdx = orderIdx;
    e.dataTransfer.effectAllowed = 'move';
    // Transparent drag image
    const el = e.currentTarget;
    e.dataTransfer.setDragImage(el, el.offsetWidth / 2, el.offsetHeight / 2);
  }, []);

  const onDragOver = useCallback((e, orderIdx) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverIdx(orderIdx);
  }, []);

  const onDrop = useCallback((e, dropIdx) => {
    e.preventDefault();
    const fromIdx = dragState.current.dragIdx;
    if (fromIdx === null || fromIdx === dropIdx) {
      setDragOverIdx(null);
      return;
    }
    setColumnOrder(prev => {
      const newOrder = [...prev];
      const [moved] = newOrder.splice(fromIdx, 1);
      newOrder.splice(dropIdx, 0, moved);
      return newOrder;
    });
    setDragOverIdx(null);
    dragState.current.dragIdx = null;
  }, []);

  const onDragEnd = useCallback(() => {
    setDragOverIdx(null);
    dragState.current.dragIdx = null;
  }, []);

  // --- Filter State ---
  const [activeFilters, setActiveFilters] = useState({});
  const [openFilterMenu, setOpenFilterMenu] = useState(null); // column key that is open

  // --- Pagination State ---
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 100;

  // Reset pagination when search or filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, activeFilters]);

  // --- Sort State ---
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });

  const handleSort = (colKey) => {
    setSortConfig(prev => {
      if (prev.key === colKey) {
        if (prev.direction === 'asc') return { key: colKey, direction: 'desc' };
        return { key: null, direction: 'asc' }; // Reset after desc
      }
      return { key: colKey, direction: 'asc' };
    });
  };

  const handleFilterChange = (colKey, filterValue) => {
    setActiveFilters(prev => {
      const next = { ...prev };
      if (!filterValue || (Array.isArray(filterValue) && filterValue.length === 0)) {
        delete next[colKey];
      } else {
        next[colKey] = filterValue;
      }
      return next;
    });
  };

  // --- Applied Data filtering (Intelligent cross-filtering) ---
  const filteredData = useMemo(() => {
    let result = data;

    // 1. Apply column filters
    Object.keys(activeFilters).forEach(colKey => {
      const filterVal = activeFilters[colKey];
      const columnDef = columns.find(c => c.key === colKey);
      if (!columnDef) return;

      if (columnDef.filterType === 'date' && filterVal.start && filterVal.end) {
        result = result.filter(item => {
          const itemDate = item[colKey];
          if (!itemDate) return false;
          // Simple string comparison works for YYYY-MM-DD
          return itemDate >= filterVal.start && itemDate <= filterVal.end;
        });
      } else if (columnDef.filterType === 'category' && Array.isArray(filterVal) && filterVal.length > 0) {
        result = result.filter(item => {
          let raw = columnDef.filterValue ? columnDef.filterValue(item) : item[colKey];
          if (raw === null || raw === undefined || raw === '') raw = '(Vazio)';
          else raw = String(raw);
          return filterVal.includes(raw);
        });
      }
    });

    // 2. Apply global search
    if (searchTerm.trim() && searchKeys.length > 0) {
      const lowerSearch = searchTerm.toLowerCase().trim();
      result = result.filter((item) =>
        searchKeys.some((key) => {
          const val = item[key];
          if (val === null || val === undefined) return false;
          return String(val).toLowerCase().includes(lowerSearch);
        })
      );
    }

    // 3. Apply sorting
    if (sortConfig.key) {
      const columnDef = columns.find(c => c.key === sortConfig.key);
      const isAsc = sortConfig.direction === 'asc';
      
      result = [...result].sort((a, b) => {
        let valA = a[sortConfig.key];
        let valB = b[sortConfig.key];
        
        // Attempt to extract value if filterValue is defined
        if (columnDef && columnDef.filterValue) {
          valA = columnDef.filterValue(a);
          valB = columnDef.filterValue(b);
        }

        if (valA === null || valA === undefined) valA = '';
        if (valB === null || valB === undefined) valB = '';

        // If it's a date
        if (columnDef && columnDef.filterType === 'date') {
          const tA = new Date(valA).getTime() || 0;
          const tB = new Date(valB).getTime() || 0;
          return isAsc ? tA - tB : tB - tA;
        }

        // If it looks like a number (e.g. receitas, despesas, saldo, km)
        if (typeof valA === 'number' && typeof valB === 'number') {
          return isAsc ? valA - valB : valB - valA;
        }
        
        // Or if it's a number stored as string
        const numA = Number(valA);
        const numB = Number(valB);
        if (!isNaN(numA) && !isNaN(numB) && valA !== '' && valB !== '') {
          return isAsc ? numA - numB : numB - numA;
        }

        // Fallback to string compare
        const strA = String(valA).toLowerCase();
        const strB = String(valB).toLowerCase();
        if (strA < strB) return isAsc ? -1 : 1;
        if (strA > strB) return isAsc ? 1 : -1;
        return 0;
      });
    }

    return result;
  }, [data, searchTerm, searchKeys, activeFilters, columns, sortConfig]);

  // Expose filtered data to parent
  useEffect(() => {
    if (onDataFiltered) {
      onDataFiltered(filteredData);
    }
  }, [filteredData, onDataFiltered]);

  // For cross-filtering options, we need the dataset WITHOUT the current column's filter applied
  const getDataForFilterMenu = (colKey) => {
    // If we have filters A, B, C, and we are opening B's menu, 
    // the options for B should be filtered by A and C only.
    let result = data;
    Object.keys(activeFilters).forEach(k => {
      if (k === colKey) return; // skip self
      
      const filterVal = activeFilters[k];
      const columnDef = columns.find(c => c.key === k);
      if (!columnDef) return;

      if (columnDef.filterType === 'date' && filterVal.start && filterVal.end) {
        result = result.filter(item => {
          const itemDate = item[k];
          if (!itemDate) return false;
          return itemDate >= filterVal.start && itemDate <= filterVal.end;
        });
      } else if (columnDef.filterType === 'category' && Array.isArray(filterVal) && filterVal.length > 0) {
        result = result.filter(item => {
          let raw = columnDef.filterValue ? columnDef.filterValue(item) : item[k];
          if (raw === null || raw === undefined || raw === '') raw = '(Vazio)';
          else raw = String(raw);
          return filterVal.includes(raw);
        });
      }
    });
    return result;
  };

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      onSelectionChange(filteredData.map(r => r.id));
    } else {
      onSelectionChange([]);
    }
  };

  const handleSelectRow = (id) => {
    if (selectedRowIds.includes(id)) onSelectionChange(selectedRowIds.filter(r => r !== id));
    else onSelectionChange([...selectedRowIds, id]);
  };

  // Should we use pixel widths? (only after init)
  const hasWidths = Object.keys(colWidths).length > 0;

  // Pagination logic
  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  const validCurrentPage = Math.min(Math.max(currentPage, 1), totalPages || 1);
  const startIndex = (validCurrentPage - 1) * itemsPerPage;
  const paginatedData = filteredData.slice(startIndex, startIndex + itemsPerPage);

  // Selection helpers
  const allSelected = selectable && filteredData.length > 0 && filteredData.every(r => selectedRowIds.includes(r.id));
  const someSelected = selectable && filteredData.some(r => selectedRowIds.includes(r.id)) && !allSelected;

  console.log('[DataTable] render:', title, 'isLoading:', isLoading, 'data length:', data.length);

  return (
    <div className="data-table-wrapper">
      {(title || searchKeys.length > 0) && (
        <div className="data-table-header">
          <div className="sidebar-brand-text">
            <h4 className="data-table-title">
              {title}
              <span className="data-table-count">({filteredData.length})</span>
            </h4>
          </div>
          <div className="data-table-search">
            {Object.keys(activeFilters).length > 0 && (
              <button 
                className="btn btn-ghost btn-sm" 
                style={{ color: 'var(--destructive)', fontSize: '12px' }}
                onClick={() => setActiveFilters({})}
              >
                Limpar Filtros
              </button>
            )}
            {searchKeys.length > 0 && (
              <input
                type="text"
                placeholder={searchPlaceholder}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            )}
          </div>
        </div>
      )}
      {!title && searchKeys.length === 0 && Object.keys(activeFilters).length > 0 && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '8px 12px' }}>
          <button 
            className="btn btn-ghost btn-sm" 
            style={{ color: 'var(--destructive)', fontSize: '12px' }}
            onClick={() => setActiveFilters({})}
          >
            Limpar Filtros
          </button>
        </div>
      )}

      <div className="data-table-scroll">
        {isLoading ? (
          <div className="table-loading">
            <div className="spinner spinner-lg"></div>
          </div>
        ) : filteredData.length === 0 && data.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📂</div>
            <div className="empty-state-title">Nenhum registro encontrado</div>
            <div className="empty-state-text">Comece cadastrando um novo item!</div>
          </div>
        ) : (
          <table className="data-table" ref={tableRef}>
            <thead>
              <tr>
                {selectable && (
                  <th style={{ width: '40px', textAlign: 'center' }}>
                    <input 
                      type="checkbox" 
                      checked={allSelected} 
                      ref={input => { if (input) input.indeterminate = someSelected; }}
                      onChange={handleSelectAll}
                    />
                  </th>
                )}
                {effectiveColumns.map((col, orderIdx) => {
                  const w = hasWidths ? colWidths[col.key] : undefined;
                  let thStyle = {
                    ...(col.style || {}),
                    ...(w ? { width: `${w}px` } : {}),
                    overflow: 'visible' // need visible for absolute popover
                  };
                  if (['km', 'quantidade', 'competencia'].includes(col.key)) {
                    thStyle = { ...thStyle, maxWidth: 80, textAlign: 'center' };
                  }
                  if (['parceiro', 'historico'].includes(col.key)) {
                    thStyle = { ...thStyle, maxWidth: 180 };
                  }
                  const isDragOver = dragOverIdx === orderIdx;
                  const isFilterActive = !!activeFilters[col.key];

                  return (
                    <th
                      key={col.key}
                      data-col-key={col.key}
                      style={thStyle}
                      className={`th-interactive${isDragOver ? ' th-drag-over' : ''}`}
                      draggable
                      onDragStart={(e) => onDragStart(e, orderIdx)}
                      onDragOver={(e) => onDragOver(e, orderIdx)}
                      onDrop={(e) => onDrop(e, orderIdx)}
                      onDragEnd={onDragEnd}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div 
                          style={{ display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer', flex: 1 }}
                          onClick={() => handleSort(col.key)}
                          title="Clique para ordenar"
                        >
                          <span className="th-label">{col.label}</span>
                          {sortConfig.key === col.key && (
                            <span style={{ fontSize: '0.75rem', color: 'var(--primary)', opacity: 0.8 }}>
                              {sortConfig.direction === 'asc' ? '▲' : '▼'}
                            </span>
                          )}
                        </div>
                        {col.filterType && (
                          <div style={{ position: 'relative' }} onClick={e => e.stopPropagation()}>
                            <span 
                              className={`th-filter-icon ${isFilterActive ? 'active' : ''}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                setOpenFilterMenu(openFilterMenu === col.key ? null : col.key);
                              }}
                              title="Filtrar coluna"
                            >
                              ▼
                            </span>
                            {openFilterMenu === col.key && (
                              <TableFilterMenu
                                columnDef={col}
                                data={getDataForFilterMenu(col.key)}
                                activeFilters={activeFilters}
                                onFilterChange={handleFilterChange}
                                onClose={() => setOpenFilterMenu(null)}
                              />
                            )}
                          </div>
                        )}
                      </div>
                      <span
                        className="col-resize-handle"
                        onMouseDown={(e) => onResizeStart(e, col.key)}
                  />
                </th>
              );
            })}
          </tr>
        </thead>
            <tbody>
              {paginatedData.length === 0 ? (
                <tr>
                  <td colSpan={effectiveColumns.length + (selectable ? 1 : 0)} style={{ textAlign: 'center', padding: 'var(--space-10)' }}>
                    Nenhum resultado corresponde aos filtros.
                  </td>
                </tr>
              ) : (
                paginatedData.map((row) => (
                  <tr 
                    key={row.id} 
                    className={selectedRowIds.includes(row.id) ? 'selected-row' : ''}
                    onContextMenu={(e) => handleContextMenu(e, row)}
                  >
                    {selectable && (
                      <td style={{ textAlign: 'center' }}>
                        <input 
                          type="checkbox" 
                          checked={selectedRowIds.includes(row.id)}
                          onChange={() => handleSelectRow(row.id)}
                        />
                      </td>
                    )}
                    {effectiveColumns.map((col) => {
                      const rawVal = row[col.key];
                      const titleText = typeof rawVal === 'string' ? rawVal 
                        : (rawVal != null && typeof rawVal !== 'object') ? String(rawVal) : '';
                      const w = hasWidths ? colWidths[col.key] : undefined;
                      let tdStyle = w ? { width: `${w}px` } : (col.style || {});

                      if (['km', 'quantidade', 'competencia'].includes(col.key)) {
                        tdStyle = { ...tdStyle, maxWidth: 80, textAlign: 'center' };
                      }
                      if (['parceiro', 'historico'].includes(col.key)) {
                        tdStyle = { ...tdStyle, maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' };
                      }

                      return (
                        <td key={col.key} style={tdStyle} title={titleText}>
                          {col.render ? col.render(rawVal, row) : rawVal}
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', padding: '12px 24px', borderTop: '1px solid var(--border)', gap: '16px' }}>
          <span style={{ fontSize: '13px', color: '#71717a' }}>
            Página <strong>{validCurrentPage}</strong> de {totalPages} ({filteredData.length} registros no total)
          </span>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button 
              className="btn btn-ghost btn-sm"
              disabled={validCurrentPage === 1}
              onClick={() => setCurrentPage(prev => prev - 1)}
              style={{ border: '1px solid #e4e4e7', borderRadius: 6, padding: '4px 8px', background: validCurrentPage === 1 ? '#f4f4f5' : '#ffffff' }}
            >
              Anterior
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
              <button
                key={page}
                onClick={() => setCurrentPage(page)}
                style={{
                  border: '1px solid #e4e4e7',
                  borderRadius: 6,
                  padding: '4px 10px',
                  background: validCurrentPage === page ? '#18181b' : '#ffffff',
                  color: validCurrentPage === page ? '#ffffff' : '#71717a',
                  fontWeight: validCurrentPage === page ? 500 : 400,
                  cursor: 'pointer'
                }}
              >
                {page}
              </button>
            ))}
            <button 
              className="btn btn-ghost btn-sm"
              disabled={validCurrentPage === totalPages}
              onClick={() => setCurrentPage(prev => prev + 1)}
              style={{ border: '1px solid #e4e4e7', borderRadius: 6, padding: '4px 8px', background: validCurrentPage === totalPages ? '#f4f4f5' : '#ffffff' }}
            >
              Próxima
            </button>
          </div>
        </div>
      )}

      {/* Context Menu Portal */}
      {contextMenu.isOpen && (
        <div 
          style={{
            position: 'fixed',
            top: contextMenu.y,
            left: contextMenu.x,
            background: '#ffffff',
            border: '1px solid #e4e4e7',
            borderRadius: '8px',
            boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
            zIndex: 9999,
            minWidth: '160px',
            padding: '4px',
            animation: 'fadeIn 0.1s ease',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div style={{ padding: '6px 12px', fontSize: '11px', fontWeight: 600, color: '#a1a1aa', borderBottom: '1px solid #f4f4f5', marginBottom: '4px' }}>
            Ações
          </div>
          {onEdit && (
            <button
              onClick={() => {
                setContextMenu({ isOpen: false, x: 0, y: 0, row: null });
                onEdit(contextMenu.row);
              }}
              style={{
                display: 'flex', alignItems: 'center', gap: '8px',
                width: '100%', padding: '8px 12px',
                background: 'transparent', border: 'none',
                textAlign: 'left', cursor: 'pointer',
                fontSize: '13px', color: '#0a0a0a',
                borderRadius: '6px', transition: 'background 0.1s'
              }}
              onMouseEnter={e => e.currentTarget.style.background = '#f4f4f5'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
            >
              <Pencil size={14} color="#71717a" /> Editar Lançamento
            </button>
          )}
          {onDelete && (
            <button
              onClick={() => {
                setContextMenu({ isOpen: false, x: 0, y: 0, row: null });
                onDelete(contextMenu.row);
              }}
              style={{
                display: 'flex', alignItems: 'center', gap: '8px',
                width: '100%', padding: '8px 12px',
                background: 'transparent', border: 'none',
                textAlign: 'left', cursor: 'pointer',
                fontSize: '13px', color: '#dc2626',
                borderRadius: '6px', transition: 'background 0.1s'
              }}
              onMouseEnter={e => e.currentTarget.style.background = '#fef2f2'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
            >
              <Trash2 size={14} color="#dc2626" /> Excluir Lançamento
            </button>
          )}
        </div>
      )}
    </div>
  );
}
