CREATE TABLE IF NOT EXISTS dashboard_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  empresa_id UUID NOT NULL REFERENCES empresas(id),
  chave TEXT NOT NULL,
  valor TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(empresa_id, chave)
);

ALTER TABLE dashboard_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_isolation" ON dashboard_config
  FOR ALL
  USING (empresa_id = (SELECT empresa_id FROM profiles WHERE id = auth.uid()))
  WITH CHECK (empresa_id = (SELECT empresa_id FROM profiles WHERE id = auth.uid()));
