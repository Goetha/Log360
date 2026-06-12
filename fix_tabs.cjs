const fs = require('fs');
const path = require('path');

const dir = '/Users/mac/Log360/src/components/lancamentos';
const files = fs.readdirSync(dir).filter(f => f.startsWith('Tab') && f.endsWith('.jsx'));

for (const file of files) {
  const filePath = path.join(dir, file);
  let code = fs.readFileSync(filePath, 'utf8');

  // 1. Remove title="", searchKeys={...}, searchPlaceholder="..."
  code = code.replace(/\btitle="[^"]*"\s*\n?/g, '');
  code = code.replace(/\bsearchKeys=\{[^}]+\}\s*\n?/g, '');
  code = code.replace(/\bsearchPlaceholder="[^"]*"\s*\n?/g, '');

  // 2. Fix the header toolbar to be exactly right-aligned with gap: 8
  // Some tabs have:
  // <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-5)' }}>
  //   <div style={{ display: 'flex', gap: '8px' }}>
  //     <button className="btn btn-secondary"...
  //     <button className="btn btn-primary"...
  //   </div>
  // </div>
  // We want to flatten it to:
  // <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginBottom: 'var(--space-5)' }}>
  //   <button btn-secondary...
  //   <ColumnTogglePopover...
  //   <button btn-primary...
  // </div>

  // Wait, I will just rewrite the return statement header area manually via regex or string manipulation.
  
  // Find the exact name of ALL_COLUMNS...
  const matchCol = code.match(/ALL_COLUMNS_([A-Z_]+)/);
  if (!matchCol) continue;
  const colName = matchCol[1];

  // We need to find the <div className="config-tab-content animate-fade-in"> and the <div className="kpi-grid">
  // and replace everything in between.
  
  const startMarker = '<div className="config-tab-content animate-fade-in">';
  const endMarker = '<div className="kpi-grid';
  
  const startIndex = code.indexOf(startMarker);
  const endIndex = code.indexOf(endMarker);
  
  if (startIndex !== -1 && endIndex !== -1) {
    // Extract all buttons inside that area.
    const headerArea = code.substring(startIndex + startMarker.length, endIndex);
    
    const buttons = [];
    let match;
    const btnRegex = /<button[^>]*>[\s\S]*?<\/button>/g;
    while ((match = btnRegex.exec(headerArea)) !== null) {
      buttons.push(match[0]);
    }
    
    // Check if ColumnTogglePopover is already in there
    let hasPopover = headerArea.includes('ColumnTogglePopover');
    
    const popoverJSX = `
        <ColumnTogglePopover
          allColumns={ALL_COLUMNS_${colName}}
          visibleKeys={visibleKeys}
          onToggle={toggleColumn}
          isOpen={colPopoverOpen}
          onClose={() => setColPopoverOpen(false)}
          onButtonClick={() => setColPopoverOpen(o => !o)}
        />`;

    // Construct new header
    // We want Conciliar (if exists) -> Popover -> Novo (primary)
    const secondaryBtns = buttons.filter(b => b.includes('btn-secondary'));
    const primaryBtns = buttons.filter(b => b.includes('btn-primary'));
    
    const newHeader = `
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginBottom: 'var(--space-5)' }}>
        ${secondaryBtns.join('\n        ')}
        ${popoverJSX}
        ${primaryBtns.join('\n        ')}
      </div>
      `;
      
    code = code.substring(0, startIndex + startMarker.length) + newHeader + code.substring(endIndex);
  }

  // Also remove emojis from primary buttons just in case ("+ Novo")
  // Replace "+ Novo" with "Novo" if needed. Let's keep it exactly as the user requested for "Conta Corrente" which was "Novo Lançamento".
  // Actually, the user asked to remove emoji, but "+ " is fine.

  fs.writeFileSync(filePath, code, 'utf8');
  console.log('Fixed:', file);
}
