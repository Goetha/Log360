import React from 'react';

export default function FormField({ 
  label, 
  id, 
  error, 
  type = 'text', 
  options = [], 
  placeholder, 
  value, 
  onChange, 
  required = false,
  ...props 
}) {
  const isSelect = type === 'select';
  const isTextarea = type === 'textarea';

  return (
    <div className="form-group">
      {label && (
        <label htmlFor={id} className="form-label">
          {label} {required && <span style={{ color: 'var(--destructive)' }}>*</span>}
        </label>
      )}
      
      {isSelect ? (
        <select
          id={id}
          className="form-select"
          value={value || ''}
          onChange={onChange}
          required={required}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      ) : isTextarea ? (
        <textarea
          id={id}
          className="form-textarea"
          placeholder={placeholder}
          value={value || ''}
          onChange={onChange}
          required={required}
          {...props}
        />
      ) : (
        <input
          type={type}
          id={id}
          className="form-input"
          placeholder={placeholder}
          value={value || ''}
          onChange={onChange}
          required={required}
          {...props}
        />
      )}
      
      {error && <span className="form-error animate-fade-in">{error}</span>}
    </div>
  );
}
