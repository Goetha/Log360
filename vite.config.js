import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { createClient } from '@supabase/supabase-js'
import 'dotenv/config'

const supabaseUrl = process.env.VITE_SUPABASE_URL
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY

const cc76Plugin = {
  name: 'cc76-fix',
  configureServer(server) {
    server.middlewares.use(async (req, res, next) => {
      if (req.url === '/api/cc76-dump') {
        const sb = createClient(supabaseUrl, supabaseKey)
        const { data, error } = await sb
          .from('lancamentos_conta_corrente')
          .select('id, data, despesas, historico, created_at, plano_conta:plano_contas(codigo, nome)')
          .order('data', { ascending: false })
        const rows76 = (data || []).filter(r => String(r.plano_conta?.codigo) === '76')
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({ rows: rows76, total: rows76.reduce((s,r)=>s+Number(r.despesas||0),0), error: error?.message }))
        return
      }
      if (req.url?.startsWith('/api/cc76-delete?id=')) {
        const id = new URL(req.url, 'http://localhost').searchParams.get('id')
        const sb = createClient(supabaseUrl, supabaseKey)
        const { error } = await sb.from('lancamentos_conta_corrente').delete().eq('id', id)
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({ deleted: id, error: error?.message }))
        return
      }
      next()
    })
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), cc76Plugin],
})
