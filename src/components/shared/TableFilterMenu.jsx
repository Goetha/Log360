import React, { useState, useMemo, useRef, useEffect } from 'react';
import '../../styles/table-filter.css';

export default function TableFilterMenu({
  columnDef,
  data, // ALL data (or currently filtered data for cross-filtering options)
  activeFilters, // current active filters map
  onFilterChange,
  onClose
}) {
  const menuRef = useRef(null);
  const { key: columnKey, filterType, filterValue } = columnDef;

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        onClose();
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  // CATEGORY LOGIC
  const [search, setSearch] = useState('');
  const currentFilter = activeFilters[columnKey] || [];

  // Get unique values for this column from the provided data
  const uniqueValues = useMemo(() => {
    if (filterType !== 'category') return [];
    const vals = new Set();
    data.forEach(item => {
      let val = filterValue ? filterValue(item) : item[columnKey];
      if (val === null || val === undefined || val === '') val = '(Vazio)';
      else val = String(val);
      vals.add(val);
    });
    return Array.from(vals).sort();
  }, [data, columnKey, filterType]);

  const filteredValues = uniqueValues.filter(v => v.toLowerCase().includes(search.toLowerCase()));

  const handleToggleValue = (val) => {
    const next = new Set(currentFilter);
    if (next.has(val)) next.delete(val);
    else next.add(val);
    onFilterChange(columnKey, Array.from(next));
  };

  const handleSelectAll = () => {
    onFilterChange(columnKey, []);
  };

  const handleClear = () => {
    onFilterChange(columnKey, []);
    onClose();
  };

  // DATE LOGIC
  const [startDate, setStartDate] = useState(activeFilters[columnKey]?.start || '');
  const [endDate, setEndDate] = useState(activeFilters[columnKey]?.end || '');

  const applyDateFilter = () => {
    if (!startDate && !endDate) {
      onFilterChange(columnKey, null);
    } else {
      onFilterChange(columnKey, { start: startDate, end: endDate });
    }
    onClose();
  };

  const applyPreset = (preset) => {
    const today = new Date();
    let start = '';
    let end = '';

    if (preset === 'mes_atual') {
      start = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
      end = new Date(today.getFullYear(), today.getMonth() + 1, 0).toISOString().split('T')[0];
    } else if (preset === 'mes_passado') {
      start = new Date(today.getFullYear(), today.getMonth() - 1, 1).toISOString().split('T')[0];
      end = new Date(today.getFullYear(), today.getMonth(), 0).toISOString().split('T')[0];
    } else if (preset === 'ultimos_30') {
      start = new Date(today.setDate(today.getDate() - 30)).toISOString().split('T')[0];
      end = new Date().toISOString().split('T')[0];
    }

    setStartDate(start);
    setEndDate(end);
    onFilterChange(columnKey, { start, end });
    onClose();
  };

  return (
    <div className="table-filter-menu" ref={menuRef}>
      {filterType === 'date' ? (
        <div className="filter-date-section">
          <div className="filter-presets">
            <button type="button" className="btn-preset" onClick={() => applyPreset('mes_atual')}>Este Mês</button>
            <button type="button" className="btn-preset" onClick={() => applyPreset('mes_passado')}>Mês Passado</button>
            <button type="button" className="btn-preset" onClick={() => applyPreset('ultimos_30')}>Últimos 30 dias</button>
          </div>
          <div className="filter-date-inputs">
            <label>De: <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} /></label>
            <label>Até: <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} /></label>
          </div>
          <div className="filter-actions">
            <button className="btn btn-secondary btn-sm" onClick={handleClear}>Limpar</button>
            <button className="btn btn-primary btn-sm" onClick={applyDateFilter}>Aplicar</button>
          </div>
        </div>
      ) : (
        <div className="filter-category-section">
          <input 
            type="text" 
            placeholder="Buscar..." 
            value={search} 
            onChange={(e) => setSearch(e.target.value)}
            className="filter-search-input"
            autoFocus
          />
          <div className="filter-list">
            <label className="filter-item">
              <input 
                type="checkbox" 
                checked={currentFilter.length === 0}
                onChange={handleSelectAll}
              />
              (Selecionar Tudo)
            </label>
            {filteredValues.map(val => (
              <label key={val} className="filter-item">
                <input 
                  type="checkbox"
                  checked={currentFilter.length === 0 || currentFilter.includes(val)}
                  onChange={() => handleToggleValue(val)}
                />
                {val}
              </label>
            ))}
          </div>
          <div className="filter-actions">
            <button className="btn btn-secondary btn-sm" onClick={handleClear}>Limpar Filtro</button>
          </div>
        </div>
      )}
    </div>
  );
}
