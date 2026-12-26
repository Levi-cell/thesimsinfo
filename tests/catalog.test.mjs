import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {score,matches} from '../static/search.mjs'
import {assess,compare} from '../static/rules.mjs'
import {parse,merge,initial,openStore} from '../static/store.mjs'
const read=p=>JSON.parse(readFileSync('conteudo/'+p,'utf8'))
const items={}
for(const file of readdirSync('conteudo',{recursive:true})){
  if(!file.endsWith('.json')||!/[\\/]/.test(file))continue
  const x=read(file)
  if(x.public)items[x.id]=x
}
const words=read('vocabulario.json')
const find=q=>Object.values(items).filter(x=>score(x,q,words)).map(x=>x.id)
test('busca por objetivo e pequenas variações',()=>{
  assert.ok(find('quero deixar meu Sim rico').includes('fortuna'))
  assert.ok(find('construir sem limitações').includes('objetos'))
  for(const q of ['vet','Veterinária','veterinaria','veterinria'])assert.ok(find(q).includes('vet'))
  assert.deepEqual(find('mods de gravidez em português'),['rpo'])
  assert.deepEqual(find('mods de xyzxyz'),[])
})
test('pacotes, bibliotecas e versões',()=>{
  const s=initial(),run=id=>assess(items[id],s,items)
  assert.equal(run('bug-life').matches,false)
  s.packs=[];s.device='Windows'
  assert.equal(run('bug-life').matches,true)
  assert.equal(run('plumbbros').matches,false)
  assert.match(run('plumbbros').installation,/Estações/)
  for(const id of ['plumbbros','bug-life'])assert.match(run(id).installation,/Core Library/)
  s.packs=['estacoes'];s.mods['core-library']='1.26'
  assert.match(run('plumbbros').installation,/1.27/)
  s.mods['core-library']='1.27'
  assert.equal(run('plumbbros').installation,'Requisitos atendidos')
  s.game='1.130.60'
  assert.equal(run('plumbbros').status,'Confirmado pelo criador')
  s.game='1.130.61'
  assert.equal(run('plumbbros').status,'Aguardando verificação')
  s.mods.plumbbros='2.3'
  assert.equal(run('plumbbros').update,'Atualização disponível')
  s.mods.rpo='2.990'
  assert.match(run('rpo').translation,/anterior/)
  assert.equal(run('rpo').status,'Sem informação')
  assert.equal(compare('1.9','1.10'),-1)
  assert.equal(compare('V3','4'),null)
  assert.ok(matches(items.plumbbros,{pack:'estacoes',author:'Lot 51',mine:true},run('plumbbros')))
  assert.ok(!matches(items.plumbbros,{pack:'base'},run('plumbbros')))
  s.device='Xbox'
  assert.match(run('bug-life').installation,/consoles/)
})
test('exportação, mescla e rejeição de dados inválidos',()=>{
  const original={...initial(),favorites:['vet'],lists:[{name:'Minha',ids:['vet']}]}
  assert.deepEqual(parse(JSON.stringify(original),items).state,original)
  assert.deepEqual(merge(original,original),original)
  assert.deepEqual(parse(JSON.stringify(original),{}).unknown,['vet'])
  for(const bad of [{format:2},{packs:['vet']},{favorites:['vet','vet']},{game:'<script>'},{lists:[{name:'x',ids:['__proto__']}]},{extra:1},{mods:{vet:'1'}}])
    assert.throws(()=>parse(JSON.stringify({...original,...bad}),items))
  assert.throws(()=>parse('{',items))
  assert.throws(()=>parse(' '.repeat(262145),items))
  let warned=false
  const store=openStore(items,()=>warned=true)
  store.save(original)
  assert.ok(warned)
  assert.deepEqual(store.state,original)
})

import {buildSkill} from '../static/commands.mjs'
test('o mesmo gerador usado na ficha de habilidade',()=>{
  assert.equal(buildSkill(items.vet,7),'stats.set_skill_level major_veterinarian 7')
  for(const n of [-1,0,11,1.5,'7']) assert.throws(()=>buildSkill(items.vet,n))
  assert.throws(()=>buildSkill(items.photography,6))
  assert.throws(()=>buildSkill(items.fortuna,2))
  assert.ok(find('quero aumentar a habilidade de veterinária').includes('vet'))
  assert.ok(find('motherlode').includes('fortuna'))
  assert.ok(find('mods de gravidez traduzidos').includes('rpo'))
})
test('dependência sem mínimo documentado e plataformas',()=>{
  const state={...initial(),device:'Windows',packs:[]}
  const calc=()=>assess(items.roommates,state,items)
  assert.match(calc().installation,/XML Injector/)
  state.mods['xml-injector']=''
  assert.equal(calc().installation,'Requisitos atendidos')
  state.device='Xbox'
  assert.equal(calc().matches,false)
})
