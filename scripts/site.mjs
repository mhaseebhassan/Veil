import {cpSync,mkdirSync,readFileSync} from 'node:fs'
import './package.mjs'
const {version}=JSON.parse(readFileSync('extension/manifest.json'))
const dir='dist/site'
mkdirSync(dir,{recursive:true})
cpSync('web',dir,{recursive:true})
for(const file of ['session.mjs','detect.mjs','entities.mjs','engine','vendor','veil.svg','theme.js','theme.css','palette.css','review.css','review.mjs','protection.mjs','geist.woff2','geist-LICENSE.txt']){
  cpSync('extension/'+file,dir+'/'+file,{recursive:true})
}
cpSync('LICENSE',dir+'/LICENSE')
cpSync('dist/Veil-'+version+'.zip',dir+'/Veil.zip')



