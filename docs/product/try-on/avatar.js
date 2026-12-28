const crops = {
  bomber:[5,10,335,365],blue:[346,10,295,365],green:[645,10,300,365],stripe:[947,10,306,365],
  trouser:[66,392,230,606],jean:[370,392,235,606],sand:[668,392,231,606],cargo:[955,392,260,606],
  white:[410,1010,420,244],
  teal:[0,12,334,840], rose:[312,12,316,840], ink:[617,12,326,840], rust:[944,12,310,840],
  gold:[0,907,413,347], black:[419,907,404,347], tan:[834,907,420,347]
}
let viewId=0
function imageView(sheet,box,cls='',points){
  const [width,height] = [1254,1254]
  const [x,y,w,h]=box
  const mask=points?'<polygon points="'+points+'"/>':'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'"/>'
  const id='crop'+(++viewId)
  return '<svg aria-hidden="true" class="art '+cls+'" viewBox="'+box.join(' ')+'"><defs><clipPath id="'+id+'">'+mask+'</clipPath></defs><image width="'+width+'" height="'+height+'" href="try-on/'+sheet+'.png" clip-path="url(#'+id+')"/></svg>'
}
function product(id){
  // The outer edges of the garments extend below neighbouring sleeves.
  const clips = {
    teal:'0,12 305,12 308,410 281,420 334,790 334,852 0,852',
    rose:'310,12 631,12 631,416 602,480 613,852 338,852 338,490 310,413',
    ink:'635,12 943,12 943,852 614,852 614,513 635,418'
  }
  return imageView(['teal','rose','ink','rust','gold','black','tan'].includes(id)?'pieces':'basics',crops[id],crops[id][1]>900?'footwear':'',clips[id])
}

// All coordinates are in the source sheets. One aligned pose, a fixed face,
// and separate clip regions for waist, ankles, and full-length garments.
function slice(sheet, centre, offset, path, transform=''){
  const size=sheet==='pieces'?'width="1254" height="1254"':'width="803" height="1958"'
  const id='slice'+(++viewId)
  return '<g transform="'+transform+'"><defs><clipPath id="'+id+'"><path d="'+path+'"/></clipPath></defs><g clip-path="url(#'+id+')"><image x="'+(-centre)+'" y="'+(-offset)+'" '+size+' href="try-on/'+sheet+'.png"/></g></g>'
}
// Trace the actual lower edges of the clothes in each pose. These paths run
// right to left so the fabric can sit in front of the entire leg and shoe.
const hems = {
  teal: ['L120 835L55 837Q23 840 0 841L-56 841L-103 840',
         'L120 834L55 841Q0 846 -50 844L-103 840'],
  rose: ['V820L47 822Q27 828 6 823L-10 822Q-30 829 -51 822L-68 820',
         'V825L43 828Q23 832 5 827L-9 827Q-28 832 -48 828L-68 825'],
  ink: ['L99 765L54 762Q36 772 5 765L-12 766Q-30 771 -47 766L-107 769',
        'L99 765L50 771Q28 773 0 770Q-27 775 -57 769L-107 768'],
  rust: ['V758L42 754L1 755L-5 748L-12 754L-50 757L-100 757',
         'V764L46 760Q22 766 -1 758L-8 759L-48 763L-100 765'],
  trouser: ['L91 826Q42 840 10 829H-10Q-43 839 -91 825',
            'L91 839Q42 851 11 843H-10Q-39 849 -91 839'],
  jean: ['L91 827Q34 843 4 829H-9Q-39 843 -91 827',
         'L91 844Q41 861 4 847H-8Q-37 861 -91 844'],
  sand: ['L91 828Q48 840 10 831H-10Q-52 839 -91 832',
         'L91 844Q45 856 9 846H-9Q-47 855 -91 843'],
  cargo: ['L91 838Q49 853 9 842H-11Q-44 854 -91 838',
          'L91 857Q38 873 7 859H-9Q-39 874 -91 855']
}

