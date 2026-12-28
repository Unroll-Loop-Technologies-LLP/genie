'use strict'
const el = id => document.getElementById(id)
const scene = new THREE.Scene()
const camera = new THREE.OrthographicCamera(-.98,.98,1.96,-1.96,.01,30)
camera.position.set(0,1.96,7)
camera.lookAt(0,1.85,0)
const avatar = new THREE.Group()
avatar.name='Genie'
scene.add(avatar)
const halves=[-1,1]
const tau=Math.PI*2
const colours=new Map()
const hair='#2d1c24',gold='#e6a63a',eyes='#26171e'
let skin
function material(hex){
  if(!colours.has(hex))colours.set(hex,new THREE.MeshStandardMaterial({
    color:hex,roughness:hex===gold ? .4:.82,metalness:hex===gold ? .28:0,side:THREE.DoubleSide
  }))
  return colours.get(hex)
}
function layer(name){
  const g=new THREE.Group()
  g.name=name
  avatar.add(g)
  return g
}
function mesh(parent,geo,colour){
  const m=new THREE.Mesh(geo,material(colour))
  parent.add(m)
  return m
}
const ballGeometry=new THREE.SphereGeometry(1,32,20)
function oval(parent,colour,x,y,z,rx,ry,rz){
  const m=mesh(parent,ballGeometry,colour)
  m.position.set(x,y,z)
  m.scale.set(rx,ry,rz)
  return m
}
function line(parent,colour,points,radius){
  const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)))
  return mesh(parent,new THREE.TubeGeometry(path,24,radius,8,false),colour)
}
// Horizontal rings describe a surface. Each row gives height, width radius,
// depth radius, optional centre coordinates, and the amplitude of fabric folds.
function surface(parent,colour,rows){
  const pos=[],indices=[],n=72
  rows.forEach(([y,rx,rz,cx=0,cz=0,fold=0],i)=>{
    for(let j=0;j<n;j++){
      const a=tau*j/n,f=1+fold*Math.cos(12*a)
      pos.push(cx+Math.sin(a)*rx*f,y,cz+Math.cos(a)*rz*f)
      const k=i*n+j,next=i*n+(j+1)%n
      if(i)indices.push(k-n,next-n,k,k,next-n,next)
    }
  })
  const g=new THREE.BufferGeometry()
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return mesh(parent,g,colour)
}
function head(body){
  // Shared face, ears, hair and neck retain the same coordinates for every look.
  oval(body,skin,0,2.68,0,.132,.215,.128)
  surface(body,skin,[[2.71,.07,.09,0,.09],[2.75,.165,.20,0,.074],[2.82,.237,.259,0,.04],[2.93,.302,.305,0,.015],[3.05,.322,.319],[3.21,.324,.307],[3.36,.272,.26],[3.44,.1,.13],[3.45,.01,.01]])
  oval(body,hair,0,3.25,-.092,.369,.382,.33)
  oval(body,hair,0,3.03,-.19,.34,.355,.265)
  oval(body,hair,0,3.43,-.346,.236,.24,.218)
  oval(body,'#533037',0,3.53,-.368,.182,.122,.15)
  oval(body,gold,0,3.426,-.197,.215,.036,.205)
  for(const s of halves){
    oval(body,skin,s*.312,2.963,-.008,.065,.101,.06)
    if(!globalThis.genieFit){
    oval(body,gold,s*.345,2.884,.039,.021,.026,.022)
    oval(body,gold,s*.347,2.833,.036,.037,.046,.037)
    }
    const bang=oval(body,hair,s*.164,3.355,.16,.211,.106,.148)
    bang.rotation.z=-s*.61
    oval(body,hair,s*.31,3.183,.04,.043,.185,.124).rotation.z=s*.15
    const x=s*.13
    oval(body,'#fff1de',x,3.018,.289,.075,.058,.038).rotation.y=s*.4
    oval(body,eyes,x,3.022,.315,.051,.058,.028)
    oval(body,'#ffffff',x-.015,3.045,.341,.014,.014,.006)
    line(body,hair,[[s*.056,3.047,.314],[s*.119,3.083,.301],[s*.178,3.067,.272],[s*.212,3.078,.243]],.011)
    line(body,hair,[[s*.067,3.142,.312],[s*.137,3.164,.287],[s*.197,3.149,.251]],.012)
  }
  oval(body,skin,0,2.937,.31,.034,.032,.033)
  oval(body,'#ab303e',0,3.154,.319,.015,.015,.009)
  line(body,'#852f38',[[-.079,2.852,.294],[-.028,2.831,.304],[.025,2.831,.304],[.079,2.852,.294]],.011)
}
function legsAndShoes(body,clothes,footwear,s,rose){
  const x=.166*s
  // The garment never supplies any part of the skin or calf.
  surface(body,skin,[[.049,.063,.07,x],[.163,.071,.081,x],[.29,.071,.074,x],[.54,.105,.11,x,-.018],[.84,.115,.12,x,.005],[1.02,.11,.115,x,.015],[1.42,.14,.132,x],[1.73,.148,.141,x]])
  oval(body,skin,x,.099,.053,.082,.073,.145)
  if(rose)surface(clothes,globalThis.genieFit?.bottom||'#a64159',[[.239,.115,.114,x],[.285,.112,.114,x],[.61,.125,.144,x],[1,.14,.147,x],[1.73,.163,.167,x]])
  const mode=el('shoes').value,white=mode==='white',tan=mode==='tan'
  const colour=white?'#fffdfa':tan?'#9b512c':mode==='black'?'#272932':gold
  surface(footwear,white?'#d6d0c9':'#4a2c24',[[.015,0,0,x,.066],[.016,.101,.177,x,.066],[.04,.112,.188,x,.066],[white ? .083:.059,.111,.186,x,.066]])
  surface(footwear,colour,[[.04,.109,.185,x,.066],[.083,.115,.187,x,.066],[.115,.107,.179,x,.057],[.141,.1,.139,x,.025],[white ? .193:.154,.079,.089,x,-.005]])
  if(tan){
    oval(footwear,'#733719',x,.139,.145,.097,.012,.026)
    oval(footwear,gold,x,.151,.146,.043,.009,.012)
  }else if(white){
    for(let i=0;i<3;i++)oval(footwear,'#d1c8bd',x,.138+.015*i,.141-.03*i,.068,.009,.009)
  }else oval(footwear,'#fff1ac',x,.137,.161,.034,.021,.024)
}
function assemble(){
  avatar.traverse(m=>{if(m.geometry&&m.geometry!==ballGeometry)m.geometry.dispose()})
  avatar.clear()
  skin=el('tone').value
  const look=el('look').value,rose=look==='rose',teal=look==='teal',blue=look==='blue'
  const body=layer('Body'),clothes=layer('Clothes '+look),footwear=layer('Shoes '+el('shoes').value)
  const fit=globalThis.genieFit
  const cloth=fit?.colour|| (rose?'#ce5871':teal?'#08716e':'#314575')
  const trim=fit?.bottom?cloth:blue?'#bec7dc':teal?gold:'#ffcf9a'
  head(body)
  if(fit)fit.equip()
  const hem=fit?.bottom?1.70:rose?1.005:teal ? .295:.688
  const width=rose ? .391:teal ? .566:.482
  const depth=width*.73,fold=teal ? .055:.018
  surface(clothes,cloth,[[hem,width,depth,0,0,fold],[hem+.11,width-.013,depth-.011,0,0,fold],[fit?.bottom?1.82:1.65,.349,.236],[1.85,.323,.211],[2.065,.255,.186],[2.16,.269,.191],[2.35,.335,.245,0,.016],[2.48,.35,.196],[2.55,.312,.171],[2.61,.134,.135]])
  for(const d of [.017,.058]){
    const r=width-.118*d+.003
    surface(clothes,trim,[[hem+d,r,depth-.1*d+.003,0,0,fold],[hem+d+.015,r,depth-.1*d+.003,0,0,fold]])
  }
  surface(clothes,trim,[[2.591,.201,.153],[2.616,.139,.14]])
  if(!rose)surface(clothes,blue?'#172342':gold,[[2.046,.27,.203],[2.106,.27,.201]])
  for(const s of halves){
    legsAndShoes(body,clothes,footwear,s,rose)
    const sleeve=blue?2.034:1.772
    surface(body,skin,[[1.557,.044,.053,s*.475,.078],[1.76,.061,.067,s*.467,.032],[2.047,.083,.085,s*.44,-.024],[2.42,.084,.095,s*.328]])
    oval(body,skin,s*.477,1.532,.082,.06,.113,.068)
    oval(body,skin,s*.432,1.558,.128,.029,.063,.032).rotation.z=-s*.28
    const cx=(blue ? .438:.466)*s,cz=blue?-.02:.038
    surface(clothes,cloth,[[sleeve,.08,.089,cx,cz],[2.096,.101,.108,s*.439,-.019],[2.374,.115,.134,s*.368],[2.484,.094,.115,s*.337],[2.545,.039,.059,s*.304]])
    surface(clothes,trim,[[sleeve,.084,.095,cx,cz],[sleeve+.033,.085,.096,cx,cz]])
    line(clothes,trim,[[s*.123,2.602,.106],[s*.08,2.512,.186],[0,2.402,.242]],.012)
  }
  for(let i=0;i<4;i++)oval(clothes,trim,0,[2.36,2.28,2.204,2.135][i],[.261,.241,.219,.198][i],.013,.013,.013)
  if(!blue && !fit?.bottom){
    for(let i=0;i<20;i++){
      const a=tau*i/20,r=1+fold*Math.cos(12*a)
      const dot=oval(clothes,trim,(width-.011)*r*Math.sin(a),hem+.103,(depth-.009)*r*Math.cos(a),.012,.022,.012)
      dot.rotation.y=a
    }
  }
}
const sun=new THREE.DirectionalLight(0xfff1dd,2.15)
sun.position.set(-3,5,4)
const rim=new THREE.DirectionalLight(0xe6eeff,2.2)
rim.position.set(2,2,-4)
scene.add(sun,rim,new THREE.HemisphereLight(0xfff9f2,0xffe3dd,1.66))
const model=el('model'),pixels=el('pixels'),ctx=pixels.getContext('2d',{willReadFrequently:true})
let renderer
function draw(){
  const angle=Number(el('angle').value)
  el('degrees').textContent=angle+'°'
  avatar.rotation.y=angle*Math.PI/180
  renderer.render(scene,camera)
  ctx.clearRect(0,0,64,128)
  ctx.imageSmoothingEnabled=false
  ctx.drawImage(model,0,0,64,128)
  const frame=ctx.getImageData(0,0,64,128)
  for(let i=0;i<frame.data.length;i+=4){
    frame.data[i+3]=frame.data[i+3]>127?255:0
    for(let j=0;j<3;j++)frame.data[i+j]=Math.round(frame.data[i+j]/24)*24
  }
  ctx.putImageData(frame,0,0)
}
function download(blob,name){
  const link=document.createElement('a')
  link.href=URL.createObjectURL(blob)
  link.download=name
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
function run(){
  renderer=new THREE.WebGLRenderer({canvas:model,antialias:true,alpha:true})
  renderer.setSize(512,1024,false)
  assemble()
  draw()
  el('angle').oninput=draw
  document.querySelectorAll('select').forEach(s=>s.onchange=()=>{assemble();draw()})
  document.querySelectorAll('[data-angle]').forEach(b=>b.onclick=()=>{el('angle').value=b.dataset.angle;draw()})
  for(const c of [model,pixels]){
    let start
    c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);start=[e.clientX,+el('angle').value]}
    c.onpointermove=e=>{
      if(!start||!c.hasPointerCapture(e.pointerId))return
      el('angle').value=((start[1]+(e.clientX-start[0])*1.3+900)%360)-180
      draw()
    }
    c.onlostpointercapture=()=>start=null
  }
  el('save2d').onclick=()=>pixels.toBlob(b=>download(b,'genie-sprite.png'))
}
el('save3d').onclick=async()=>{
  if(!avatar.children.length)assemble()
  const copy=avatar.clone()
  copy.rotation.y=0
  // Give the stylised export a nominal 1.68 metre height in glTF units.
  copy.scale.setScalar(1.68/3.655)
  const file=await new THREE.GLTFExporter().parseAsync(copy,{binary:true})
  download(new Blob([file],{type:'model/gltf-binary'}),'genie-avatar.glb')
}
try{run()}catch(error){
  if(renderer)throw error
  el('notice').textContent='This browser needs WebGL 2 to show the previews. You can still download the 3D model.'
  el('save2d').disabled=true
  document.querySelectorAll('select').forEach(s=>s.onchange=assemble)
}
