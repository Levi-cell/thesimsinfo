export const key='modoteca.v1'
export const initial=()=>({format:1,device:'',game:'',packs:null,mods:{},favorites:[],wish:[],lists:[],theme:'auto'})
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
const clean=x=>typeof x==='string'&&x.length<=40&&!/[<>\x00-\x1f]/.test(x)
const exact=(x,fields)=>object(x)&&Object.keys(x).sort().join('|')===fields.sort().join('|')&&Object.keys(x).length===fields.length
const union=(a,b)=>[...new Set([...a,...b])]
export function parse(raw,items){
  function check(ok){if(!ok)throw Error('Formato ou dados inválidos')}
  check(typeof raw==='string'&&new TextEncoder().encode(raw).length<=262144)
  const s=JSON.parse(raw),unknown=new Set()
  check(exact(s,Object.keys(initial()))&&s.format===1&&['','Windows','macOS','Xbox','PlayStation'].includes(s.device)&&clean(s.game)&&['auto','light','dark'].includes(s.theme))
  function ids(list,types){
    check(Array.isArray(list)&&list.length===new Set(list).size)
    for(const id of list){
      check(typeof id==='string'&&/^[a-z][a-z0-9-]{0,62}$/.test(id)&&!Object.hasOwn(Object.prototype,id))
      if(!Object.hasOwn(items,id))unknown.add(id)
      else if(types)check(types.includes(items[id].type))
    }
  }
  if(s.packs!==null)ids(s.packs,['pacotes'])
  ids(s.favorites);ids(s.wish)
  check(object(s.mods)&&Object.values(s.mods).every(clean))
  ids(Object.keys(s.mods),['mods','cc'])
  check(Array.isArray(s.lists))
  for(const l of s.lists){
    check(exact(l,['name','ids'])&&clean(l.name)&&l.name.trim())
    ids(l.ids)
  }
  check(new Set(s.lists.map(l=>l.name)).size===s.lists.length)
  return {state:s,unknown:[...unknown]}
}
export function merge(a,b){
  const lists=structuredClone(a.lists)
  for(const l of b.lists){
    const old=lists.find(x=>x.name===l.name)
    if(old)old.ids=union(old.ids,l.ids)
    else lists.push(l)
  }
  return {...a,lists,device:a.device||b.device,game:a.game||b.game,
    packs:a.packs||b.packs?union(a.packs||[],b.packs||[]):null,
    favorites:union(a.favorites,b.favorites),wish:union(a.wish,b.wish),mods:{...b.mods,...a.mods}}
}
export function openStore(items,warn){
  let state=initial(),temporary=false
  function fallback(){temporary=true;warn('Armazenamento indisponível ou inválido. Alterações só nesta página. Exporte antes de sair.')}
  function refresh(){
    if(temporary)return
    try{
      const raw=localStorage.getItem(key)
      state=raw===null?initial():parse(raw,items).state
    }catch{fallback()}
  }
  refresh()
  return {refresh,get state(){return state},save(next,remove=false){
    const raw=JSON.stringify(next)
    parse(raw,items)
    state=next
    try{
      if(remove){localStorage.removeItem(key);temporary=false;warn('')}
      else if(!temporary)localStorage.setItem(key,raw)
    }catch{fallback()}
  }}
}
