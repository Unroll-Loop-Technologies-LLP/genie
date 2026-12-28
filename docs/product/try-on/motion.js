'use strict'

// Desktop rails loop around the avatar. On phones the same buttons form
// native scroll-snap lists, leaving vertical scrolling to the browser.
const phone = matchMedia('(max-width:700px)')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const easing='cubic-bezier(.22,.8,.26,1)'
const rowTitles={top:'Tops',bottom:'Bottoms',dress:'Dresses & sets',shoe:'Shoes'}
function gestureHint(){
  return phone.matches?'':'Scroll either row, drag a piece onto your avatar or tap to wear'
}
function motion(el,frames,duration=420){
  if(reduced.matches || !el.animate)return
  return el.animate(frames,{duration,easing})
}
function cycle(row,delta){
  const root=document.getElementById(row)
  const slot=root.dataset.slot
  const options=slots[slot].filter(id=>!unavailable.has(id))
  if(!options.length)return
  const index=options.indexOf(outfit[slot])
  const next=index<0?(delta>0?0:options.length-1):(index+delta+options.length)%options.length
  wear(options[next])
}

function itemButton(row,id,slot){
  const b=button(row,'',()=>wear(id),'item '+(slot==='shoe'?'shoe':slot==='dress'?'gown':''))
  b.dataset.id=id
  b.innerHTML='<span class="visual">'+product(id)+'</span><span class="itemCaption">'+nameOf(id)+'</span>'
  b.ondragstart=e=>{
    if(phone.matches){e.preventDefault();return}
    e.dataTransfer.effectAllowed='copy'
    e.dataTransfer.setData('text/plain',id)
    $('avatar').classList.add('target')
  }
  b.ondragend=clearDrop
  b.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return
    e.preventDefault()
    cycle(row,['ArrowLeft','ArrowUp'].includes(e.key)?-1:1)
    $(row).querySelector('[aria-pressed=true]')?.focus({preventScroll:true})
  }
  return b
}
function rail(row,slot){
  const root=$(row), ids=slots[slot]
  const rebuild=root.dataset.slot!==slot
  if(rebuild){
    root.dataset.slot=slot
    $(row+'Label').innerHTML=rowTitles[slot]+'<small>'+ids.length+' pieces</small>'
    root.replaceChildren()
    for(const id of ids)itemButton(row,id,slot)
  }
  const selected=outfit[slot]
  const moved=root.dataset.selected!==selected
  root.dataset.selected=selected
  const cards=Array.from(root.children)
  const rotate=!phone.matches&&!rebuild&&moved&&!reduced.matches
  const from=rotate?cards.map(b=>b.getBoundingClientRect()):[]
  const index=ids.indexOf(selected)
  cards.forEach((b,i)=>{
    const id=ids[i],active=selected===id&&!outfit.over[slot]
    const place=(i-index+1+ids.length)%ids.length
    b.dataset.place=place
    b.style.setProperty('--col',[1,2,4,5][place])
    b.disabled=unavailable.has(id)
    b.draggable=!b.disabled&&!phone.matches
    b.title=wardrobe[id][1]+(b.disabled?' · In laundry':'')
    if(b.getAttribute('aria-pressed')!==String(active)){
      b.setAttribute('aria-pressed',active)
      b.lastChild.innerHTML=(active?icon('check'):'')+nameOf(id)
      if(active)motion(b.lastChild.firstChild,[{transform:'scale(.3)'},{transform:'scale(1.18)',offset:.65},{transform:'scale(1)'}],350)
    }
    if(rotate||rebuild)b.getAnimations().forEach(a=>a.cancel())
    if(rebuild)motion(b,[{opacity:0,transform:'translateY(16px)'},{opacity:b.disabled ? .4 : 1,transform:'none'}],320+i*40)
  })
  if(phone.matches && (moved||rebuild)){
    const card=cards[index]
    const left=card.offsetLeft-(root.clientWidth-card.offsetWidth)/2
    root.scrollTo({left,behavior:reduced.matches||rebuild?'instant':'smooth'})
  }else if(rotate){
    const bounds=cards.map(b=>b.getBoundingClientRect())
    cards.forEach((b,i)=>slideCard(b,from[i],bounds[i],root.clientWidth))
  }
}
function slideCard(card,start,end,width){
  const scale=end.width/card.offsetWidth
  if(!scale)return
  const x=(start.left+start.width/2-end.left-end.width/2)/scale
  const y=(start.top+start.height/2-end.top-end.height/2)/scale
  const opacity=card.disabled ? .4 : 1
  const first={transform:'translate('+x+'px,'+y+'px) scale('+start.width/end.width+')',opacity}
  const last={transform:'none',opacity}
  if(Math.abs(x*scale)>width*.58){
    // Exit at the near edge and re-enter at the opposite edge without
    // sweeping a wrapped garment across the entire room.
    const edge=Math.sign(x)*width*.13/scale
    motion(card,[first,
      {transform:'translateX('+(x+edge)+'px) scale(.68)',opacity:0,offset:.28},
      {transform:'translateX('+(-edge)+'px) scale(.68)',opacity:0,offset:.30},last],490)
  }else if(Math.abs(x*scale)>width*.30){
    motion(card,[first,{transform:'translateX('+(x*.5)+'px) scale(1.04)',opacity:0,offset:.45},last],510)
  }else motion(card,[first,last],480)
}

