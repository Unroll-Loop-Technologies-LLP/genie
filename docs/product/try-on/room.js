'use strict'
const $ = id => document.getElementById(id)
const events = [
  {title:'Wedding reception', time:'08 Jan · 7:00 pm · Goa', code:'festive'},
  {title:'Client meeting', time:'11 Jan · 10:30 am · Office', code:'work'},
  {title:'Sunday brunch', time:'17 Jan · 11:00 am · Café', code:'casual'}
]
let current = 2, outfit, back = false
const custom=new Map()
const unavailable = new Set()
const icon = name => '<svg aria-hidden="true"><use href="#'+name+'"/></svg>'
function button(parent, label, handler, cls=''){
  const b = document.createElement('button')
  b.className = cls
  b.textContent = label
  b.onclick = handler
  $(parent).append(b)
  return b
}

document.querySelectorAll('dialog').forEach(d=>{
  const b = button(d.id,'',()=>d.close(),'circle close')
  b.setAttribute('aria-label','Close')
  b.innerHTML=icon('close')
  d.onclick=e=>{
    const box=d.getBoundingClientRect()
    if(e.target===d && (e.clientX<box.left || e.clientX>box.right || e.clientY<box.top || e.clientY>box.bottom))d.close()
  }
})

const label={top:'Top',bottom:'Bottoms',dress:'Dress or set',shoe:'Shoes',extra:'Accessory'}
const slotOf=id=>custom.get(id)?.kind||Object.keys(slots).find(s=>slots[s].includes(id))
const nameOf=id=>custom.get(id)?.name||wardrobe[id][0]
function pieces(state=outfit){
  const keys=state.mode==='dress'?['dress','shoe']:['top','bottom','shoe']
  if(state.over.extra)keys.push('extra')
  return keys.map(k=>state.over[k]||state[k])
}
const same=(a,b)=>a && b && pieces(a).join(',')===pieces(b).join(',')
function suggestion(code){
  const state={mode:'separate',top:'bomber',bottom:'sand',dress:'teal',shoe:'white',over:{}}
  if(code==='festive')Object.assign(state,{mode:'dress',shoe:'gold'})
  if(code==='work')Object.assign(state,{top:'blue',bottom:'trouser',shoe:'black'})
  for(const key of Object.keys(slots)){
    if(unavailable.has(state[key]))state[key]=slots[key].find(id=>!unavailable.has(id))||state[key]
  }
  if(pieces(state).some(id=>unavailable.has(id))){
    const other={...state,mode:state.mode==='dress'?'separate':'dress'}
    if(!pieces(other).some(id=>unavailable.has(id)))return other
  }
  return state
}
function choose(i){
  current=i
  $('code').value=events[i].code
  back=false
  outfit=structuredClone(events[i].saved||suggestion(events[i].code))
  render()
}
function eventRow(parent,e,i){
  const b=button(parent,'',()=>{
    $(parent).closest('dialog').close()
    choose(i)
  },'row')
  b.innerHTML=icon('calendar')+'<span></span>'
  const span=b.lastChild
  span.textContent=e.title
  const subtitle=document.createElement('small')
  const saved=e.saved
  subtitle.textContent=e.time+(saved?' · '+pieces(saved).map(nameOf).join(' + '):'')
  span.append(subtitle)
  b.setAttribute('aria-pressed',i===current)
}
$('occasion').onclick=()=>{
  $('time').textContent=events[current].time
  $('manual').hidden=true
  $('events').replaceChildren()
  events.forEach((e,i)=>eventRow('events',e,i))
  button('events',events[3]?'Edit my event':'＋ Add an event',()=>{
    $('manual').hidden=false
    $('name').focus()
  },'row')
  $('planner').showModal()
}
$('manual').onsubmit=e=>{
  e.preventDefault()
  const title=$('name').value.trim()
  if(!title)return
  let code=$('style').value
  if(code==='auto'){
    if(/wedding|reception|sangeet|diwali|festival|shaadi|mehendi/i.test(title))code='festive'
    else if(/client|interview|meeting|office|workshop/i.test(title))code='work'
    else if(/brunch|picnic|outing|café|coffee|lunch/i.test(title))code='casual'
  }
  events[3]={title,time:new Date($('when').value).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'}),code,saved:events[3]?.saved}
  $('planner').close()
  choose(3)
}
$('code').onchange=()=>{events[current].code=$('code').value;outfit=suggestion(events[current].code);back=false;$('planner').close();render()}


function mode(value){
  outfit.mode=value
  if(value==='dress'){
    delete outfit.over.top
    delete outfit.over.bottom
  }else delete outfit.over.dress
}
function wear(id){
  if(unavailable.has(id))return
  const slot=slotOf(id)
  if(slot==='dress')mode('dress')
  if(slot==='top'||slot==='bottom')mode('separate')
  if(custom.has(id)){
    outfit.over[slot]=id
    back=false
  }else{
    outfit[slot]=id
    delete outfit.over[slot]
  }
  render()
}
$('dress').onclick=()=>{mode('dress');render()}
$('separate').onclick=()=>{mode('separate');render()}
$('turn').onclick=()=>{back=!back;render()}
function render(){
  const event=events[current],items=pieces()
  const saved=same(event.saved,outfit)
  const blocked=items.some(id=>unavailable.has(id))
  const added=items.some(id=>custom.has(id))
  $('title').textContent=event.title
  $('occasion').title=event.time
  $('count').textContent=events.filter(e=>e.saved).length||''
  $('dress').setAttribute('aria-pressed',outfit.mode==='dress')
  $('separate').setAttribute('aria-pressed',outfit.mode==='separate')
  rail('upper',outfit.mode==='dress'?'dress':'top')
  rail('lower',outfit.mode==='dress'?'shoe':'bottom')
  $('turn').disabled=added
  if(added)back=false
  $('turn').lastChild.textContent=back?'Front view':'Back view'
  showAvatar(outfit,back)
  $('avatar').setAttribute('aria-label',(back?'Back':'Front')+' view · '+items.map(nameOf).join(', '))
  $('selection').replaceChildren()
  for(const id of items){
    const slot=slotOf(id)
    const b=button('selection',nameOf(id),()=>custom.has(id)?adjust(id):openWardrobe(slot))
    b.title=custom.has(id)?'Adjust piece':wardrobe[id][1]+' · Change '+label[slot].toLowerCase()
    const title=document.createElement('small')
    title.textContent=label[slot]+' ⌄'
    b.prepend(title)
  }
  $('save').disabled=blocked&&!saved
  $('save').setAttribute('aria-pressed',!!saved)
  $('save').lastChild.textContent=saved?'Unsave look':event.saved?'Replace look':'Save for event'
  $('pack').hidden=blocked
  const look=looks.find(l=>l.pieces.join()===items.join())
  $('pack').href='trip-walkthrough.html#look='+(look?.id||items.map(id=>custom.has(id)?'added'+slotOf(id):id).join('-'))
  const issue=event.saved&&pieces(event.saved).some(id=>unavailable.has(id))
  $('status').textContent=blocked?'In laundry · '+items.filter(id=>unavailable.has(id)).map(nameOf).join(', ')+'. Choose another piece or restore it in Wardrobe.':
    issue?'Saved look needs a change. A piece is in the laundry.':
    saved?'Saved for '+event.title+' · '+event.time:
    added?'Front view only · Select an added piece to adjust it.':
    gestureHint()
}
$('save').onclick=()=>{
  const e=events[current]
  e.saved=same(e.saved,outfit)?null:structuredClone(outfit)
  render()
}
let filter
function showWardrobe(){
  $('results').replaceChildren()
  for(const id of [...custom.keys(),...Object.keys(wardrobe)]){
    const own=custom.get(id)
    if(filter&&slotOf(id)!==filter)continue
    const [name,place,store]=own?[own.name,'Added in this tab','Front view']:wardrobe[id]
    if(![name,place,store].join(' ').toLowerCase().includes($('query').value.toLowerCase().trim()))continue
    const row=document.createElement('div')
    row.className='row'
    row.innerHTML=own?'<img alt="" src="'+own.url+'">':product(id)
    const text=document.createElement('span')
    text.textContent=name
    const sub=document.createElement('small')
    sub.textContent=place+' · '+store
    text.append(sub)
    row.append(text)
    if(!unavailable.has(id)){
      const b=document.createElement('button')
      b.textContent=pieces().includes(id)?'On':'Try on'
      b.onclick=()=>{$('library').close();wear(id)}
      row.append(b)
    }
    const change=document.createElement('button')
    change.textContent=own?'Adjust':unavailable.has(id)?'Restore':'In laundry'
    change.onclick=()=>{
      if(own){$('library').close();adjust(id);return}
      if(unavailable.has(id))unavailable.delete(id)
      else unavailable.add(id)
      render()
      showWardrobe()
    }
    row.append(change)
    $('results').append(row)
  }
  if(!$('results').childElementCount)$('results').innerHTML='<p>No matching pieces.</p>'
}
function openWardrobe(kind){
  filter=kind
  $('libraryTitle').textContent=label[filter]||'My wardrobe'
  $('query').hidden=false
  $('query').value=''
  showWardrobe()
  $('library').showModal()
}
$('closet').onclick=()=>openWardrobe()
$('query').oninput=showWardrobe
$('saved').onclick=()=>{
  $('libraryTitle').textContent='Saved looks'
  $('query').hidden=true
  $('results').replaceChildren()
  events.forEach((e,i)=>{if(e.saved)eventRow('results',e,i)})
  if(!$('results').childElementCount)$('results').innerHTML='<p>Save an outfit for an event to see it here.</p>'
  $('library').showModal()
}

const defaults={top:[200,235,310],bottom:[148,450,615],dress:[193,634,510],shoe:[124,68,875],extra:[94,94,319]}
let draft,serial=0
$('add').onclick=()=>{
  $('importForm').reset()
  $('importError').textContent=''
  $('importer').showModal()
}
$('importForm').onsubmit=async e=>{
  e.preventDefault()
  const file=$('itemFile').files[0]
  const name=$('pieceName').value.trim()
  if(!name||!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>12*1024*1024){
    $('importError').textContent='Enter a name and choose a JPEG, PNG or WebP up to 12 MB.'
    return
  }
  const url=URL.createObjectURL(file)
  const img=new Image()
  img.src=url
  try{await img.decode()}catch{
    URL.revokeObjectURL(url)
    $('importError').textContent='Choose a readable photo.'
    return
  }
  if(!$('importer').open){URL.revokeObjectURL(url);return}
  const kind=$('kind').value
  const [w,h,y]=defaults[kind]
  $('importer').close()
  adjust(null,{id:'custom'+(++serial),name,kind,url,w,h,x:0,y})
}
function adjust(id,data){
  draft=data||{...custom.get(id)}
  $('adjustName').textContent=draft.name
  $('detach').hidden=!id||!pieces().includes(id)
  const update=()=>{
    const state=structuredClone(outfit)
    if(draft.kind==='dress'){state.mode='dress';delete state.over.top;delete state.over.bottom}
    if(['top','bottom'].includes(draft.kind)){state.mode='separate';delete state.over.dress}
    $('customPreview').innerHTML=avatarArt(state,false,draft)
  }
  for(const key of ['w','h','x','y']){
    const input=$('c'+key)
    input.value=draft[key]
    input.oninput=()=>{draft[key]=Number(input.value);update()}
  }
  update()
  $('adjust').showModal()
}
$('apply').onclick=()=>{
  custom.set(draft.id,draft)
  wear(draft.id)
  $('adjust').close()
}
$('detach').onclick=()=>{
  delete outfit.over[draft.kind]
  $('adjust').close()
  render()
}
$('adjust').onclose=()=>{
  if(!custom.has(draft.id))URL.revokeObjectURL(draft.url)
  $('customPreview').replaceChildren()
}
const fabric = {
  teal:[167,100,0.55,0.45,'M90 106L58 123Q35 146 14 403L52 409L84 230L76 288L2 799Q158 868 330 798L242 282L230 207L267 407L302 400L261 142Q258 120 217 103L153 163Z'],
  rose:[470,99,0.51,0.45,'M407 102Q374 110 368 137L314 396L342 406L395 206L352 714L375 718L375 836H449L459 722H479L493 836H563L555 717L598 711L549 212L595 405L626 394L575 140Q565 109 522 97L476 158Z'],
  ink:[782,82,0.52,0.36,'M744 101L709 116Q677 124 663 223L640 289L675 315L714 228L621 803Q778 866 940 803L846 228L889 314L933 288L909 226Q890 118 865 116L822 98L807 84L783 140L759 84Z'],
  rust:[1097,105,0.55,0.39,'M1014 111Q978 125 958 212L967 238L1016 259L1032 222L1033 306L947 761Q1094 824 1248 769L1163 305L1161 229L1182 257L1235 238Q1250 163 1175 111L1155 113L1141 163H1050L1038 107Z']
}

function fitPreview(){
  $('sample').innerHTML=avatarArt(outfit)
  let art=''
  if(outfit.mode==='dress'&&!outfit.over.dress){
    const [x,y,w,h,path]=fabric[outfit.dress]
    art+='<g transform="translate(180 103) scale('+w+' '+h+') translate(-'+x+' -'+y+')">'+slice('pieces',0,0,path)+'</g>'
  }else if(outfit.mode==='separate'){
    const x=[103,303,501,701]
    const top=slots.top.indexOf(outfit.top),bottom=slots.bottom.indexOf(outfit.bottom)
    const outline=[
      'M-24 200Q-18 246 23 231L28 200L86 234L100 380L92 461H79L65 417H35L26 390H-26L-33 418H-65L-79 461H-94L-101 378L-85 234Z',
      'M-23 203L0 259L25 203L83 234L97 374L67 377L58 387H-58L-66 377L-97 374L-83 235Z',
      'M-32 215Q0 248 32 215L83 235L97 304L63 310L56 389H-56L-63 310L-97 304L-83 235Z',
      'M-35 219Q0 250 35 219L84 239L97 454H83L59 335L55 387H-55L-59 335L-83 454H-97L-84 239Z'
    ]
    if(!outfit.over.bottom)art+=slice('separates',x[bottom],0,'M-58 390H58L72 558L67 830H14L0 525L-14 830H-65L-72 558Z','translate(180 -4) scale(.51 .53)')
    if(!outfit.over.top)art+=slice('separates',x[top],0,outline[top],'translate(180 -4) scale(.56 .53)')
  }
  if(!outfit.over.shoe)art+=slice('separates',[103,303,501,701][slots.shoe.indexOf(outfit.shoe)],0,'M-45 878H-12V903H-48ZM12 878H45L48 903H12Z','translate(180 -12) scale(.65 .53)')
  $('layers').innerHTML=art+'<g transform="translate(180 -4) scale(.53)">'+customArt(outfit)+'</g>'
}
function photoChoices(){
  const select=$('swap')
  select.replaceChildren(new Option('Change a piece…',''))
  for(const key of Object.keys(label)){
    const options=[...(slots[key]||[]),...Array.from(custom.keys()).filter(id=>slotOf(id)===key)]
    if(!options.length)continue
    const group=document.createElement('optgroup')
    group.label=label[key]
    for(const id of options){
      const active=pieces().includes(id)
      const opt=new Option((active?'✓ ':'')+nameOf(id),id)
      opt.disabled=unavailable.has(id)
      group.append(opt)
    }
    select.append(group)
  }
}
$('swap').onchange=()=>{
  if(!$('swap').value)return
  wear($('swap').value)
  fitPreview()
  photoChoices()
}
$('try').onclick=()=>{fitPreview();photoChoices();$('fitting').showModal()}
$('done').onclick=()=>$('fitting').close()
const sliders=['width','height','x','y']
function position(){
  $('layers').setAttribute('transform','translate('+(180+Number($('x').value))+' '+(250+Number($('y').value))+') scale('+$('width').value/100+' '+$('height').value/100+') translate(-180 -250)')
}
sliders.forEach(i=>$(i).oninput=position)
$('restore').onclick=()=>{sliders.forEach(i=>$(i).value=$(i).defaultValue);position()}
$('show').onchange=()=>{$('layers').style.display=$('show').checked?'':'none'}
$('upload').onclick=()=>$('file').click()
const message=$('privacy').textContent
let photoURL
function clearPhoto(){
  if(photoURL)URL.revokeObjectURL(photoURL)
  photoURL=null
  $('file').value=''
  $('photo').removeAttribute('src')
  $('photo').hidden=$('tune').hidden=true
  $('canvas').setAttribute('hidden','')
  $('sample').hidden=false
  $('privacy').textContent=message
  $('upload').textContent='Choose photo'
  $('restore').click()
}
$('remove').onclick=clearPhoto
$('fitting').onclose=clearPhoto
window.addEventListener('pagehide',clearPhoto)
$('file').onchange=()=>{
  const file=$('file').files[0]
  if(!file)return
  clearPhoto()
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>12*1024*1024){
    $('privacy').textContent='Choose a JPEG, PNG or WebP of 12 MB or less.'
    return
  }
  const url=photoURL=URL.createObjectURL(file)
  $('photo').onload=()=>{
    if(photoURL!==url)return
    $('photo').hidden=$('tune').hidden=false
    $('canvas').removeAttribute('hidden')
    $('sample').hidden=true
    $('upload').textContent='Change photo'
    $('show').checked=true
    $('show').onchange()
  }
  $('photo').onerror=()=>{if(photoURL===url){clearPhoto();$('privacy').textContent='Unable to read that photo. Try another file.'}}
  $('photo').src=url
}
enableFittingGestures()
choose(2)
