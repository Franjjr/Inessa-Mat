/* Integrator-owned. Counts visits to the pages adults read (welcome, login, sign-up, privacy) with Umami, without cookies, on our own
   server in Madrid (23-12-2026). Never in the children's area nor in the family panel: neither the visit nor the address is
   sent there, and the script is not even loaded until a counted page opens. */
import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

const SCRIPT = 'https://visitas.carreterasyhospitales.com/script.js'
const WEBSITE = '11d7c93b-9aa2-43ab-b5ec-1039f79cbe2e'
/** Exact paths. Anything else is not counted. */
export const COUNTED = new Set(['/welcome', '/login', '/signup', '/legal/privacidad'])

type Payload = Record<string, unknown>
interface Umami { track: (build: (props: Payload) => Payload) => unknown }
let loading: Promise<Umami | null> | null = null

function load(): Promise<Umami | null> {
  loading ??= new Promise((resolve) => {
    const el = document.createElement('script')
    el.src = SCRIPT
    el.async = true
    el.dataset.websiteId = WEBSITE
    el.dataset.domains = 'repasitos.es'
    el.dataset.doNotTrack = 'true'
    // Without this Umami would count every route on its own, the children's ones too.
    el.dataset.autoTrack = 'false'
    el.onload = () => resolve((window as unknown as { umami?: Umami }).umami ?? null)
    el.onerror = () => resolve(null)
    document.head.append(el)
  })
  return loading
}

export function VisitCounter() {
  const { pathname } = useLocation()
  useEffect(() => {
    const path = pathname.replace(/(.)\/$/, '$1')
    if (!import.meta.env.PROD || window.location.hostname !== 'repasitos.es' || !COUNTED.has(path)) return
    // Only the path: a reset or join link may carry a code in its parameters.
    void load().then((umami) => umami?.track((props) => ({ ...props, url: path, title: undefined })))
  }, [pathname])
  return null
}
