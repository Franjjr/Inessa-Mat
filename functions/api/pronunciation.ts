// Cloudflare Pages Function (20-12-2026): the same handler Vercel used, with the Azure key from the project's secrets.
import { handler } from '../../api/pronunciation.ts'
interface Env { AZURE_SPEECH_KEY?: string; AZURE_SPEECH_REGION?: string }
export const onRequestPost = ({ request, env }: { request: Request; env: Env }) => handler(request, env)
