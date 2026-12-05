import test from 'node:test'
import assert from 'node:assert/strict'
import {build} from 'vite'
import {fileURLToPath} from 'node:url'
import {createPlan} from '../src/lib/plan.ts'

// Exercise the actual browser exporter, including its real catalog and aliases.
const bundle=await build({configFile:false,logLevel:'silent',resolve:{alias:{'@':fileURLToPath(new URL('../src',import.meta.url))}},build:{write:false,ssr:fileURLToPath(new URL('../src/lib/plan-export.ts',import.meta.url)),rollupOptions:{output:{format:'es'}}}})
const {planText,planHtml}=await import('data:text/javascript;base64,'+Buffer.from(bundle.output.find(o=>o.type==='chunk'&&o.isEntry).code).toString('base64'))
const example=()=>{
 const p=createPlan('hangzhou','杭州',['hangzhou-xihu','hangzhou-lingyinsi'],2)
 p.title='杭州两日验收';p.generationMode='ai';p.aiSummary='湖景与人文分开安排'
 p.days[0].theme='湖边慢行';p.days[0].reason='减少往返，预留休息';p.days[0].stops[0].note='午后休息'
 return p
}
test('print and text exports retain real attractions, AI explanations, notes and official links',()=>{
 for(const output of [planText(example()),planHtml(example())]){
  for(const text of ['杭州两日验收','西湖','灵隐寺','AI规划','湖景与人文分开安排','湖边慢行','减少往返，预留休息','午后休息','https://westlake.hangzhou.gov.cn/'])assert.ok(output.includes(text),text)
 }
 assert.match(planHtml(example()),/window\.print\(\)/)
})
test('downloadable HTML escapes imported or model-provided markup in every free-text field',()=>{
 const p=example(),malicious='<img src=x onerror="alert(1)"> & <script>alert(2)</script>'
 p.title=malicious;p.aiSummary=malicious;p.days[0].theme=malicious;p.days[0].reason=malicious;p.days[0].note=malicious;p.days[0].stops[0].note=malicious
 const html=planHtml(p)
 assert.ok(!html.includes('<img'));assert.ok(!html.includes('<script>'))
 assert.ok(html.includes('&lt;img'));assert.ok(html.includes('&lt;script&gt;'));assert.ok(html.includes('&amp;'))
})
