import { aiService } from './ai-planner.js'
const allowedPaths = new Set(['/v3/log/init', '/v3/config/security', '/v3/config/jsconfig', '/v3/config/district', '/v3/place/text', '/v3/place/detail', '/v3/direction/driving', '/v3/direction/walking', '/v5/direction/driving', '/v5/direction/walking'])

const json = (value, status = 200) => Response.json(value, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } })

// The upstream host and credentials are server-owned, never supplied by callers.
export async function mapService(request, env, upstreamFetch = (input, init) => globalThis.fetch(input, init)) {
  const url = new URL(request.url)
  if (request.method !== 'GET') return json({ error: 'method_not_allowed' }, 405)
  const origin = request.headers.get('Origin')
  if ((origin && origin !== url.origin) || request.headers.get('Sec-Fetch-Site') === 'cross-site') return json({ error: 'origin_not_allowed' }, 403)
  if (!env.AMAP_KEY || !env.AMAP_SECURITY_JS_CODE) return json({ error: 'map_not_configured' }, 503)
  if (url.pathname === '/api/map-config') return json({ key: env.AMAP_KEY, serviceHost: `${url.origin}/_AMapService` })
  const path = url.pathname.slice('/_AMapService'.length)
  const isStyle = /^\/v4\/map\/styles(?:\/[a-zA-Z0-9_-]+)*$/.test(path)
  if (!allowedPaths.has(path) && !isStyle) return json({ error: 'path_not_allowed' }, 404)
  if (url.search.length > 4096) return json({ error: 'query_too_long' }, 400)
  const callback = url.searchParams.get('callback')
  if (callback && !/^[a-zA-Z_$][\w$]*(?:\.[a-zA-Z_$][\w$]*)*$/.test(callback)) return json({ error: 'invalid_callback' }, 400)
  const target = new URL(path, isStyle ? 'https://webapi.amap.com' : 'https://restapi.amap.com')
  target.search = url.search
  target.searchParams.set('key', env.AMAP_KEY)
  target.searchParams.set('jscode', env.AMAP_SECURITY_JS_CODE)
  try {
    // This Worker's compatibility date predates redirect:'error'. 'manual'
    // never follows a redirect; the status guard rejects every 3xx explicitly.
    const response = await upstreamFetch(target, { method: 'GET', redirect: 'manual', signal: AbortSignal.timeout(15_000), headers: { Referer: `${url.origin}/` } })
    if (response.status >= 300 && response.status < 400) return json({ error: 'map_upstream_redirect_rejected' }, 502)
    if (!response.ok) { console.warn('map upstream HTTP', response.status, path); return json({ error: 'map_service_unavailable' }, 502) }
    return new Response(response.body, { status: 200, headers: {
      // JS API plugins use JSONP. AMap sometimes labels JSONP as JSON or octet-
      // stream; normalize it so browsers honoring nosniff can execute callbacks.
      'Content-Type': callback ? 'application/javascript; charset=utf-8' : response.headers.get('Content-Type') ?? 'application/json; charset=utf-8',
      'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff',
    } })
  } catch (error) {
    const reason=/illegal invocation/i.test(error.message)?'binding':/redirect/i.test(error.message)?'redirect':/timeout|abort/i.test(error.message)?'timeout':'network'
    console.warn('map upstream unavailable', error.name, reason, path)
    return json({ error: 'map_service_unavailable' }, 502)
  }
}

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname
    if (path === '/api/ai-plan' || path === '/api/ai-plan/config') return aiService(request, env)
    if (path === '/api/map-config' || path.startsWith('/_AMapService/')) return mapService(request, env)
    return serveApplication(request, env.ASSETS)
  },
}

export async function serveApplication(request, assets) {
  const url=new URL(request.url)
  const response=await assets.fetch(request)
  if(response.status!==404||!['GET','HEAD'].includes(request.method))return response
  // Sites deployments can mount the asset binding at the client directory or
  // the archive root. Support both without treating missing images as HTML.
  const clientUrl=new URL(request.url);clientUrl.pathname='/client'+url.pathname
  const clientResponse=await assets.fetch(new Request(clientUrl,request))
  if(clientResponse.status!==404)return clientResponse
  const appRoute=/^\/(?:$|explore\/?$|plans\/?$|(?:city|province|attraction)\/[^/]+\/?$)/.test(url.pathname)
  if(!appRoute)return response
  // Cloudflare canonicalizes index.html to its directory with a redirect.
  // Fetch the directory directly so deep links receive HTML, not a 404.
  for(const path of ['/','/client/','/index.html','/client/index.html']) {
    const indexUrl=new URL(request.url);indexUrl.pathname=path;indexUrl.search=''
    const index=await assets.fetch(new Request(indexUrl,request))
    if(index.ok){const headers=new Headers(index.headers);headers.set('Cache-Control','no-cache');return new Response(index.body,{status:index.status,headers})}
  }
  return response
}
