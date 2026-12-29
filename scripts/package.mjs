import {execFileSync} from 'node:child_process'
import {mkdirSync, readFileSync, copyFileSync, mkdtempSync, cpSync, renameSync} from 'node:fs'
import {resolve} from 'node:path'

const {version} = JSON.parse(readFileSync('extension/manifest.json'))
mkdirSync('dist', {recursive:true})
const stage = mkdtempSync('dist/unpacked-')
cpSync('extension',stage,{recursive:true})
copyFileSync('LICENSE',stage + '/LICENSE')
const zip = resolve('dist/Veil-' + version + '.zip')
const pending = resolve(stage + '.zip')
if (process.platform === 'win32') {
  execFileSync('tar', ['-a', '-cf', pending, '-C', stage, '.'])
} else {
  execFileSync('zip', ['-q', '-r', pending, '.'], {cwd:stage})
}
renameSync(pending, zip)
console.log(stage)
