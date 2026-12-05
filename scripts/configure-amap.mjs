import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { parseEnv } from 'node:util'
import { resolve } from 'node:path'

const source = process.argv[2]
if (!source) throw new Error('Usage: node scripts/configure-amap.mjs <absolute-path-to-env.local>')
const values = parseEnv(readFileSync(resolve(source), 'utf8').replace(/^\uFEFF/, ''))
const key = values.VITE_AMAP_KEY?.trim()
const code = values.AMAP_SECURITY_JS_CODE?.trim()
if (!/^[a-f\d]{32}$/i.test(key ?? '') || !/^[a-f\d]{32}$/i.test(code ?? '')) throw new Error('请填写有效的网页端Key和对应安全密钥；未输出或保存配置内容。')
const existing=existsSync('.dev.vars')?parseEnv(readFileSync('.dev.vars','utf8')):{}
const next={...existing,AMAP_KEY:key,AMAP_SECURITY_JS_CODE:code}
writeFileSync('.dev.vars',Object.entries(next).map(([k,v])=>`${k}=${JSON.stringify(v)}`).join('\n')+'\n',{mode:0o600})
console.log('高德本地配置已导入。密钥未输出；.dev.vars必须保持Git忽略。')
