// Static, fictional wardrobe shared by the two local walkthroughs.
const wardrobe = {
  bomber: ['Cherry bomber', 'Wardrobe · Rail 2', 'Myntra', '#a52033'],
  blue: ['Sky shirt', 'Wardrobe · Rail 1', 'Ajio', '#abc5ea'],
  green: ['Forest tee', 'Dresser · Top', 'Local shop', '#21513e'],
  stripe: ['Breton top', 'Dresser · Top', 'Myntra', '#e1ddd4'],
  trouser: ['Black trousers', 'Wardrobe · Rail 1', 'Myntra', '#212025'],
  jean: ['Indigo jeans', 'Dresser · Lower', 'Ajio', '#164068'],
  sand: ['Sand trousers', 'Wardrobe · Rail 1', 'Local boutique', '#d4bfa6'],
  cargo: ['Olive cargos', 'Dresser · Lower', 'Ajio', '#696b4f'],
  white: ['White sneakers', 'Shoe rack · Lower', 'Myntra', '#eee'],
  teal: ['Teal anarkali', 'Wardrobe · Rail 1', 'Myntra', '#096961'],
  rose: ['Rose kurta set', 'Wardrobe · Rail 2', 'Local boutique', '#ac495a'],
  ink: ['Indigo shirt dress', 'Wardrobe · Rail 1', 'Ajio', '#334872'],
  rust: ['Terracotta midi dress', 'Wardrobe · Rail 2', 'Myntra', '#b44e2f'],
  gold: ['Gold flats', 'Shoe rack · Top', 'Local shop', '#b58a45'],
  tan: ['Tan loafers', 'Shoe rack · Lower', 'Ajio', '#8d4b2c'],
  black: ['Black flats', 'Shoe rack · Top', 'Myntra', '#272932']
}
const looks = [
  {id:'petal', title:'Teal & gold', pieces:['teal','gold'], tags:['festive'], why:'Gold flats pick up the embroidered border of your anarkali.'},
  {id:'bloom', title:'Rose & gold', pieces:['rose','gold'], tags:['festive','casual'], why:'A coordinated kurta set with flat shoes for a long evening.'},
  {id:'midnight', title:'Indigo & black', pieces:['ink','black'], tags:['work','festive'], why:'The structured collar and dark flats keep the look understated.'},
  {id:'clay', title:'Terracotta & tan', pieces:['rust','tan'], tags:['casual'], why:'A loose midi dress and easy loafers for a relaxed outing.'},
  {id:'coffee', title:'Indigo & tan', pieces:['ink','tan'], tags:['work','casual'], why:'A collared shirt dress with comfortable loafers for walking.'}
]


const slots={
  top:['bomber','blue','green','stripe'],
  bottom:['trouser','jean','sand','cargo'],
  dress:['teal','rose','ink','rust'],
  shoe:['gold','black','tan','white']
}
// Only these known sample IDs can cross into the packing prototype.
for(const clothes of [...slots.dress.map(d=>[d]), ...slots.top.flatMap(t=>slots.bottom.map(b=>[t,b]))]){
  for(const shoe of slots.shoe){
    const pieces=[...clothes,shoe]
    if(!looks.some(l=>l.pieces.join('-')===pieces.join('-'))){
      looks.push({id:pieces.join('-'),title:'My outfit',pieces})
    }
  }
}
