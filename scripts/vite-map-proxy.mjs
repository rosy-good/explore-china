import { loadEnvironment } from '../server/env.mjs'
import { aiService } from '../worker/ai-planner.js'
import { mapService } from '../worker/index.js'

// Dev uses the host's environment-aware network stack and the production handler.
export function mapPreviewProxy() {
  return {
    name: 'map-preview-proxy', apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = (req.url ?? '').split('?')[0]
        if (path !== '/api/map-config' && !path.startsWith('/_AMapService/') && path !== '/api/ai-plan' && path !== '/api/ai-plan/config') return next()
        try {
          const env = loadEnvironment()
          const headers = new Headers()
          for (const name of ['origin','sec-fetch-site','content-type','content-length']) if (typeof req.headers[name] === 'string') headers.set(name,req.headers[name])
          const chunks=[]; if(req.method==='POST')for await(const chunk of req){chunks.push(chunk);if(chunks.reduce((n,c)=>n+c.length,0)>16384){res.statusCode=413;res.end('{}');return}}
          const request=new Request(`http://${req.headers.host}${req.url}`, { method:req.method, headers, ...(req.method==='POST'?{body:Buffer.concat(chunks)}:{}) })
          const result = await (path.startsWith('/api/ai-plan')?aiService:mapService)(request,env)
          res.statusCode=result.status
          for(const [name,value] of result.headers) res.setHeader(name,value)
          res.end(Buffer.from(await result.arrayBuffer()))
        } catch { res.statusCode=502;res.end('{"error":"map_preview_unavailable"}') }
      })
    },
  }
}
