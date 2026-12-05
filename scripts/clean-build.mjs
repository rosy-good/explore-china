import {existsSync,rmSync} from 'node:fs'
import {resolve,dirname,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
const project=resolve(dirname(fileURLToPath(import.meta.url)),'..')
const output=resolve(project,'dist')
if(!existsSync(resolve(project,'.openai/hosting.json'))||!output.startsWith(project+sep)||output!==resolve(project,'dist'))throw new Error('Refusing to clean an unexpected build directory')
// Only generated output in this exact project; original public/photos stay intact.
rmSync(output,{recursive:true,force:true})
