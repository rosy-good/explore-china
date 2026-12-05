import worker from '../dist/server/index.js'
import {fileURLToPath} from 'node:url'
import {createApp} from './app.mjs'
import {loadEnvironment} from './env.mjs'

const env=loadEnvironment(fileURLToPath(new URL('../',import.meta.url)))
const port=Number(env.PORT??3000)
if(!Number.isInteger(port)||port<0||port>65535)throw new Error('Invalid PORT')
const app=createApp({worker,assetsDirectory:fileURLToPath(new URL('../dist/client',import.meta.url)),env})
app.listen(port,'0.0.0.0',()=>console.log(`Explore China ready on port ${app.address().port}`))
for(const signal of ['SIGTERM','SIGINT'])process.once(signal,()=>{app.close(()=>process.exit(0));setTimeout(()=>process.exit(0),5000).unref()})
