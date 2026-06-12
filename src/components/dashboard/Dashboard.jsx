import React, { useState, useMemo } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
  PieChart, Pie, LineChart, Line, ReferenceLine
} from 'recharts';
import {
  Landmark, Wallet, ArrowDownCircle, Fuel, BarChart2, TrendingUp,
  Settings, Calendar, CheckCircle2, AlertTriangle, X, Pencil
} from 'lucide-react';
import { useDashboard } from '../../hooks/useDashboard';

// ─────────────────────────────────────────────
// System Design Variables
// ─────────────────────────────────────────────
const COLORS = {
  textPrimary: '#0a0a0a',
  textSecondary: '#71717a',
  textMuted: '#a1a1aa',
  green: '#16a34a',
  red: '#dc2626',
  blue: '#2563eb',
  border: '#e4e4e7',
  bg: '#ffffff',
  bgCard: '#ffffff',
  bgSubtle: '#fafafa',
  shadow: '0 1px 3px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.04)',
};

// ─────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────
const fmt = (val) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val || 0);

const fmtShort = (val) => {
  const abs = Math.abs(val);
  if (abs >= 1_000_000) return `R$ ${(val / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `R$ ${(val / 1_000).toFixed(0)}k`;
  return fmt(val);
};

// ─────────────────────────────────────────────
// Components
// ─────────────────────────────────────────────



function KpiCard({ label, value, icon, color, iconColor = COLORS.textMuted }) {
  return (
    <div style={{
      height: 120,
      padding: 20,
      border: `1px solid ${COLORS.border}`,
      borderRadius: 12,
      background: COLORS.bgCard,
      boxShadow: COLORS.shadow,
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 11, fontWeight: 500, color: COLORS.textSecondary, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          {label}
        </span>
        <span style={{ color: iconColor, display: 'flex', alignItems: 'center' }}>{icon}</span>
      </div>
      <div style={{ fontSize: 28, fontWeight: 700, color: color, marginTop: 12 }}>
        {fmt(value)}
      </div>
    </div>
  );
}

function SmallKpiCard({ label, value, subtitle, valueColor }) {
  return (
    <div style={{
      padding: 20,
      textAlign: 'center',
      border: `1px solid ${COLORS.border}`,
      borderRadius: 12,
      background: COLORS.bgCard,
      boxShadow: COLORS.shadow,
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center'
    }}>
      <div style={{ fontSize: 11, fontWeight: 500, color: COLORS.textSecondary, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
        {label}
      </div>
      <div style={{ fontSize: 24, fontWeight: 700, color: valueColor, margin: '8px 0 4px' }}>
        {fmt(value)}
      </div>
      <div style={{ fontSize: 12, fontWeight: 400, color: COLORS.textMuted, marginTop: 4 }}>
        {subtitle}
      </div>
    </div>
  );
}

function GeracaoCaixaLine({ prefix, label, value, color, children }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid #f4f4f5' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{ color: COLORS.textMuted, fontSize: 13 }}>{prefix}</span>
        <span style={{ color: COLORS.textPrimary, fontSize: 13 }}>{label}</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {children}
        <span style={{ color, fontSize: 14, fontWeight: 500 }}>{value}</span>
      </div>
    </div>
  );
}

function GeracaoCaixaCard({
  ultimoCC, ultimoCaixa, saldoReceber, saldoDiesel, caixaInicial, total,
  isEditingCaixa, setIsEditingCaixa, caixaInput, setCaixaInput, updateCaixaInicial
}) {
  return (
    <div style={{
      padding: 20,
      border: `1px solid ${COLORS.border}`,
      borderRadius: 12,
      background: COLORS.bgCard,
      boxShadow: COLORS.shadow,
      display: 'flex',
      flexDirection: 'column',
      height: 'auto',
      minHeight: 0
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
        <Wallet size={16} color={COLORS.textSecondary} />
        <span style={{ fontSize: 14, fontWeight: 600, color: COLORS.textPrimary }}>Geração de Caixa</span>
      </div>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <GeracaoCaixaLine prefix="(+)" label="Conta Corrente" value={fmt(ultimoCC)} color={COLORS.textPrimary} />
        <GeracaoCaixaLine prefix="(+)" label="Caixa" value={fmt(ultimoCaixa)} color={COLORS.textPrimary} />
        <GeracaoCaixaLine prefix="(+)" label="Contas a Receber" value={fmt(saldoReceber)} color={COLORS.green} />
        <GeracaoCaixaLine prefix="(-)" label="Diesel a Pagar" value={fmt(saldoDiesel)} color={COLORS.red} />
        <GeracaoCaixaLine prefix="(-)" label="Caixa Inicial" value={fmt(caixaInicial)} color={COLORS.red}>
          {isEditingCaixa ? (
            <span style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
              <input
                type="number"
                value={caixaInput}
                onChange={e => setCaixaInput(e.target.value)}
                style={{ width: 80, padding: '2px 4px', fontSize: 12, border: `1px solid ${COLORS.border}`, borderRadius: 4 }}
              />
              <button onClick={() => { updateCaixaInicial(caixaInput); setIsEditingCaixa(false); }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: COLORS.green }}><CheckCircle2 size={14} /></button>
              <button onClick={() => setIsEditingCaixa(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: COLORS.textSecondary }}><X size={14} /></button>
            </span>
          ) : (
            <button
              onClick={() => { setCaixaInput(caixaInicial); setIsEditingCaixa(true); }}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: COLORS.textMuted }}
              title="Editar Caixa Inicial"
            >
              <Pencil size={12} />
            </button>
          )}
        </GeracaoCaixaLine>
      </div>

      <div style={{ borderTop: `1px dashed ${COLORS.border}`, marginTop: 16, paddingTop: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 11, fontWeight: 500, color: COLORS.textSecondary, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Total Geração de Caixa
        </span>
        <span style={{ fontSize: 22, fontWeight: 700, color: COLORS.green }}>
          {fmt(total)}
        </span>
      </div>
    </div>
  );
}

function ResultadoCard({
  totalReceberSicms, totalReceitasCod6, totalDespesasCC, custoCapitalPeriodo,
  resultado, resultadoComCusto, openDespesasModal,
  ccFiltrado, totalDieselAPagarFiltrado, despesasCcExcluidos
}) {
  const receitasAgg = {};
  const despesasAgg = {};
  
  ccFiltrado.forEach(r => {
    const cod = String(r.plano_conta?.codigo || '');
    const nome = r.plano_conta?.nome || 'Sem nome';
    if (!cod) return;
    const rec = Number(r.receitas) || 0;
    const des = Number(r.despesas) || 0;
    if (rec > 0) {
      if (!receitasAgg[cod]) receitasAgg[cod] = { codigo: cod, nome, total: 0 };
      receitasAgg[cod].total += rec;
    }
    if (des > 0 && !despesasCcExcluidos?.includes(cod) && cod !== '55') {
      if (!despesasAgg[cod]) despesasAgg[cod] = { codigo: cod, nome, total: 0 };
      despesasAgg[cod].total += des;
    }
  });

  if (!despesasCcExcluidos?.includes('55') && totalDieselAPagarFiltrado > 0) {
    despesasAgg['55'] = { codigo: '55', nome: 'DIESEL CAVALO', total: totalDieselAPagarFiltrado };
  }

  const receitasList = Object.values(receitasAgg).sort((a, b) => Number(a.codigo) - Number(b.codigo));
  const despesasList = Object.values(despesasAgg).sort((a, b) => Number(a.codigo) - Number(b.codigo));

  return (
    <div style={{
      padding: 20,
      border: `1px solid ${COLORS.border}`,
      borderRadius: 12,
      background: COLORS.bgCard,
      boxShadow: COLORS.shadow,
      display: 'flex',
      flexDirection: 'column',
      height: 'auto',
      minHeight: 0
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
        <TrendingUp size={16} color={COLORS.textSecondary} />
        <span style={{ fontSize: 14, fontWeight: 600, color: COLORS.textPrimary }}>Resultado + Custo de Capital</span>
      </div>

      <div style={{ display: 'flex', flex: 1 }}>
        {/* RECEITAS */}
        <div className="coluna-receitas" style={{ flex: 1, borderRight: `1px solid ${COLORS.border}` }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: COLORS.textSecondary, textTransform: 'uppercase', marginBottom: 16 }}>
            Receitas
          </div>
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: COLORS.textPrimary }}>Valor a Rec. (s/ ICMS)</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: COLORS.green }}>{fmt(totalReceberSicms)}</div>
          </div>
          <div className="lista-despesas" style={{ maxHeight: 300 }}>
            {receitasList.map(r => (
              <div key={r.codigo} className="lista-item">
                <span className="lista-item-nome" title={`Cód ${r.codigo} — ${r.nome}`}>&bull; Cód {r.codigo} &mdash; {r.nome}</span>
                <span className="lista-item-valor" style={{ color: COLORS.textPrimary }}>{fmt(r.total)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* DESPESAS */}
        <div className="coluna-despesas" style={{ flex: 1 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: COLORS.textSecondary, textTransform: 'uppercase' }}>
              Despesas
            </div>
            <button onClick={openDespesasModal} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
              <Settings size={12} color={COLORS.textSecondary} />
            </button>
          </div>
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: COLORS.textPrimary }}>Despesas CC / Desc.</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: COLORS.red }}>{fmt(totalDespesasCC)}</div>
          </div>
          <div className="lista-despesas" style={{ maxHeight: 300 }}>
            {despesasList.map(d => (
              <div key={d.codigo} className="lista-item">
                <span className="lista-item-nome" title={`Cód ${d.codigo} — ${d.nome}`}>&bull; Cód {d.codigo} &mdash; {d.nome}</span>
                <span className="lista-item-valor" style={{ color: COLORS.red }}>{fmt(d.total)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 2 KPI CARDS */}
      <div style={{ display: 'flex', gap: 16, marginTop: 16 }}>
        <div style={{ flex: 1, padding: 16, border: `1px solid ${COLORS.border}`, borderRadius: 8, background: COLORS.bgSubtle }}>
          <div style={{ fontSize: 11, fontWeight: 500, color: COLORS.textSecondary, textTransform: 'uppercase' }}>Receitas CC (Cod 6)</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: COLORS.green, marginTop: 4 }}>{fmt(totalReceitasCod6)}</div>
        </div>
        <div style={{ flex: 1, padding: 16, border: `1px solid ${COLORS.border}`, borderRadius: 8, background: COLORS.bgSubtle }}>
          <div style={{ fontSize: 11, fontWeight: 500, color: COLORS.textSecondary, textTransform: 'uppercase' }}>Custo de Capital</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: COLORS.red, marginTop: 4 }}>-{fmt(Math.abs(custoCapitalPeriodo))}</div>
        </div>
      </div>

      <div style={{ borderTop: `1px dashed ${COLORS.border}`, marginTop: 16, paddingTop: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 11, fontWeight: 600, color: COLORS.textPrimary, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Total Res. + Custo Capital
        </span>
        <span style={{ fontSize: 22, fontWeight: 700, color: COLORS.textPrimary }}>
          {fmt(resultadoComCusto)}
        </span>
      </div>
    </div>
  );
}

function TravaCard({ travaZero, isTravaOk }) {
  const bg = isTravaOk ? '#f0fdf4' : '#fef2f2';
  const border = isTravaOk ? '#bbf7d0' : '#fecaca';
  const color = isTravaOk ? COLORS.green : COLORS.red;
  const title = isTravaOk ? 'Trava Operacional' : 'Atenção: Trava não fechou';
  const label = isTravaOk ? 'RECONCILIAÇÃO CONCLUÍDA' : 'VERIFICAR LANÇAMENTOS';
  const sub = isTravaOk
    ? 'Diferença – Outras Entradas – Empréstimo FCO'
    : 'Verifique lançamentos ausentes ou com valores incorretos';

  return (
    <div style={{
      background: bg,
      border: `1px solid ${border}`,
      borderRadius: 12,
      padding: '20px 24px',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        {isTravaOk ? <CheckCircle2 size={20} color={color} /> : <AlertTriangle size={20} color={color} />}
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: 16, fontWeight: 600, color: color }}>{title}</span>
          <span style={{ fontSize: 12, fontWeight: 400, color: COLORS.textSecondary, marginTop: 2 }}>{sub}</span>
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
        <span style={{ fontSize: 22, fontWeight: 700, color: color }}>{fmt(travaZero)}</span>
        <span style={{ fontSize: 10, fontWeight: 500, color: color, textTransform: 'uppercase', letterSpacing: '0.05em', marginTop: 2 }}>
          {label}
        </span>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// Modal Despesas CC
// ─────────────────────────────────────────────
function DespesasModal({
  allExpenseCodes, tempDespesasExcluidas, tempIncluiCustoCapital,
  custoCapitalPeriodo, toggleDespesaExcluida, setTempIncluiCustoCapital,
  onSave, onClose,
}) {
  return (
    <div className="modal-overlay">
      <div className="modal-content animate-zoom-in" style={{ maxWidth: 520, borderRadius: 12, padding: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h2 style={{ fontSize: 18, fontWeight: 600, color: COLORS.textPrimary, margin: 0 }}>Configurar Despesas CC</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex' }}>
            <X size={20} color={COLORS.textSecondary} />
          </button>
        </div>
        
        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 11, fontWeight: 500, color: COLORS.textSecondary, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ flex: 1, height: 1, background: COLORS.border }} />
            Seção 1 — Códigos da Conta Corrente
            <span style={{ flex: 1, height: 1, background: COLORS.border }} />
          </div>
          <div style={{ maxHeight: 300, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
            {allExpenseCodes.map(c => {
              const codStr = String(c.codigo);
              const isChecked = !tempDespesasExcluidas.includes(codStr);
              return (
                <label key={c.codigo} style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '12px 16px', background: COLORS.bgSubtle,
                  border: `1px solid ${isChecked ? COLORS.border : '#fecaca'}`,
                  borderRadius: 8, cursor: 'pointer', opacity: isChecked ? 1 : 0.6, transition: 'all 0.15s',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <input type="checkbox" checked={isChecked} onChange={() => toggleDespesaExcluida(c.codigo)}
                      style={{ width: 16, height: 16, accentColor: COLORS.blue, cursor: 'pointer' }} />
                    <div style={{ fontWeight: 500, fontSize: 14, color: COLORS.textPrimary }}>Cód {c.codigo} — {c.nome || 'Sem nome'}</div>
                  </div>
                  <div style={{ fontWeight: 600, fontSize: 14, color: COLORS.red }}>
                    {fmt(c.total)}
                  </div>
                </label>
              );
            })}
            {allExpenseCodes.length === 0 && (
              <div style={{ padding: 16, textAlign: 'center', color: COLORS.textMuted, fontSize: 14 }}>
                Nenhuma despesa lançada na Conta Corrente.
              </div>
            )}
          </div>
        </div>

        <div>
          <div style={{ fontSize: 11, fontWeight: 500, color: COLORS.textSecondary, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ flex: 1, height: 1, background: COLORS.border }} />
            Seção 2 — Outras Fontes
            <span style={{ flex: 1, height: 1, background: COLORS.border }} />
          </div>
          <label style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '12px 16px', background: COLORS.bgSubtle,
            border: `1px solid ${tempIncluiCustoCapital ? COLORS.blue : COLORS.border}`,
            borderRadius: 8, cursor: 'pointer', transition: 'all 0.15s',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <input type="checkbox" checked={tempIncluiCustoCapital} onChange={() => setTempIncluiCustoCapital(v => !v)}
                style={{ width: 16, height: 16, accentColor: COLORS.blue, cursor: 'pointer' }} />
              <div>
                <div style={{ fontWeight: 500, fontSize: 14, color: COLORS.textPrimary }}>Custo de Capital</div>
                <div style={{ fontSize: 12, fontWeight: 400, color: COLORS.textSecondary, marginTop: 2 }}>Desmarcado por padrão — fica separado no Bloco 3</div>
              </div>
            </div>
            <div style={{ fontWeight: 600, fontSize: 14, color: COLORS.red }}>
              {fmt(Math.abs(custoCapitalPeriodo))}
            </div>
          </label>
        </div>
        
        <div style={{ marginTop: 24, display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
          <button className="btn btn-secondary" onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" onClick={onSave}>Salvar Configuração</button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// Main Dashboard
// ─────────────────────────────────────────────
export default function Dashboard() {
  const {
    data,
    isLoading,
    periodoSelecionado,
    setPeriodoSelecionado,
    periodosDisponiveis,
    updateCaixaInicial,
    updateDespesasCcExcluidos,
    updateDespesasCcIncluiCustoCapital,
  } = useDashboard();

  const [isModalDespesasOpen, setIsModalDespesasOpen] = useState(false);
  const [tempDespesasExcluidas, setTempDespesasExcluidas] = useState([]);
  const [tempIncluiCustoCapital, setTempIncluiCustoCapital] = useState(false);
  
  const [isEditingCaixa, setIsEditingCaixa] = useState(false);
  const [caixaInput, setCaixaInput] = useState(0);

  // ── must be before early return ──
  const totalDieselAPagarUnfiltered = useMemo(() =>
    data.diesel.reduce((acc, r) => acc + (Number(r.valor_a_pagar) || 0), 0),
    [data.diesel]);

  const allExpenseCodes = useMemo(() => {
    const map = {};
    data.contaCorrente.forEach(r => {
      const cod = r.plano_conta?.codigo;
      const nome = r.plano_conta?.nome;
      if (cod && Number(r.despesas) !== 0) {
        if (!map[cod]) map[cod] = { codigo: cod, nome: nome || '', total: 0 };
        if (String(cod) !== '55') map[cod].total += Number(r.despesas);
      }
    });
    if (map['55']) map['55'].total = totalDieselAPagarUnfiltered;
    else if (totalDieselAPagarUnfiltered > 0)
      map['55'] = { codigo: '55', nome: 'DIESEL CAVALO', total: totalDieselAPagarUnfiltered };
    return Object.values(map).sort((a, b) => Number(a.codigo) - Number(b.codigo));
  }, [data.contaCorrente, totalDieselAPagarUnfiltered]);

  if (isLoading && data.contaCorrente.length === 0) {
    return <div className="loading-screen"><div className="spinner spinner-lg" /></div>;
  }

  // ── Period filter ──
  const checkPeriodo = (dateStr) => {
    if (periodoSelecionado === 'all') return true;
    if (!dateStr) return false;
    const d = new Date(dateStr);
    if (isNaN(d)) return false;
    const month = String(d.getUTCMonth() + 1).padStart(2, '0');
    const year = d.getUTCFullYear();
    return `${month}/${year}` === periodoSelecionado;
  };

  // ── BLOCO 1 — Saldos (sem filtro) ──
  const ultimoCC = data.contaCorrente.length > 0 ? data.contaCorrente[0].saldo : 0;
  const ultimoCaixa = (() => {
    if (data.caixa.length === 0) return 0;
    const dataRecente = data.caixa[0].data;
    const mesmaDia = data.caixa.filter(r => r.data === dataRecente);
    return Math.max(...mesmaDia.map(r => Number(r.saldo) || 0));
  })();
  const saldoReceber = data.contasReceber.filter(r => !r.conciliado).reduce((a, r) => a + (Number(r.saldo) || 0), 0);
  const saldoDiesel = data.diesel
    .filter(r => !r.conciliado && (Number(r.valor_a_pagar) - Number(r.valor_pago || 0)) > 0.01)
    .reduce((a, r) => a + (Number(r.valor_a_pagar) - Number(r.valor_pago || 0)), 0);


  // ── BLOCO 2 — Geração de Caixa ──
  const geracaoCaixa = ultimoCC + ultimoCaixa + saldoReceber - saldoDiesel - data.caixaInicial;

  // ── BLOCO 3 — Resultado ──
  const crFiltrado = data.contasReceber.filter(r => checkPeriodo(r.data_recebimento || r.data));
  const ccFiltrado = data.contaCorrente.filter(r => checkPeriodo(r.data));
  const capFiltrado = data.custoCapital.filter(r => checkPeriodo(r.data_aporte));

  const totalReceberSicms = crFiltrado.reduce((a, r) => a + (Number(r.valor_receber_sicms) || 0), 0);
  const totalReceitasCod6 = ccFiltrado.filter(r => r.plano_conta?.codigo === '6').reduce((a, r) => a + (Number(r.receitas) || 0), 0);
  const totalDescAcresc = crFiltrado.reduce((a, r) => a + (Number(r.desc_acresc) || 0), 0);
  const custoCapitalPeriodo = capFiltrado.reduce((a, r) => a + (Number(r.custo_capital) || 0), 0);
  const incluiCustoCapital = data.despesasCcIncluiCustoCapital === true;

  const dieselFiltrado = data.diesel.filter(r => checkPeriodo(r.data));
  const totalDieselAPagarFiltrado = dieselFiltrado.reduce((a, r) => a + (Number(r.valor_a_pagar) || 0), 0);

  const despesasCCBase = ccFiltrado
    .filter(r => !data.despesasCcExcluidos?.includes(String(r.plano_conta?.codigo)))
    .reduce((acc, r) => {
      if (String(r.plano_conta?.codigo) === '55') return acc;
      return acc + (Number(r.despesas) || 0);
    }, 0) + (!data.despesasCcExcluidos?.includes('55') ? totalDieselAPagarFiltrado : 0);

  const totalDespesasCC = despesasCCBase + (incluiCustoCapital ? Math.abs(custoCapitalPeriodo) : 0);
  const resultado = totalReceberSicms + totalReceitasCod6 + totalDescAcresc - totalDespesasCC;
  const resultadoComCusto = resultado + Math.abs(custoCapitalPeriodo);

  // ── BLOCOS 4 / 5 / 6 / 7 ──
  const diferenca = geracaoCaixa - resultadoComCusto;
  const receitasCod5 = ccFiltrado.filter(r => r.plano_conta?.codigo === '5').reduce((a, r) => a + (Number(r.receitas) || 0), 0);
  const receitasCod7 = ccFiltrado.filter(r => r.plano_conta?.codigo === '7').reduce((a, r) => a + (Number(r.receitas) || 0), 0);
  const receitasCod8 = ccFiltrado.filter(r => r.plano_conta?.codigo === '8').reduce((a, r) => a + (Number(r.receitas) || 0), 0);
  const outrasEntradas = receitasCod5 + receitasCod7 + receitasCod8;
  const emprestimoFco = ccFiltrado.filter(r => r.plano_conta?.codigo === '9').reduce((a, r) => a + (Number(r.receitas) || 0), 0);
  const travaZero = diferenca - outrasEntradas - emprestimoFco;
  const isTravaOk = Math.abs(travaZero) < 1.00;

  // ── Modal handlers ──
  const openDespesasModal = () => {
    setTempDespesasExcluidas([...(data.despesasCcExcluidos || [])]);
    setTempIncluiCustoCapital(data.despesasCcIncluiCustoCapital === true);
    setIsModalDespesasOpen(true);
  };
  const handleSaveDespesasConfig = async () => {
    await Promise.all([
      updateDespesasCcExcluidos(tempDespesasExcluidas),
      updateDespesasCcIncluiCustoCapital(tempIncluiCustoCapital),
    ]);
    setIsModalDespesasOpen(false);
  };
  const toggleDespesaExcluida = (cod) => {
    const s = String(cod);
    setTempDespesasExcluidas(prev =>
      prev.includes(s) ? prev.filter(c => c !== s) : [...prev, s]
    );
  };

  return (
    <div style={{ padding: '24px 32px', width: '100%', maxWidth: '100%', display: 'flex', flexDirection: 'column', gap: 20 }}>
      <style>{`
        .lista-despesas {
          overflow-y: auto;
          scrollbar-width: none;
        }
        .lista-despesas::-webkit-scrollbar {
          width: 4px;
        }
        .lista-despesas::-webkit-scrollbar-thumb {
          background: transparent;
          border-radius: 4px;
        }
        .lista-despesas:hover::-webkit-scrollbar-thumb {
          background: #d4d4d8;
        }
        .lista-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 6px 8px;
          border-radius: 4px;
          font-size: 12px;
        }
        .lista-item:nth-child(even) { background: #fafafa; }
        .lista-item:nth-child(odd) { background: #ffffff; }
        .lista-item:hover { background: #f4f4f5; transition: background 0.15s; }
        .lista-item-nome {
          color: #71717a;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          max-width: 60%;
        }
        .lista-item-valor {
          font-weight: 500;
          white-space: nowrap;
          margin-left: 8px;
        }
        .coluna-receitas, .coluna-despesas {
          padding: 0 12px;
        }
      `}</style>
      {/* HEADER DO DASHBOARD */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: COLORS.textPrimary, margin: 0 }}>Dashboard</h1>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8,
          background: COLORS.bgCard, border: `1px solid ${COLORS.border}`,
          borderRadius: 8, padding: '8px 12px',
        }}>
          <Calendar size={14} color={COLORS.textPrimary} />
          <select
            value={periodoSelecionado}
            onChange={e => setPeriodoSelecionado(e.target.value)}
            style={{
              border: 'none', outline: 'none', fontSize: 14,
              fontWeight: 400, color: COLORS.textPrimary, background: 'transparent', cursor: 'pointer',
            }}
          >
            <option value="all">Todos os Períodos</option>
            {periodosDisponiveis.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
      </div>

      {/* BLOCO 1 — 4 KPI cards em grid 4 colunas */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
        <KpiCard label="Conta Corrente" value={ultimoCC} icon={<Landmark size={16} />} color={COLORS.blue} />
        <KpiCard label="Caixa" value={ultimoCaixa} icon={<Wallet size={16} />} color={COLORS.blue} />
        <KpiCard label="Contas a Receber" value={saldoReceber} icon={<ArrowDownCircle size={16} color={COLORS.green} />} color={COLORS.green} iconColor={COLORS.green} />
        <KpiCard label="Diesel a Pagar" value={saldoDiesel} icon={<Fuel size={16} color={COLORS.red} />} color={COLORS.red} iconColor={COLORS.red} />
      </div>

      {/* BLOCO 7 — Trava Operacional */}
      <TravaCard travaZero={travaZero} isTravaOk={isTravaOk} />

      {/* BLOCO 2 e 3 — grid 2 colunas */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 16, alignItems: 'stretch' }}>
        <GeracaoCaixaCard
          ultimoCC={ultimoCC}
          ultimoCaixa={ultimoCaixa}
          saldoReceber={saldoReceber}
          saldoDiesel={saldoDiesel}
          caixaInicial={data.caixaInicial}
          total={geracaoCaixa}
          isEditingCaixa={isEditingCaixa}
          setIsEditingCaixa={setIsEditingCaixa}
          caixaInput={caixaInput}
          setCaixaInput={setCaixaInput}
          updateCaixaInicial={updateCaixaInicial}
        />
        <ResultadoCard
          totalReceberSicms={totalReceberSicms}
          totalReceitasCod6={totalReceitasCod6}
          totalDespesasCC={totalDespesasCC}
          custoCapitalPeriodo={custoCapitalPeriodo}
          resultado={resultado}
          resultadoComCusto={resultadoComCusto}
          openDespesasModal={openDespesasModal}
          ccFiltrado={ccFiltrado}
          totalDieselAPagarFiltrado={totalDieselAPagarFiltrado}
          despesasCcExcluidos={data.despesasCcExcluidos}
        />
      </div>

      {/* BLOCO 4, 5, 6 — grid 3 colunas */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
        <SmallKpiCard label="Diferença" value={diferenca} subtitle="Ger. Caixa − Res.+Custo" valueColor={COLORS.textPrimary} />
        <SmallKpiCard label="Outras Entradas" value={outrasEntradas} subtitle="Receitas Cod 5, 7, 8" valueColor={COLORS.green} />
        <SmallKpiCard label="Empréstimo FCO" value={emprestimoFco} subtitle="Receitas Cod 9" valueColor={COLORS.blue} />
      </div>

      {/* Modal Despesas CC */}
      {isModalDespesasOpen && (
        <DespesasModal
          allExpenseCodes={allExpenseCodes}
          tempDespesasExcluidas={tempDespesasExcluidas}
          tempIncluiCustoCapital={tempIncluiCustoCapital}
          custoCapitalPeriodo={custoCapitalPeriodo}
          toggleDespesaExcluida={toggleDespesaExcluida}
          setTempIncluiCustoCapital={setTempIncluiCustoCapital}
          onSave={handleSaveDespesasConfig}
          onClose={() => setIsModalDespesasOpen(false)}
        />
      )}
    </div>
  );
}
