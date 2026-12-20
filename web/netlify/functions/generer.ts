/**
 * Fonction Netlify : même code que la fonction Vercel (web/api/generer.ts),
 * servie à la même adresse /api/generer.
 *
 * Variables d'environnement à définir sur Netlify (Site configuration → Environment variables) :
 *   GEMINI_API_KEY et/ou ANTHROPIC_API_KEY, et facultativement GEMINI_MODEL, ANTHROPIC_MODEL, KABO_CODE_ACCES.
 */
import { GET, OPTIONS, traiterGeneration } from '../../api/generer.ts'

export default async (requete: Request): Promise<Response> => {
  if (requete.method === 'GET') return GET()
  if (requete.method === 'OPTIONS') return OPTIONS()
  if (requete.method !== 'POST') return new Response(null, { status: 405 })
  return traiterGeneration(requete, process.env)
}

export const config = { path: '/api/generer' }
