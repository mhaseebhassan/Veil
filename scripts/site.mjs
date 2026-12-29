import {cpSync,mkdirSync} from 'node:fs'
const dir='dist/site'
mkdirSync(dir,{recursive:true})
cpSync('web',dir,{recursive:true})
for(const file of ['session.mjs','detect.mjs','entities.mjs','engine','vendor','veil.svg','theme.js','theme.css','palette.css','review.css','review.mjs','protection.mjs']){
  cpSync('extension/'+file,dir+'/'+file,{recursive:true})
}
cpSync('LICENSE',dir+'/LICENSE')



