export function compare(a,b) {
  if (![a,b].every(x=>typeof x==='string' && /^\d+(\.\d+)*$/.test(x))) return null
  const left=a.split('.'),right=b.split('.')
  for(let i=0;i<Math.max(left.length,right.length);i++){
    const delta=BigInt(left[i]||0)-BigInt(right[i]||0)
    if(delta) return delta>0n?1:-1
  }
  return 0
}
export function assess(item,state,items){
  const {device,game,packs,mods}=state
  const missing=new Set(),issues=new Set(),seen=new Set()
  let known=true
  function visit(x){
    if(seen.has(x.id))return
    seen.add(x.id)
    if(x.requirementsKnown===false) known=false
    for(const p of x.required) if(!packs?.includes(p))missing.add(items[p].title)
    for(const [id,min] of Object.entries(x.dependencies||{})){
      const dep=items[id],installed=mods[id],level=compare(installed,min)
      if(!Object.hasOwn(mods,id)||level===-1)issues.add('Falta '+dep.title+(min?' ≥ '+min:''))
      else if(min && level===null)issues.add('Confira '+dep.title+' ≥ '+min)
      visit(dep)
    }
  }
  visit(item)
  if(!device)issues.add('Informe a plataforma')
  else if(!item.platforms.includes(device))issues.add(item.author?'Indisponível em consoles. Veja Truques.':'Plataforma não coberta')
  if(!packs && missing.size)issues.add('Configure seus pacotes')
  else if(missing.size)issues.add('Falta '+[...missing].join(', '))
  if(!known)issues.add('Verifique outros requisitos no original')
  const installation=[...issues].join(' · ')||'Requisitos atendidos'
  const result={installation,matches:!!packs&&!missing.size&&known&&(!device || item.platforms.includes(device)),lines:[installation]}
  if(!item.author)return result
  const marked=Object.hasOwn(mods,item.id)
  const version=marked?mods[item.id]:item.version
  const entry=item.history.find(h=>(h.game===game || (h.game.split('.').length===3 && game.startsWith(h.game+'.') && /^\d+\.\d+\.\d+\.\d+$/.test(game))) && h.version===version && item.platforms.includes(device) && [device,'ambos'].includes(h.platform))
  const status=({ok:'Confirmado pelo criador',broken:'Incompatibilidade informada'})[entry?.status]||
    (item.history.length?'Aguardando verificação':'Sem informação')
  const order=compare(version,item.version)
  const update=!marked?'Instalação não registrada':order===-1?'Atualização disponível':order===0?'Mesma versão':'Confira as versões'
  const t=item.translation
  const translation=!t?'Sem informação':!version?'Confira a versão':version===t.target?'PT-BR para esta edição':compare(t.target,version)===-1?'Tradução anterior ao mod':'Versão alvo diferente'
  return {...result,status,update,translation,lines:[installation,
    'Jogo · '+status+(!game?' · Informe a versão do jogo':'')+(marked&&!version?' · Informe a versão instalada':''),
    'Mod/CC · '+update+' · '+(marked?(version||'?')+' / ':'')+(item.version||'edição desconhecida'),
    'Tradução · '+translation]}
}
