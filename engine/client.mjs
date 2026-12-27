let worker, next=0
const pending=new Map()
export function scan(text,level) {
  if (!text.trim() || level==='basic') return Promise.resolve([])
  if (!worker) {
    worker=new Worker(new URL('./run.mjs',import.meta.url),{type:'module'})
    worker.onmessage=({data})=>{
      const p=pending.get(data.id)
      pending.delete(data.id)
      if (p) data.error ? p.reject(Error('Model unavailable')) : p.resolve(data.spans)
    }
    worker.onerror=()=>{
      worker.terminate()
      worker=undefined
      for (const p of pending.values()) p.reject(Error('Worker unavailable'))
      pending.clear()
    }
  }
  return new Promise((resolve,reject)=>{
    pending.set(++next,{resolve,reject})
    worker.postMessage({id:next,text})
  })
}
