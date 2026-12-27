import * as ort from './ort.wasm.min.mjs'
import {classify} from './bert.mjs'
ort.env.wasm.numThreads=1
ort.env.wasm.proxy=false
ort.env.wasm.wasmPaths=new URL('./',import.meta.url).href
async function load() {
  const read = async file => {
    const response=await fetch(new URL(file,import.meta.url))
    if (!response.ok) throw Error('Missing offline model file')
    return response
  }
  const lines=await (await read('vocab.txt')).text()
  const vocab=new Map(lines.split(/\r?\n/).map((s,i)=>[s,i]))
  const model=await ort.InferenceSession.create(await (await read('veil.onnx')).arrayBuffer(),
    {executionProviders:['wasm']})
  return text=>classify(text,vocab,ids=>{
    const tensor=values=>new ort.Tensor('int64',BigInt64Array.from(values,BigInt),[1,ids.length])
    return model.run({input_ids:tensor(ids),attention_mask:tensor(ids.map(()=>1))})
  })
}
let engine
self.onmessage=async ({data:{id,text}})=>{
  try {
    engine ??= load()
    const spans=await (await engine)(text)
    self.postMessage({id,spans})
  } catch {
    engine=undefined
    self.postMessage({id,error:true})
  }
}
