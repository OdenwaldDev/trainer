const get=id=>document.getElementById(id)
const dialog=get('funnel'), form=get('survey'), slides=[...form.querySelectorAll('.slide')]
let index=0, busy=false, request=null, answers={}
function show(next){
 const forward=next>index
 index=next
 slides.forEach((s,i)=>{
   s.hidden=i!==index
   s.querySelector('h2').removeAttribute('id')
 })
 const current=slides[index], title=current.querySelector('h2')
 title.id='frageTitel'
 get('step').textContent=next===4?'Gespeichert':('Schritt '+(next+1)+' von 4')
 get('back').hidden=next===0||next===4
 dialog.querySelector('progress').value=Math.min(4,next+1)
 get('error').hidden=get('none').hidden=true
 dialog.scrollTop=0
 title.focus({preventScroll:true})
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
   current.animate([{transform:'translateX('+(forward?48:-48)+'px)',opacity:.15},{transform:'translateX(0)',opacity:1}],{duration:240,easing:'ease-out'})
}
document.querySelectorAll('.start').forEach(button=>button.onclick=()=>{
 dialog.showModal()
 show(index)
})
get('back').onclick=()=>{if(index>0&&!busy)show(index-1)}
get('close').onclick=get('done').onclick=()=>{if(!busy)dialog.close()}
dialog.oncancel=e=>{if(busy)e.preventDefault()}
dialog.onclose=()=>{if(index===4){index=0;answers={};request=null;form.reset();external(false);get('hinweis').hidden=true}}
for(const id of ['basis','lizenz']){
 const group=get(id)
 group.querySelectorAll('button').forEach(button=>button.onclick=()=>{
   group.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)))
   answers[id]=button.dataset.value
   if(id==='lizenz'&&answers.basis==='nein'&&answers.lizenz==='nein'){
     get('none').hidden=false
     return
   }
   show(id==='basis'?1:2)
 })
}
const club=get('verein'), suggestions=get('treffer')
const clubs=[
 'VfL Birkenau','FSG Riedrode','FC Fürth','ISC Fürth','FC Ober-Abtsteinach','SG Unter-Abtsteinach',
 'SV Unter-Flockenbach','Eintracht Wald-Michelbach','SV Wald-Michelbach','KSG Mitlechtern','FSV Rimbach',
 'VfR Fehlheim','Sportfreunde Heppenheim','FC Starkenburgia Heppenheim',
 'FC 07 Bensheim','TSV Auerbach','SG Nordheim/Wattenheim','SSG Einhausen','FC Einhausen',
 'TSV Weiher','TSV Aschbach','SV Affolterbach','SV Lindenfels','TSG 62/09 Weinheim','TSV Reichenbach'
]
const aliases={'SV Unter-Flockenbach':'svu gorxheimertal','Eintracht Wald-Michelbach':'etw eintracht waldmichelbach','FC Ober-Abtsteinach':'fcoa','Sportfreunde Heppenheim':'sfh sf','TSV Auerbach':'rot weiss bensheim','TSV Weiher':'moerlenbach','KSG Mitlechtern':'rimbach','VfR Fehlheim':'bensheim','FSG Riedrode':'buerstadt','SG Nordheim/Wattenheim':'biblis'}
const norm=t=>t.toLowerCase().replace(/ß/g,'ss').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/([aou])e/g,'$1').replace(/[^a-z0-9]/g,'')
function near(a,b){
 if(a.length<4||Math.abs(a.length-b.length)>1)return false
 let i=0,j=0,miss=0
 while(i<a.length&&j<b.length){
  if(a[i]===b[j]){i++;j++;continue}
  if(++miss>1)return false
  if(a.length>=b.length)i++
  if(b.length>=a.length)j++
 }
 return miss+a.length-i+b.length-j<=1
}
function external(open){
 get('extern').hidden=!open
 get('rolle').querySelector('[data-value=extern]').setAttribute('aria-expanded',String(open))
 club.setCustomValidity('');suggestions.replaceChildren()
 if(open){club.focus();club.scrollIntoView({block:'nearest'})}
}
get('rolle').querySelectorAll('button').forEach(button=>button.onclick=()=>{
 answers.rolle=button.dataset.value
 get('rolle').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)))
 external(answers.rolle==='extern')
 if(answers.rolle!=='extern')show(3)
})
club.oninput=()=>{
 club.setCustomValidity('');suggestions.replaceChildren()
 const key=norm(club.value)
 if(key.length<2)return
 const rank=name=>norm(name).startsWith(key)?1:norm(name).includes(key)?2:
  (aliases[name]||'').split(' ').some(a=>norm(a).startsWith(key))?3:
  name.split(' ').some(a=>near(key,norm(a)))?4:0
 for(const name of clubs.filter(rank).sort((a,b)=>rank(a)-rank(b)).slice(0,4)){
  const option=document.createElement('button');option.type='button';option.textContent=name
  option.onclick=()=>{club.value=name;suggestions.replaceChildren();get('weiter').focus()}
  suggestions.append(option)
 }
}
get('weiter').onclick=()=>{
 club.setCustomValidity(!club.value.trim()||/[<>]/.test(club.value)?'Bitte gib deinen Vereinsnamen ein.':'')
 if(club.reportValidity())show(3)
}
club.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();get('weiter').click()}}
get('lesen').onclick=e=>{
 e.preventDefault()
 const info=get('hinweis')
 if(!info.childElementCount)info.append(get('schutz').querySelector('div').cloneNode(true))
 info.hidden=!info.hidden
}
form.elements.telefon.oninput=e=>e.target.setCustomValidity('')
form.onsubmit=async e=>{
 e.preventDefault()
 if(index!==3||busy||!answers.basis||!answers.lizenz)return
 const fields=new FormData(form)
 const tel=fields.get('telefon').trim()
 if(!/^[+]?[0-9]{7,15}$/.test(tel.replace(/[ ()/.-]/g,''))){
   form.elements.telefon.setCustomValidity('Prüfe bitte deine Handynummer.')
   form.elements.telefon.reportValidity()
   return
 }
 const body={vor:fields.get('vor').trim(),nach:fields.get('nach').trim(),telefon:tel,mail:fields.get('mail').trim(),basiswahl:answers.basis,lizenz:answers.lizenz==='ja',rolle:answers.rolle,verein:answers.rolle==='extern'?club.value.trim():null,zustimmung:'trainer-2026-12-v2',webseite:fields.get('webseite')}
 const fingerprint=JSON.stringify(body)
 if(request?.fingerprint!==fingerprint)request={id:crypto.randomUUID(),fingerprint}
 busy=true
 get('error').hidden=true
 const controls=dialog.querySelectorAll('input,button')
 controls.forEach(b=>b.disabled=true)
 get('save').textContent='Wird gespeichert …'
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000)
 try{
   const response=await fetch('https://lvaukuzgcwgqipxwzabo.supabase.co/rest/v1/rpc/trainer_interesse_verein',{
     method:'POST',headers:{apikey:'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx2YXVrdXpnY3dncWlweHd6YWJvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTAxNTYwMTcsImV4cCI6MjEwNTczMjAxN30.jYZF8q8-SyCaWykM0wwcK58EzfTbO2VASKz1NIv1xbo','Content-Type':'application/json'},body:JSON.stringify({...body,anfrage:request.id}),signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'
   })
   if(!response.ok||await response.json()!==true)throw Error()
   show(4)
   form.reset()
   request=null
   document.querySelectorAll('[aria-pressed]').forEach(b=>b.removeAttribute('aria-pressed'))
 }catch{
   get('error').hidden=false
   get('error').textContent='Speicherung nicht bestätigt. Bitte prüfe deine Angaben und versuche es noch einmal.'
   get('error').scrollIntoView({block:'nearest'})
 }finally{
   clearTimeout(timer)
   busy=false
   controls.forEach(b=>b.disabled=false)
   get('save').textContent='Unverbindlich eintragen →'
 }
}
