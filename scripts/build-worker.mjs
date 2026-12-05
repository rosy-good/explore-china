import {build} from 'vite'
import {mkdirSync,copyFileSync,existsSync} from 'node:fs'

// Bundle the same server handlers without a Cloudflare-specific build runtime.
await build({configFile:false,build:{ssr:'worker/index.js',outDir:'dist/server',target:'es2022',minify:false,rollupOptions:{output:{entryFileNames:'index.js'}}}})
mkdirSync('dist/.openai',{recursive:true})
copyFileSync('.openai/hosting.json','dist/.openai/hosting.json')
if(!existsSync('dist/server/index.js')||!existsSync('dist/client/index.html'))throw new Error('Incomplete build')
console.log('Client and portable server build complete.')
