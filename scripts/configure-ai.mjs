import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {parseEnv} from 'node:util'
import {resolve} from 'node:path'
import {aiConfig} from '../worker/ai-planner.js'
const source=process.argv[2]
if(!source)throw new Error('Usage: node scripts/configure-ai.mjs <absolute-env-file>')
const values=parseEnv(readFileSync(resolve(source),'utf8').replace(/^\uFEFF/,''))
const config=aiConfig(values)
if(!config)throw new Error('请填写 AI_API_KEY、AI_BASE_URL 和 AI_MODEL。未输出配置值。')
const existing=existsSync('.dev.vars')?parseEnv(readFileSync('.dev.vars','utf8')):{}
const next={...existing,AI_API_KEY:values.AI_API_KEY,AI_BASE_URL:values.AI_BASE_URL,AI_MODEL:values.AI_MODEL}
writeFileSync('.dev.vars',Object.entries(next).map(([k,v])=>`${k}=${JSON.stringify(v)}`).join('\n')+'\n',{mode:0o600})
console.log('AI本地配置已导入，高德配置已保留；密钥未输出。')
