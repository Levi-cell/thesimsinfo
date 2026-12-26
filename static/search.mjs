export const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/pt[- ]br/g,'ptbr').replace(/[^a-z0-9]+/g,' ').trim()
const ignored=new Set('quero deixar meu minha meus minhas meu gostaria fazer ficar qual sao os as ao sim sims em no na a o de da do dos das e para sem como um uma'.split(' '))
function near(a,b){
  if(a.length<6||Math.abs(a.length-b.length)>1)return false
  if(a.length>b.length)return near(b,a)
  let i=0
  while(i<a.length&&a[i]===b[i])i++
  return a.slice(i+Number(a.length===b.length))===b.slice(i+1)
}
export function score(item,q,words){
  const query=normalize(q)
  if(!query)return 1
  const title=normalize(item.title)
  if(item.command && query===normalize(item.command))return 1100
  if(query===title)return 1000
  const terms=query.split(' ').filter(w=>!ignored.has(w))
  if(!terms.length)return 0
  const groups=[title,[...item.keywords,item.author||'',item.command||'',item.author?'download':'',item.limits?'aumentar nivel habilidade':'',item.type,item.label,item.translation?'ptbr':'',item.category].join(' '),item.summary]
    .map(s=>normalize(s).split(' ').map(w=>Object.hasOwn(words,w)?words[w]:w))
  let rank=0
  for(const raw of terms){
    const word=Object.hasOwn(words,raw)?words[raw]:raw
    const i=groups.findIndex(group=>group.includes(word))
    if(i>=0)rank+=[40,20,5][i]
    else if(word.length>=3 && groups.slice(0,2).some(group=>group.some(w=>w.startsWith(word))))rank+=4
    else if(groups[0].some(w=>near(word,w)))rank+=2
    else return 0
  }
  return rank
}
export function matches(x,f,r){
  return (!f.cat||x.category===f.cat)&&(!f.platform||x.platforms.includes(f.platform))&&
    (!f.pack||(f.pack==='base'?!x.required.length&&x.requirementsKnown!==false&&x.type!=='pacotes':x.id===f.pack||x.required.includes(f.pack)||x.optional.includes(f.pack)))&&
    (!f.pt||!!x.translation)&&(!f.author||x.author===f.author)&&(!f.review||r.status===f.review)&&(!f.mine||r.matches)
}
