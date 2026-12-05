import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {arrangeDays,dayWarnings,distanceKm} from '../src/lib/itinerary.mjs'
import {parsePlans,createPlan} from '../src/lib/plan.ts'
const place=(id,lng,lat,visitMinutes=120)=>({id,point:{lng,lat},visitMinutes})
test('nearby short stops stay with their geographic anchor instead of filling a remote day',()=>{
 const items=[place('lake',120.15,30.24,240),place('wetland',120.06,30.27,240),place('temple',120.10,30.24,180),place('tower',120.15,30.23,90)]
 const groups=arrangeDays(items,2)
 assert.ok(groups.some(g=>g.includes('lake')&&g.includes('tower')))
 assert.ok(groups.some(g=>g.includes('wetland')&&g.includes('temple')))
 assert.deepEqual(groups.flat().sort(),items.map(p=>p.id).sort())
})
test('unknown positions, duplicate choices, day boundaries and evening stops stay safe',()=>{
 const items=[{id:'a',visitMinutes:240,area:'old town'},{id:'b',visitMinutes:90,area:'old town',timeOfDay:'evening'},{id:'c',visitMinutes:120,area:'old town'}]
 assert.deepEqual(arrangeDays([...items,items[0]],1)[0],['a','c','b'])
 assert.equal(arrangeDays(items,99).length,14)
 assert.equal(arrangeDays(items,0).length,1)
 assert.deepEqual(arrangeDays([],2),[[],[]])
 assert.equal(distanceKm(null,{lng:1,lat:1}),null)
})
test('busy days, remote travel and missing route legs are flagged without fabricated ETAs',()=>{
 const items=[place('a',104,30,240),place('b',104.6,30.6,240)]
 const warnings=dayWarnings(items,'balanced',[null])
 assert.ok(warnings.some(w=>w.includes('偏满')))
 assert.ok(warnings.some(w=>w.includes('相距较远')))
 assert.ok(warnings.some(w=>w.includes('未获得交通结果')))
 assert.ok(dayWarnings([{id:'unknown'}]).some(w=>w.includes('位置尚未核实')))
})
test('new plan preferences preserve old backups and reject invalid imported modes',()=>{
 const p=createPlan('hangzhou','杭州',['hangzhou-xihu'],2),ids=['hangzhou'],map=new Map([['hangzhou-xihu','hangzhou']])
 const parse=p=>parsePlans(JSON.stringify({version:1,plans:[p]}),ids,map)
 assert.deepEqual(parse(p).plans[0],p)
 assert.equal(parse({...p,pace:'relaxed',transport:'walking'}).plans[0].transport,'walking')
 assert.throws(()=>parse({...p,transport:'unknown'}))
 assert.throws(()=>parse({...p,pace:'unknown'}))
})
test('all 24 priority attractions have practical planning guidance with official sources',()=>{
 const data=JSON.parse(readFileSync(new URL('../data/planning-guides.json',import.meta.url),'utf8'))
 assert.equal(data.entries.length,24)
 assert.equal(new Set(data.entries.map(e=>e.attractionId)).size,24)
 for(const g of data.entries){
   assert.ok(g.visitMinutes>0&&g.visitMinutes<=720)
   assert.ok(g.sources.length>0&&g.sources.every(s=>s.url.startsWith('https://')))
   for(const field of ['address','ticket','openingHours','transport','duration','notice'])assert.ok(g.practicalInfo[field]?.length>5,`${g.attractionId} ${field}`)
 }
})
