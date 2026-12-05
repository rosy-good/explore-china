import {cpSync,mkdirSync,writeFileSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'

if(!existsSync('dist/client/index.html')||!existsSync('dist/server/index.js'))throw new Error('Run npm run build first')
const output=resolve('work/trae-deploy')
mkdirSync(output,{recursive:true})
for(const directory of ['dist/client','dist/server','server'])cpSync(directory,resolve(output,directory),{recursive:true})
writeFileSync(resolve(output,'package.json'),JSON.stringify({name:'explore-china-trae',version:'1.0.0',private:true,type:'module',engines:{node:'>=20.19.0'},scripts:{start:'node server/index.mjs'}},null,2)+'\n')
console.log('TRAE deployment root: '+output)
