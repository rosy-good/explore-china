import {readFileSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {parseEnv} from 'node:util'

export function loadEnvironment(root=process.cwd(),injected=process.env){
 let local={}
 if(injected.NODE_ENV!=='production')for(const file of ['.dev.vars','.env.local']){
  const path=resolve(root,file)
  if(existsSync(path))local={...local,...parseEnv(readFileSync(path,'utf8').replace(/^\uFEFF/,''))}
 }
 const env={...local,...injected}
 env.AMAP_KEY ||= env.VITE_AMAP_KEY
 return env
}
