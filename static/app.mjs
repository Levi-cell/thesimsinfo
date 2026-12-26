import {assess} from './rules.mjs'
import {initCommands} from './commands.mjs'
import {score,matches,normalize} from './search.mjs'
import {openStore,parse,initial,merge} from './store.mjs'
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const {items,words}=JSON.parse($('#index').textContent)
if(queryHome()) {
  const search=$('.intro input')
  const options=document.createElement('div')
  options.className='suggestions'
  options.hidden=true
  search.form.after(options)
  search.oninput=()=>{
    const q=search.value.trim()
    const results=q.length<2?[]:Object.values(items).map(x=>[x,score(x,q,words)])
      .filter(([,weight])=>weight>0).sort((a,b)=>b[1]-a[1]).slice(0,4)
    options.replaceChildren()
    for(const [item] of results){
      const link=document.createElement('a')
      link.href=item.url
      const label=document.createElement('span')
      label.textContent=item.label
      link.append(item.title,label)
      options.append(link)
    }
    options.hidden=!results.length
  }
  search.addEventListener('keydown',e=>{
    if(e.key==='Escape') options.hidden=true
    if(e.key==='ArrowDown'&&!options.hidden){e.preventDefault();options.querySelector('a')?.focus()}
  })
  options.onkeydown=e=>{
    if(e.key==='ArrowDown'){e.preventDefault();e.target.nextElementSibling?.focus()}
    if(e.key==='ArrowUp'){e.preventDefault();(e.target.previousElementSibling||search).focus()}
    if(e.key==='Escape'){search.focus();options.hidden=true}
  }
  document.addEventListener('click',e=>{if(e.target!==search&&!options.contains(e.target))options.hidden=true})
}
function queryHome(){return document.querySelector('.intro input')}
const store=openStore(items,msg=>$('#storage').textContent=msg)
const page=document.body.dataset.page,listing=$('.filters'),id=$('[data-item]')?.dataset.item
const cards=all('.card'),fields=all('.filters input,.filters select')
const query=$('[name=q]'),notice=$('#notice')
let timer
function notify(msg){
  $('#status').textContent=msg
  clearTimeout(timer)
  timer=setTimeout(()=>$('#status').textContent='',4500)
}
function save(change){
  function commit(){
    const next=structuredClone(store.state)
    change(next)
    try{store.save(next);render();notify('Alterações aplicadas')}
    catch{notify('Revise os dados, o tamanho e os nomes repetidos.')}
  }
  if(!ack){
    notice.showModal()
    notice.onclose=()=>{if(notice.returnValue==='yes'){ack=true;commit()}else render()}
  }else commit()
}
let ack=JSON.stringify(store.state)!==JSON.stringify(initial())
initCommands(items[id],notify)
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && $('#nav').classList.contains('show')){
    $('#menu').click()
    $('#menu').focus()
  }
})
const toggle=(array,value)=>array.includes(value)?array.filter(x=>x!==value):[...array,value]
function button(text,fn){
  const b=document.createElement('button')
  b.textContent=text;b.onclick=fn
  return b
}
$('#menu').onclick=e=>e.currentTarget.setAttribute('aria-expanded',$('#nav').classList.toggle('show'))
const themes={auto:'Automático',light:'Claro',dark:'Escuro'}
$('#theme').onclick=()=>save(s=>s.theme=({auto:'light',light:'dark',dark:'auto'})[s.theme])
for(const b of all('[data-fav]'))b.onclick=()=>save(s=>s.favorites=toggle(s.favorites,b.dataset.fav))
function updateUrl(){
  const params=new URLSearchParams()
  if(query.value)params.set('q',query.value)
  for(const f of fields)if(f.id!=='mine'&&(f.type==='checkbox'?f.checked:f.value))params.set(f.id,f.value)
  history.replaceState({mine:$('#mine')?.checked},'',location.pathname+(params.size?'?'+params:''))
  render()
}
if(listing){
  const params=new URLSearchParams(location.search)
  query.value=(params.get('q')||'').slice(0,120)
  listing.open=innerWidth>=720
  for(const f of fields){
    if(f.id==='mine') f.checked=!!history.state?.mine
    else if(f.type==='checkbox')f.checked=params.has(f.id)
    else f.value=params.get(f.id)||''
    f.onchange=updateUrl
  }
  query.oninput=updateUrl
  query.form.onsubmit=e=>{e.preventDefault();updateUrl()}
  $('#reset').onclick=()=>{query.value='';fields.forEach(f=>{if(f.type==='checkbox')f.checked=false;else f.value=''});updateUrl()}
}
function filters(){
  const f={}
  $('#chips').replaceChildren()
  for(const el of [query,...fields]){
    const value=el.type==='checkbox'?el.checked:el.value
    f[el.id]=value
    if(!value)continue
    const text=el.selectedOptions?.[0]?.textContent||(el===query?value:el.parentNode.textContent)
    $('#chips').append(button(text+' ×',()=>{if(el.type==='checkbox')el.checked=false;else el.value='';updateUrl()}))
  }
  return f
}
function render(){
  const s=store.state
  document.documentElement.dataset.theme=s.theme
  const label='Tema · '+themes[s.theme]
  $('#theme').title=label;$('#theme').setAttribute('aria-label',label)
  for(const b of all('[data-fav],[data-wish]')){
    const fav=!!b.dataset.fav
    const pressed=fav?s.favorites.includes(b.dataset.fav):s.wish.includes(id)
    b.setAttribute('aria-pressed',pressed)
    if(!b.querySelector('svg'))b.textContent=fav?(pressed?'Nos favoritos':'Favoritar'):(pressed?'Na lista de testes':'Quero testar')
  }
  if(id){
    if($('#assessment'))$('#assessment').replaceChildren(...assess(items[id],s,items).lines.map(text=>{
      const p=document.createElement('p');p.textContent=text;return p
    }))
    if($('#installed')){
      $('#installed').value=s.mods[id]||''
      $('#remove').hidden=!Object.hasOwn(s.mods,id)
      $('#install').textContent=$('#remove').hidden?'Marcar como instalado':'Atualizar versão'
    }
    return
  }
  if(page==='colecao')profile(s)
  const f=listing?filters():{},list=$('#list')?.value
  let count=0
  for(const card of cards){
    const x=items[card.dataset.id],r=assess(x,s,items)
    const rank=listing?score(x,query.value,words):1
    const selected=list==='mods'?Object.hasOwn(s.mods,x.id):list?.startsWith('@')?s.lists[+list.slice(1)]?.ids.includes(x.id):!list||s[list].includes(x.id)
    card.hidden=!rank||!selected||!matches(x,f,r)
    const comparison=card.querySelector('.comparison')
    const tracked=Object.hasOwn(s.mods,x.id)
    let details=''
    if(x.type!=='pacotes' && (s.packs!==null || s.device || tracked)){
      if(tracked)details=r.lines.join('\n')
      else if(x.author || x.required.length)details=r.installation
    }
    if(comparison.textContent!==details)comparison.textContent=details
    card.rank=rank
    if(!card.hidden)count++
  }
  if(listing){
    const ordered=[...cards].sort((a,b)=>b.rank-a.rank || a.querySelector('h3').textContent.localeCompare(b.querySelector('h3').textContent,'pt-BR'))
    if(ordered.some((c,i)=>c!==$('#cards').children[i]))$('#cards').append(...ordered)
    $('#count').textContent=count+' resultado'+(count===1?'':'s')+(f.mine&&!s.packs?' · Configure Meus pacotes na coleção':'')
  }
  if($('#empty')){
    $('#empty').hidden=!!count
    if(page==='colecao' && !count){
      $('#empty').firstChild.textContent=list==='mods'?'Abra a ficha de um mod e marque como instalado. ':list==='favorites'?'Toque no coração para guardar um favorito. ':'Sua lista ainda está vazia. '
    }
  }
}
if(id){
  $('#back').onclick=e=>{
    if(history.state?.local){e.preventDefault();history.back()}
  }
  $('[data-wish]').onclick=()=>save(s=>s.wish=toggle(s.wish,id))
  $('#copy').onclick=async()=>{
    try{await navigator.clipboard.writeText(location.href);notify('Link copiado')}
    catch{prompt('Selecione e copie o link',location.href)}
  }
  $('#add').onclick=()=>{
    const name=prompt('Nome da lista para adicionar ou remover este item. Listas atuais · '+store.state.lists.map(l=>l.name).join(', '))?.trim()
    if(name)save(s=>{
      const list=s.lists.find(l=>l.name===name)
      if(list)list.ids=toggle(list.ids,id)
      else s.lists.push({name,ids:[id]})
    })
  }
  if($('#install')){
    $('#install').onclick=()=>save(s=>s.mods[id]=$('#installed').value.trim())
    $('#remove').onclick=()=>save(s=>delete s.mods[id])
  }
}
function profile(s){
  $('#device').value=s.device;$('#game').value=s.game
  for(const p of all('.packs input'))p.checked=s.packs?.includes(p.value)||false
  $('#profile').textContent=[s.device||'Informe a plataforma',s.game||'Versão não informada',s.packs===null?'Pacotes não configurados':s.packs.length?s.packs.length+' pacotes':'Somente jogo base'].join(' · ')
  const snapshot=JSON.parse($('#releases').textContent)
  const target=snapshot[s.device]
  const note=$('#patchNote')
  note.hidden=!target
  if(target)note.textContent='Referência de '+snapshot.review+' para '+s.device+' · '+target+'. Informe o número que aparece no seu jogo. A compatibilidade de cada mod é conferida separadamente.'
  const el=$('#list'),previous=el.value
  el.options.length=3
  s.lists.forEach((l,i)=>el.add(new Option(l.name,'@'+i)))
  el.value=previous
  if(!el.value)el.value='mods'
  $('#dropList').hidden=!el.value.startsWith('@')
}
if(page==='colecao'){
  $('#list').onchange=render
  $('#dropList').onclick=()=>{
    const i=Number($('#list').value.slice(1))
    if(store.state.lists[i] && confirm('Excluir esta lista? Os itens continuarão no catálogo.')){
      $('#list').value='mods'
      save(s=>s.lists.splice(i,1))
    }
  }
  $('#findPack').oninput=e=>{
    const q=normalize(e.target.value)
    for(const label of all('.packs label'))label.hidden=!normalize(label.textContent).includes(q)
    for(const title of all('.packs b')){
      let el=title.nextElementSibling
      while(el?.tagName==='LABEL' && el.hidden)el=el.nextElementSibling
      title.hidden=el?.tagName!=='LABEL'
    }
  }
  $('#new').onclick=()=>{
    const name=prompt('Nome da lista (até 40 caracteres)')?.trim()
    if(name)save(s=>s.lists.push({name,ids:[]}))
  }
  $('#save').onclick=()=>save(s=>{s.device=$('#device').value;s.game=$('#game').value.trim()})
  $('#savePacks').onclick=()=>save(s=>s.packs=[...(s.packs||[]).filter(k=>!Object.hasOwn(items,k)),...all('.packs input:checked').map(p=>p.value)])
  $('#export').onclick=()=>{
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([JSON.stringify(store.state,null,2)],{type:'application/json'}))
    a.download='modoteca.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
  }
  $('#clear').onclick=()=>{
    if(confirm('Apagar os dados da Modoteca deste navegador?')){store.save(initial(),true);ack=false;render()}
  }
  let staged
  $('#file').onchange=async e=>{
    const file=e.target.files[0]
    $('#confirm').hidden=true;staged=null
    try{
      if(!file||file.size>262144)throw Error()
      const {state,unknown}=parse(await file.text(),items)
      if(e.target.files[0]!==file)return
      staged=state
      $('#preview').textContent=[state.device,state.game,state.packs?.length??'Pacotes não configurados',state.favorites.length+' favoritos',state.wish.length+' a testar',Object.keys(state.mods).length+' instalações',state.lists.length+' listas','IDs desconhecidos serão preservados sem exibição · '+(unknown.join(', ')||'nenhum'),'Mesclar prioriza versões e preferências atuais.'].join(' · ')
      $('#confirm').hidden=false
    }catch{$('#preview').textContent='Arquivo inválido ou grande demais. Dados preservados.'}
  }
  for(const action of ['merge','replace'])$('#'+action).onclick=()=>{
    if(staged&&confirm($('#'+action).textContent+' dados neste navegador?')){
      const incoming=staged
      save(s=>Object.assign(s,action==='merge'?merge(s,incoming):incoming))
      $('#confirm').hidden=true;$('#file').value=''
    }
  }
}
for(const a of all('.card a'))a.addEventListener('click',e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey)return
  history.replaceState({mine:$('#mine')?.checked,y:scrollY},'')
  // A marca no fragmento não leva a coleção nem a consulta para a ficha.
  a.hash='voltar'
})
if(location.hash==='#voltar')history.replaceState({local:true},'',location.pathname)
render()
if(history.state?.y)requestAnimationFrame(()=>scrollTo(0,history.state.y))
window.addEventListener('pageshow',e=>{
  if(e.persisted){store.refresh();render()}
})
window.addEventListener('storage',()=>{store.refresh();render()})
document.documentElement.classList.add('ready')
