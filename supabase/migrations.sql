-- ============================================
-- Log360 — Migrations
-- Sistema de gestão financeira e operacional
-- ============================================

-- 1. Tabela de empresas (multi-tenant)
CREATE TABLE IF NOT EXISTS empresas (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome       TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Tabela de perfis (vinculada ao auth.users)
CREATE TABLE IF NOT EXISTS profiles (
  id         UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  empresa_id UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
  nome       TEXT,
  email      TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuário vê próprio perfil" ON profiles
  FOR SELECT USING (id = auth.uid());

CREATE POLICY "Usuário atualiza próprio perfil" ON profiles
  FOR UPDATE USING (id = auth.uid());

-- 3. Plano de Contas
CREATE TABLE IF NOT EXISTS plano_contas (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
  codigo     TEXT NOT NULL,
  nome       TEXT NOT NULL,
  tipo       TEXT NOT NULL CHECK (tipo IN ('receita', 'despesa')),
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(empresa_id, codigo)
);

ALTER TABLE plano_contas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_isolation" ON plano_contas
  FOR ALL
  USING (empresa_id = (SELECT empresa_id FROM profiles WHERE id = auth.uid()))
  WITH CHECK (empresa_id = (SELECT empresa_id FROM profiles WHERE id = auth.uid()));

CREATE INDEX idx_plano_contas_empresa ON plano_contas(empresa_id);

-- 4. Contas Bancárias
CREATE TABLE IF NOT EXISTS contas_bancarias (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
  banco      TEXT NOT NULL,
  agencia    TEXT NOT NULL,
  conta      TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(empresa_id, banco, agencia, conta)
);

ALTER TABLE contas_bancarias ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_isolation" ON contas_bancarias
  FOR ALL
  USING (empresa_id = (SELECT empresa_id FROM profiles WHERE id = auth.uid()))
  WITH CHECK (empresa_id = (SELECT empresa_id FROM profiles WHERE id = auth.uid()));

CREATE INDEX idx_contas_bancarias_empresa ON contas_bancarias(empresa_id);

-- 5. Parceiros
CREATE TABLE IF NOT EXISTS parceiros (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
  nome       TEXT NOT NULL,
  tipo       TEXT NOT NULL CHECK (tipo IN ('fornecedor', 'cliente')),
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE parceiros ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_isolation" ON parceiros
  FOR ALL
  USING (empresa_id = (SELECT empresa_id FROM profiles WHERE id = auth.uid()))
  WITH CHECK (empresa_id = (SELECT empresa_id FROM profiles WHERE id = auth.uid()));

CREATE INDEX idx_parceiros_empresa ON parceiros(empresa_id);

-- 6. Operações
CREATE TABLE IF NOT EXISTS operacoes (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
  nome       TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(empresa_id, nome)
);

ALTER TABLE operacoes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_isolation" ON operacoes
  FOR ALL
  USING (empresa_id = (SELECT empresa_id FROM profiles WHERE id = auth.uid()))
  WITH CHECK (empresa_id = (SELECT empresa_id FROM profiles WHERE id = auth.uid()));

CREATE INDEX idx_operacoes_empresa ON operacoes(empresa_id);

-- 7. Veículos
CREATE TABLE IF NOT EXISTS veiculos (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id  UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
  placa       TEXT NOT NULL,
  tipo        TEXT NOT NULL CHECK (tipo IN ('cavalo', 'carreta')),
  carreta_id  UUID REFERENCES veiculos(id) ON DELETE SET NULL,
  operacao_id UUID REFERENCES operacoes(id) ON DELETE SET NULL,
  descricao   TEXT,
  created_at  TIMESTAMPTZ DEFAULT now(),
  UNIQUE(empresa_id, placa),
  CHECK (tipo = 'cavalo' OR carreta_id IS NULL)
);

ALTER TABLE veiculos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_isolation" ON veiculos
  FOR ALL
  USING (empresa_id = (SELECT empresa_id FROM profiles WHERE id = auth.uid()))
  WITH CHECK (empresa_id = (SELECT empresa_id FROM profiles WHERE id = auth.uid()));

CREATE INDEX idx_veiculos_empresa ON veiculos(empresa_id);
CREATE INDEX idx_veiculos_operacao ON veiculos(operacao_id);
CREATE INDEX idx_veiculos_carreta ON veiculos(carreta_id);

-- ============================================
-- 8. Lançamentos - Conta Corrente
-- ============================================
CREATE TABLE IF NOT EXISTS lancamentos_conta_corrente (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
  data       DATE NOT NULL,
  competencia TEXT,
  documento  TEXT,
  parceiro_id UUID REFERENCES parceiros(id) ON DELETE SET NULL,
  historico  TEXT,
  placa      TEXT,
  km         NUMERIC,
  quantidade NUMERIC,
  plano_conta_id UUID REFERENCES plano_contas(id) ON DELETE SET NULL,
  receitas   NUMERIC DEFAULT 0,
  despesas   NUMERIC DEFAULT 0,
  saldo      NUMERIC DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE lancamentos_conta_corrente ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant_isolation" ON lancamentos_conta_corrente FOR ALL USING (empresa_id = (SELECT empresa_id FROM profiles WHERE id = auth.uid())) WITH CHECK (empresa_id = (SELECT empresa_id FROM profiles WHERE id = auth.uid()));
CREATE INDEX idx_lcc_empresa ON lancamentos_conta_corrente(empresa_id);

-- ============================================
-- 9. Lançamentos - Caixa
-- ============================================
CREATE TABLE IF NOT EXISTS lancamentos_caixa (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
  data       DATE NOT NULL,
  competencia TEXT,
  documento  TEXT,
  parceiro_id UUID REFERENCES parceiros(id) ON DELETE SET NULL,
  historico  TEXT,
  placa      TEXT,
  km         NUMERIC,
  quantidade NUMERIC,
  plano_conta_id UUID REFERENCES plano_contas(id) ON DELETE SET NULL,
  receitas   NUMERIC DEFAULT 0,
  despesas   NUMERIC DEFAULT 0,
  saldo      NUMERIC DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE lancamentos_caixa ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant_isolation" ON lancamentos_caixa FOR ALL USING (empresa_id = (SELECT empresa_id FROM profiles WHERE id = auth.uid())) WITH CHECK (empresa_id = (SELECT empresa_id FROM profiles WHERE id = auth.uid()));
CREATE INDEX idx_lcx_empresa ON lancamentos_caixa(empresa_id);

-- ============================================
-- 10. Lançamentos - Diesel a Pagar
-- ============================================
CREATE TABLE IF NOT EXISTS lancamentos_diesel (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id     UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
  data_emissao   DATE NOT NULL,
  data_pagamento DATE,
  documento      TEXT,
  fornecedor_id  UUID REFERENCES parceiros(id) ON DELETE SET NULL,
  observacao     TEXT,
  placa          TEXT,
  km             NUMERIC,
  quantidade     NUMERIC,
  valor_a_pagar  NUMERIC DEFAULT 0,
  valor_unitario NUMERIC DEFAULT 0,
  negociacao     TEXT,
  media_consumo  NUMERIC,
  valor_pago     NUMERIC DEFAULT 0,
  desconto       NUMERIC DEFAULT 0,
  saldo          NUMERIC DEFAULT 0,
  data_vencimento DATE,
  conciliado     BOOLEAN DEFAULT FALSE,
  plano_conta_id UUID REFERENCES plano_contas(id) ON DELETE SET NULL,
  created_at     TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE lancamentos_diesel ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant_isolation" ON lancamentos_diesel FOR ALL USING (empresa_id = (SELECT empresa_id FROM profiles WHERE id = auth.uid())) WITH CHECK (empresa_id = (SELECT empresa_id FROM profiles WHERE id = auth.uid()));
CREATE INDEX idx_ldiesel_empresa ON lancamentos_diesel(empresa_id);

-- ============================================
-- 11. Lançamentos - Contas a Receber
-- ============================================
CREATE TABLE IF NOT EXISTS lancamentos_contas_receber (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id          UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
  data                DATE NOT NULL,
  doc_magna           TEXT,
  doc_riolog          TEXT,
  pagador_id          UUID REFERENCES parceiros(id) ON DELETE SET NULL,
  cliente_id          UUID REFERENCES parceiros(id) ON DELETE SET NULL,
  placa               TEXT,
  origem              TEXT,
  destino             TEXT,
  peso                NUMERIC,
  temperatura         NUMERIC,
  km                  NUMERIC,
  meta_consumo        NUMERIC,
  litros_meta         NUMERIC,
  data_agenda         TIMESTAMPTZ,
  data_chegada        TIMESTAMPTZ,
  data_descarga       TIMESTAMPTZ,
  data_vencimento     DATE,
  valor_icms          NUMERIC DEFAULT 0,
  valor_seguro        NUMERIC DEFAULT 0,
  valor_receber_sicms NUMERIC DEFAULT 0,
  valor_recebido      NUMERIC DEFAULT 0,
  descontos_acrescimos NUMERIC DEFAULT 0,
  saldo               NUMERIC DEFAULT 0,
  data_recebimento    DATE,
  conciliado          BOOLEAN DEFAULT FALSE,
  plano_conta_id      UUID REFERENCES plano_contas(id) ON DELETE SET NULL,
  created_at          TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE lancamentos_contas_receber ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant_isolation" ON lancamentos_contas_receber FOR ALL USING (empresa_id = (SELECT empresa_id FROM profiles WHERE id = auth.uid())) WITH CHECK (empresa_id = (SELECT empresa_id FROM profiles WHERE id = auth.uid()));
CREATE INDEX idx_lcr_empresa ON lancamentos_contas_receber(empresa_id);

-- ============================================
-- 12. Lançamentos - Salário
-- ============================================
CREATE TABLE IF NOT EXISTS lancamentos_salario (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id     UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
  data           DATE NOT NULL,
  placa          TEXT,
  favorecido_id  UUID REFERENCES parceiros(id) ON DELETE SET NULL,
  historico      TEXT,
  valor          NUMERIC DEFAULT 0,
  conciliado     BOOLEAN DEFAULT FALSE,
  plano_conta_id UUID REFERENCES plano_contas(id) ON DELETE SET NULL,
  created_at     TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE lancamentos_salario ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant_isolation" ON lancamentos_salario FOR ALL USING (empresa_id = (SELECT empresa_id FROM profiles WHERE id = auth.uid())) WITH CHECK (empresa_id = (SELECT empresa_id FROM profiles WHERE id = auth.uid()));
CREATE INDEX idx_lsal_empresa ON lancamentos_salario(empresa_id);

-- ============================================
-- 13. Lançamentos - Manutenção
-- ============================================
CREATE TABLE IF NOT EXISTS lancamentos_manutencao (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id     UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
  data           DATE NOT NULL,
  competencia    TEXT,
  documento      TEXT,
  parceiro_id    UUID REFERENCES parceiros(id) ON DELETE SET NULL,
  historico      TEXT,
  placa          TEXT,
  km             NUMERIC,
  quantidade     NUMERIC,
  plano_conta_id UUID REFERENCES plano_contas(id) ON DELETE SET NULL,
  receitas       NUMERIC DEFAULT 0,
  despesas       NUMERIC DEFAULT 0,
  conciliado     BOOLEAN DEFAULT FALSE,
  created_at     TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE lancamentos_manutencao ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant_isolation" ON lancamentos_manutencao FOR ALL USING (empresa_id = (SELECT empresa_id FROM profiles WHERE id = auth.uid())) WITH CHECK (empresa_id = (SELECT empresa_id FROM profiles WHERE id = auth.uid()));
CREATE INDEX idx_lman_empresa ON lancamentos_manutencao(empresa_id);

-- ============================================
-- 14. Lançamentos - Pedágio
-- ============================================
CREATE TABLE IF NOT EXISTS lancamentos_pedagio (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id     UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
  data           DATE NOT NULL,
  competencia    TEXT,
  documento      TEXT,
  parceiro_id    UUID REFERENCES parceiros(id) ON DELETE SET NULL,
  historico      TEXT,
  placa          TEXT,
  km             NUMERIC,
  quantidade     NUMERIC,
  plano_conta_id UUID REFERENCES plano_contas(id) ON DELETE SET NULL,
  receitas       NUMERIC DEFAULT 0,
  despesas       NUMERIC DEFAULT 0,
  conciliado     BOOLEAN DEFAULT FALSE,
  created_at     TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE lancamentos_pedagio ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant_isolation" ON lancamentos_pedagio FOR ALL USING (empresa_id = (SELECT empresa_id FROM profiles WHERE id = auth.uid())) WITH CHECK (empresa_id = (SELECT empresa_id FROM profiles WHERE id = auth.uid()));
CREATE INDEX idx_lped_empresa ON lancamentos_pedagio(empresa_id);

-- ============================================
-- 15. Lançamentos - Custo de Capital
-- ============================================
CREATE TABLE IF NOT EXISTS lancamentos_custo_capital (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id      UUID NOT NULL REFERENCES empresas(id) ON DELETE CASCADE,
  data_aporte     DATE NOT NULL,
  historico       TEXT,
  valor_aporte    NUMERIC DEFAULT 0,
  periodo_meses   NUMERIC DEFAULT 0,
  custo_capital   NUMERIC DEFAULT 0,
  conciliado      BOOLEAN DEFAULT FALSE,
  created_at      TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE lancamentos_custo_capital ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant_isolation" ON lancamentos_custo_capital FOR ALL USING (empresa_id = (SELECT empresa_id FROM profiles WHERE id = auth.uid())) WITH CHECK (empresa_id = (SELECT empresa_id FROM profiles WHERE id = auth.uid()));
CREATE INDEX idx_lccap_empresa ON lancamentos_custo_capital(empresa_id);

-- ============================================
-- Empresa default para desenvolvimento
-- ============================================
INSERT INTO empresas (id, nome) VALUES
  ('a0000000-0000-0000-0000-000000000001', 'RioLog')
ON CONFLICT DO NOTHING;

-- ============================================
-- Trigger: criar perfil automaticamente ao registrar usuário
-- ============================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, empresa_id, nome, email)
  VALUES (
    NEW.id,
    'a0000000-0000-0000-0000-000000000001',  -- empresa default RioLog
    COALESCE(NEW.raw_user_meta_data->>'nome', ''),
    NEW.email
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================
-- 8. Criar perfis para usuários já existentes (para desenvolvimento)
-- ============================================
INSERT INTO public.profiles (id, empresa_id, nome, email)
SELECT 
  id, 
  'a0000000-0000-0000-0000-000000000001'::uuid, 
  COALESCE(raw_user_meta_data->>'nome', 'Usuário Log360'), 
  email
FROM auth.users
ON CONFLICT (id) DO NOTHING;

