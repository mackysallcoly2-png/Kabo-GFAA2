import react from '@vitejs/plugin-react'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { defineConfig, loadEnv, type Plugin, type ViteDevServer } from 'vite'

/**
 * En développement (npm run dev), sert /api/generer avec le même code que la
 * fonction Vercel. Les clés sont lues dans web/.env.local (jamais envoyées au navigateur).
 */
function apiLocale(env: Record<string, string>): Plugin {
  return {
    name: 'kabo-api-locale',
    configureServer(server: ViteDevServer) {
      server.middlewares.use('/api/generer', (req: IncomingMessage, res: ServerResponse) => {
        void (async () => {
          try {
            const mod = (await server.ssrLoadModule('/api/generer.ts')) as typeof import('./api/generer.ts')
            const fusion = { ...process.env, ...env }
            let reponse: Response
            if (req.method === 'GET') {
              const dispo = mod.fournisseursDisponibles(fusion)
              reponse = Response.json({ fournisseurs: dispo, codeRequis: !!fusion.KABO_CODE_ACCES?.trim() })
            } else if (req.method === 'POST') {
              const morceaux: Buffer[] = []
              for await (const m of req) morceaux.push(m as Buffer)
              const requete = new Request('http://localhost/api/generer', {
                method: 'POST',
                headers: req.headers as Record<string, string>,
                body: Buffer.concat(morceaux),
              })
              reponse = await mod.traiterGeneration(requete, fusion)
            } else {
              reponse = mod.OPTIONS()
            }
            res.statusCode = reponse.status
            reponse.headers.forEach((valeur, cle) => res.setHeader(cle, valeur))
            res.end(await reponse.text())
          } catch (err) {
            server.config.logger.error(String(err))
            res.statusCode = 500
            res.setHeader('content-type', 'application/json')
            res.end(JSON.stringify({ erreur: 'Erreur du serveur de développement.' }))
          }
        })()
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), apiLocale(loadEnv(mode, process.cwd(), ''))],
}))
