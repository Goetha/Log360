const fs = require('fs');
const csv = require('csv-parser');
const filePath = '/Users/mac/Downloads/CONTA CORRENTE RIO LOG (17) (1).xlsx - CONTA CORRENTE.csv';
let prevSaldo = 0;
let line = 5;
fs.createReadStream(filePath)
  .pipe(csv({ skipLines: 4, headers: ['DATA','COMP','DOC','PARCEIRO','HISTORICO','PLACA','KM','QTD','COD','CONTA','RECEITAS','DESPESAS','SALDO_CSV'] }))
  .on('data', (row) => {
    line++;
    if (row.DATA && row.DATA.match(/^\d{2}\/\d{2}\/\d{4}$/)) {
      const rec = parseFloat((row.RECEITAS || '').replace(/R\$|\./g, '').replace(',', '.') || 0);
      const des = parseFloat((row.DESPESAS || '').replace(/R\$|\./g, '').replace(',', '.') || 0);
      const saldo = parseFloat((row.SALDO_CSV || '').replace(/R\$|\./g, '').replace(',', '.') || 0);
      
      const expectedSaldo = prevSaldo + rec - des;
      // using a small epsilon for float comparison
      if (Math.abs(expectedSaldo - saldo) > 0.01) {
        console.log(`Math error at line ${line}: Date: ${row.DATA}, Prev: ${prevSaldo.toFixed(2)}, Rec: ${rec.toFixed(2)}, Des: ${des.toFixed(2)}. Expected Saldo: ${expectedSaldo.toFixed(2)}, CSV Saldo: ${saldo.toFixed(2)}`);
        // Update prevSaldo to what the CSV says so we only log the exact rows where the jump happens
        prevSaldo = saldo;
      } else {
        prevSaldo = saldo;
      }
    }
  });