// Start with an uninterrupted pair of calves. The two flat-shoe photos have
// cropped trousers, so register their ankles separately and feather only the
// overlap below the cuffs. No shoe layer ever includes another garment.
function legs(shoe, rear, spread){
  const offset=rear?978:0
  const sneakers=shoe==='white'
  const centre=sneakers ? 701 : 498
  const flats=shoe==='black'||shoe==='gold'
  const gold=shoe==='gold'
  const fadeStart=gold?846:833
  const fadeEnd=gold?861:855
  let html=''
  const id='ankle'+(++viewId)
  if(flats){
    html+='<defs><linearGradient id="'+id+'Fade" x1="0" x2="0" y1="'+fadeStart+'" y2="'+fadeEnd+'" gradientUnits="userSpaceOnUse"><stop stop-color="white" stop-opacity="0"/><stop offset="1" stop-color="white"/></linearGradient><mask id="'+id+'" maskUnits="userSpaceOnUse" x="-95" y="810" width="190" height="140"><rect x="-95" y="810" width="190" height="140" fill="url(#'+id+'Fade)"/></mask></defs>'
  }
  if(spread){
    // Extend the contact shadow between the shoes across the wider stance.
    const middle=gold ? (rear ? 101 : 105) : shoe==='black' ? 300 : centre
    html+=slice('dresses',middle,offset,'M-1 868H1V940H-1Z','scale('+(spread+1)+' 1)')
  }
  for(const side of [-1,1]){
    const left=side<0
    const a=left?-86:0,b=left?0:86
    const region=(y,end)=>'M'+a+' '+y+'H'+b+'V'+end+'H'+a+'Z'
    html+='<g transform="translate('+side*spread+' 0)">'
    // The shortest skirt needs a little more of the shin above the ankle.
    if(!spread)html+=slice('dresses',centre,offset,region(776,810),'translate(0 809) scale(1 2) translate(0 -809)')
    html+=slice('dresses',centre,offset,region(808,flats?fadeEnd:942))
    if(flats){
      const origin=gold?103:302
      const shift=gold ? (rear ? [2,1] : [-3,-2]) : (rear ? [1,3] : [2,2])
      const x=shift[left?0:1]
      html+='<g mask="url(#'+id+')">'+slice('dresses',origin-x,offset,region(fadeStart,942))+'</g>'
    }
    html+='</g>'
  }
  return html
}

function avatarArt(state,rear=false,preview=null){
  const dress=slots.dress.indexOf(state.dress)
  const top=slots.top.indexOf(state.top)
  const bottom=slots.bottom.indexOf(state.bottom)
  const off=rear?978:0
  const x=[103,303,501,701]
  const hem=hems[state.mode==='dress'?state.dress:state.bottom][Number(rear)]
  let art=legs(state.shoe,rear,state.mode==='dress'?0:8)
  if(state.mode==='dress'){
    const dx=[103,302,502,701]
    const sides=[
      'M-103 125H98V580',
      'M-100 125H100V555L88 700H68',
      'M-101 125H99V700',
      'M-97 125H102'
    ]
    const close=['Z','V700H-92V578L-100 560Z','V730L-101 690Z','V580L-97 565Z']
    art+=slice('dresses',dx[dress],off,sides[dress]+hem+close[dress])
  }else{
    const waist=rear?[412,388,392,390]:[388,391,390,387]
    const split=waist[top]
    const start=bottom===0?(rear?416:423):waist[bottom]
    const shift='translate(0 '+split+') scale(1 '+((849-split)/(849-start))+') translate(0 '+(-start)+')'
    const edge=start-(bottom===0?1:4)
    art+=slice('separates',x[bottom],off,'M-67 '+edge+'H67L77 445L97 459V566'+hem+'L-97 566V459L-77 445Z',shift)
    // Keep the sleeve edge with the top. The jacket also overlaps the waistband.
    const join=top===0&&!rear?'L65 417L34 421L30 387L-30 387L-34 420L-66 416':
      'L60 '+split+'Q0 '+(split+(rear?-2:5))+' -60 '+split
    const width=top===0?102:99
    const sleeveL=top===0?'-66 '+split+'L-75 434L-77 480':'-63 '+split+'L-77 435L-79 480'
    const sleeveR=top===0?'75 480L73 436L65 ':'78 480L76 436L63 '
    const outline='M-'+width+' 75H'+width+'V480L'+sleeveR+(split+2)+join+'L'+sleeveL+'H-'+width+'Z'
    art+=slice('separates',x[top],off,outline)
  }
  // Use one face for every combination.
  const head=state.mode==='dress'?'translate(0 56) scale(.925)':''
  art+=slice('separates',103,off,'M-64 74H64V192H-64Z',head)
  const scale=state.mode==='dress'?'translate(0 -57) scale(1.06)':''
  return '<svg class="art" viewBox="-146 74 292 857" aria-hidden="true"><g transform="'+scale+'">'+art+'</g>'+customArt(state,preview)+'</svg>'
}
function customArt(state,preview){
  return ['bottom','top','dress','shoe','extra'].map(slot=>{
    const item=preview?.kind===slot?preview:custom.get(state.over[slot])
    if(!item)return ''
    const {url,w,h,x,y}=item
    return '<image href="'+url+'" x="'+(x-w/2)+'" y="'+(y-h/2)+'" width="'+w+'" height="'+h+'" preserveAspectRatio="none"/>'
  }).join('')
}
