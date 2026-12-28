const $=id=>document.getElementById(id)
const lines=[
  ['Everything you own,','one question away.','Recommended · Product introduction'],
  ['Ask anything','and get it.','Original · Broad assistant promise'],
  ['Know what you own.','Find where it is.','Direct · First-time onboarding']
]
const voice={
  en:['Where’s my charger?','You last confirmed your 65W charger was in your blue backpack.','Blue backpack','Front pocket','Confirmed by you · Yesterday, 8:15 pm','Found it','Move item','Ask Genie…'],
  hi:['मेरा चार्जर कहाँ है?','पिछली बार आपने नीले बैग की आगे वाली जेब बताई थी।','नीला बैग','आगे की जेब','आपने कल रात 8:15 बजे पुष्टि की थी','मिल गया','जगह बदलें','Genie से पूछें…'],
  mix:['Mera charger kahan hai?','Pichhli baar aapne blue backpack ki front pocket batayi thi.','Blue backpack','Aage ki pocket','Kal raat 8:15 baje aapne confirm kiya','Mil gaya','Jagah badlein','Genie se poochho…']
}
const notes={
  pocket:'Recommended for Genie. The face represents the assistant. The box represents everything you keep, from a kitchen purchase to a favourite jacket.',
  trace:'Choose this if you want to lead with finding things. A pin is easy to recognise, though it can suggest live GPS tracking.',
  wish:'Choose this if you want to lead with the name. The lamp makes Genie easy to remember, though it says less about personal inventory.'
}
let route='pocket',line=0,dark=false
function language(){
  const key=$('language').value
  $('sample').lang=key==='mix'?'hi-Latn':key
  $('ask').lang=$('sample').lang
  const ids=['question','answer','itemName','place','confirmed','found','move','ask']
  ids.forEach((id,i)=>$(id).textContent=voice[key][i])
}
function display(){
  const p=palettes[route],path='logos/'+route,icon='icons/'+route
  Object.entries(p).forEach(([key,value])=>document.documentElement.style.setProperty('--'+key,value))
  document.querySelectorAll('#routes button').forEach((b,i)=>{
    b.setAttribute('aria-pressed',b.dataset.id===route)
    if(b.dataset.id===route)$('index').textContent='0'+(i+1)+'  /  '+p.name
  })
  $('rationale').textContent=notes[route]
  $('headerLogo').src=$('onLight').src=path+'-colour.svg'
  $('logo').src=$('onDark').src=path+'-reverse.svg'
  $('phoneLogo').src=path+(dark?'-reverse.svg':'-colour.svg')
  $('avatar').src=path+(dark?'-mark-reverse.svg':'-mark-colour.svg')
  document.querySelector('.phone').classList.toggle('dark',dark)
  $('theme').title='Preview '+(dark?'light':'dark')+' mode'
  $('theme').setAttribute('aria-label',$('theme').title)
  $('theme').firstChild.firstChild.setAttribute('href',dark?'#sun':'#moon')
  $('colours').replaceChildren()
  for(const key of ['primary','accent','tint','paper','ink']){
    const a=document.createElement('div')
    a.className='swatch'
    a.innerHTML='<i style="background:'+p[key]+'"></i>'+p[key]
    $('colours').append(a)
  }
  $('assetTitle').textContent=p.name+' · Select a lockup to download the SVG.'
  $('lightAsset').href=path+'-colour.svg'
  $('darkAsset').href=path+'-reverse.svg'
  $('iconLink').href=icon+'-1024.png'
  $('markLink').href=path+'-mark-colour.svg'
  $('cssLink').href='system/'+route+'.css'
  $('jsonLink').href='system/'+route+'.json'
  $('icons').innerHTML=[128,64,32,24].map(size=>'<a download href="'+icon+'-'+(size)+'.png"><img width="'+size+'" alt="'+p.name+' icon" src="'+icon+'.svg"><br>'+size+' px</a>').join('')
}
function showLine(){
  $('promise').innerHTML=lines[line][0]+'<span>'+lines[line][1]+'</span>'
  Array.from($('taglines').children).forEach((b,i)=>b.setAttribute('aria-pressed',i===line))
}
function preview(){
  document.querySelector('.board').scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'})
}
lines.forEach(([a,b,usage],i)=>{
  const btn=document.createElement('button')
  btn.innerHTML='<span><strong>'+a+' '+b+'</strong><small>'+usage+'</small></span><i><svg><use href="#check"/></svg></i>'
  btn.onclick=()=>{line=i;showLine();preview()}
  $('taglines').append(btn)
})
document.querySelectorAll('#routes button').forEach(btn=>{
  btn.onclick=()=>{route=btn.dataset.id;display();preview()}
})
$('theme').onclick=()=>{dark=!dark;display()}
$('language').onchange=language
display()
language()
showLine()