let lastView='',lastSide
function showAvatar(state,rear){
  const key=[state.mode,state.top,state.bottom,state.dress,state.shoe,rear,JSON.stringify(state.over),
    ...Object.values(state.over).map(id=>JSON.stringify(custom.get(id)))].join('|')
  if(key===lastView)return
  const box=$('avatar'),old=box.lastElementChild,turning=lastSide!==rear
  lastView=key
  lastSide=rear
  for(const node of Array.from(box.children))if(node!==old)node.remove()
  box.insertAdjacentHTML('beforeend',avatarArt(state,rear))
  const fresh=box.lastElementChild
  if(!old)return
  old.setAttribute('aria-hidden','true')
  old.getAnimations().forEach(a=>a.cancel())
  // Only the incoming image fades. The identical face remains stationary.
  const transition=motion(fresh,[{opacity:0},{opacity:1}],turning?320:245)
  if(transition)transition.onfinish=()=>old.remove()
  else old.remove()
}
function clearDrop(){
  $('avatar').classList.remove('target','dragOver')
}

function enableFittingGestures(){
  const studio=$('studio'),avatar=$('avatar')
  function zone(y){
    const rect=avatar.getBoundingClientRect()
    return y<rect.top+rect.height*.46?'upper':'lower'
  }
  // One wheel notch changes one item. Accumulate smaller trackpad deltas,
  // then allow another step during a sustained swipe without chasing its tail.
  const wheels={upper:{},lower:{}}
  studio.addEventListener('wheel',e=>{
    if(phone.matches||e.ctrlKey||e.metaKey||e.target.closest('.avatarTools'))return
    if(innerHeight<570 && !e.target.closest('.item'))return
    const row=e.target.closest('.rail')?.id||zone(e.clientY)
    const value=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY
    if(!value)return
    e.preventDefault()
    const now=performance.now(),state=wheels[row],direction=Math.sign(value)
    if(state.direction!==direction||now-state.time>150){
      state.total=0
      state.ready=0
      state.direction=direction
    }
    state.time=now
    if(now<state.ready)return
    state.total+=Math.abs(value)*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1)
    if(state.total>=30){
      state.total=0
      state.ready=now+235
      cycle(row,direction)
    }
  },{passive:false})
  let swipe=null
  avatar.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    swipe={x:e.clientX,y:e.clientY,row:zone(e.clientY),id:e.pointerId}
    avatar.setPointerCapture(e.pointerId)
  }
  avatar.onpointermove=e=>{
    if(!swipe||swipe.id!==e.pointerId)return
    const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y
    const horizontal=Math.abs(dx)>14 && Math.abs(dx)>Math.abs(dy)
    avatar.classList.toggle('swiping',horizontal)
    if(horizontal){
      const slot=$(swipe.row).dataset.slot
      const options=slots[slot].filter(id=>!unavailable.has(id))
      const next=options[(options.indexOf(outfit[slot])+(dx<0?1:-1)+options.length)%options.length]
      avatar.style.setProperty('--swipe-y',swipe.row==='upper'?'28%':'70%')
      avatar.dataset.swipe=next?(dx<0?'← ':'')+nameOf(next)+(dx>0?' →':''):'In laundry'
    }
  }
  avatar.onpointerup=e=>{
    if(!swipe||swipe.id!==e.pointerId)return
    const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y
    const {row}=swipe
    swipe=null
    avatar.classList.remove('swiping')
    if(Math.abs(dx)>30&&Math.abs(dx)>Math.abs(dy))cycle(row,dx<0?1:-1)
  }
  avatar.onlostpointercapture=avatar.onpointercancel=()=>{
    swipe=null
    avatar.classList.remove('swiping')
  }
  avatar.ondragover=e=>{e.preventDefault();avatar.classList.add('dragOver')}
  avatar.ondragleave=()=>avatar.classList.remove('dragOver')
  avatar.ondrop=e=>{
    e.preventDefault()
    clearDrop()
    const id=e.dataTransfer.getData('text/plain')
    if(Object.hasOwn(wardrobe,id))wear(id)
  }
  phone.addEventListener('change',()=>{
    for(const row of ['upper','lower']){
      $(row).getAnimations({subtree:true}).forEach(a=>a.cancel())
      delete $(row).dataset.selected
    }
    render()
  })
}
