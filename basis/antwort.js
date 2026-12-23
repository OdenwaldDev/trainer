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
 get('step').textContent=next===3?'Gespeichert':('Schritt '+(next+1)+' von 3')
 get('back').hidden=next===0||next===3
 dialog.querySelector('progress').value=Math.min(3,next+1)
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
dialog.onclose=()=>{if(index===3){index=0;answers={};request=null;form.reset();get('hinweis').hidden=true}}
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
get('lesen').onclick=e=>{
 e.preventDefault()
 const info=get('hinweis')
 if(!info.childElementCount)info.append(get('schutz').querySelector('div').cloneNode(true))
 info.hidden=!info.hidden
}
form.elements.telefon.oninput=e=>e.target.setCustomValidity('')
form.onsubmit=async e=>{
 e.preventDefault()
 if(index!==2||busy||!answers.basis||!answers.lizenz)return
 const fields=new FormData(form)
 const tel=fields.get('telefon').trim()
 if(!/^[+]?[0-9]{7,15}$/.test(tel.replace(/[ ()/.-]/g,''))){
   form.elements.telefon.setCustomValidity('Prüfe bitte deine Handynummer.')
   form.elements.telefon.reportValidity()
   return
 }
 const body={vor:fields.get('vor').trim(),nach:fields.get('nach').trim(),telefon:tel,mail:fields.get('mail').trim(),basiswahl:answers.basis,lizenz:answers.lizenz==='ja',zustimmung:'trainer-2026-12-v1',webseite:fields.get('webseite')}
 const fingerprint=JSON.stringify(body)
 if(request?.fingerprint!==fingerprint)request={id:crypto.randomUUID(),fingerprint}
 busy=true
 get('error').hidden=true
 const controls=dialog.querySelectorAll('input,button')
 controls.forEach(b=>b.disabled=true)
 get('save').textContent='Wird gespeichert …'
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000)
 try{
   const response=await fetch('https://lvaukuzgcwgqipxwzabo.supabase.co/rest/v1/rpc/trainer_interesse_senden',{
     method:'POST',headers:{apikey:'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx2YXVrdXpnY3dncWlweHd6YWJvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTAxNTYwMTcsImV4cCI6MjEwNTczMjAxN30.jYZF8q8-SyCaWykM0wwcK58EzfTbO2VASKz1NIv1xbo','Content-Type':'application/json'},body:JSON.stringify({...body,anfrage:request.id}),signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'
   })
   if(!response.ok||await response.json()!==true)throw Error()
   show(3)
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
