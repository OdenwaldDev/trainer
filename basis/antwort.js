const get = id => document.getElementById(id)
for (const name of ['basis','lizenz']) {
  for (const value of (name==='basis'?['Wäre dabei','Vielleicht','Eher nicht']:['Ich hätte Lust','Vielleicht','Eher nicht'])) {
    const label = document.createElement('label')
    const radio = document.createElement('input')
    Object.assign(radio,{type:'radio',name,value,required:true})
    label.append(radio,value)
    get(name).append(label)
    radio.onchange = () => {
      get('lizenz').lastChild.firstChild.setCustomValidity(
        ['basis','lizenz'].every(k=>get('survey').elements[k].value==='Eher nicht')
        ? 'Bitte wähle für mindestens einen Kurs eine positive Antwort oder „Vielleicht“.' : '')
    }
  }
}
const subject = 'Trainerinteresse Mörlenbach'
const form = get('survey')
form.oninput = () => {get('backup').hidden=true}
form.onsubmit = event => {
  event.preventDefault()
  const answers = new FormData(form)
  const body = ['Hallo SV/BSC,','', 'Basis 2027: '+answers.get('basis'),'C-Lizenz Interesse: '+answers.get('lizenz'),
    'Kontakt: '+get('mail').value.trim(),'Zeit: '+get('zeit').value,'Verein: '+(get('verein').value.trim()||'–'),'',
    'Bitte haltet mich auf dem Laufenden. Meine Rückmeldung ist unverbindlich. Ihr dürft meine Angaben zur Kursplanung verwenden und mich dazu per E-Mail kontaktieren. Ich kann jederzeit widerrufen.'].join('\r\n')
  get('backup').hidden=false
  document.querySelector('textarea').value=subject+'\n\n'+body
  get('copy').textContent='Text kopieren'
  location.href='mailto:fussball@sv-moerlenbach.de?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body)
}
get('copy').onclick=async()=>{
  const text=document.querySelector('textarea')
  try {await navigator.clipboard.writeText(text.value);get('copy').textContent='Kopiert'}
  catch {text.select();get('copy').textContent='Bitte markierten Text kopieren'}
}
