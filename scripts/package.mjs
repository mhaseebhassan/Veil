import {execFileSync} from 'node:child_process'
import {mkdirSync, readFileSync, copyFileSync, mkdtempSync, cpSync} from 'node:fs'
import {resolve} from 'node:path'

const {version} = JSON.parse(readFileSync('extension/manifest.json'))
mkdirSync('dist', {recursive:true})
const stage = mkdtempSync('dist/unpacked-')
cpSync('extension',stage,{recursive:true})
copyFileSync('LICENSE',stage + '/LICENSE')
const zip = resolve('dist/Veil-' + version + '.zip')
// Windows bsdtar supports ZIP output. Keep the unpacked copy for smoke tests.
execFileSync('tar',['-a','-cf',zip,'-C',stage,'.'])
console.log(stage)
