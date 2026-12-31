#!/usr/bin/env node
// Standalone, read-only by default. The only write is an explicit "clip" to a new file.
import {readFile, writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {parseArgs} from 'node:util'
import {resolve} from 'node:path'

const help = `node scripts/library.mjs <command> [options]
  summary                             List catalog counts and legal filter values.
  search --product "wireless earbuds" Recommend a varied shortlist (default 5).
  show 002,041 [--product TEXT]       Read timed adaptations, prompts and example links.
  clip 002 --out example.mp4          Save one reference locally without overwriting.
Search filters: --ids 002,018  --category Tech  --type "Home tech"
  --direction Interviews  --query "POV"  --cast no-face  --max-seconds 20  --limit 5
Show options: --lead TEXT  --seconds 15  --example
Use --latest to request only the current catalog from the configured library.
Offline is the default. No product, query, photo or edit is transmitted.`
const die = message => { throw new Error(message) }
const norm = value => String(value).normalize('NFKC').toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9\p{L}]+/gu,' ').trim()
const flat = value => String(value||'').replace(/\s+/g,' ').trim()
const uniq = a => [...new Set(a)]
const hash = b => createHash('sha256').update(b).digest('hex')
const casts = ['solo','group','hands','faceless','none','pet']
const castAliases = {'no face':'no-face','hands only':'hands','product only':'none','pet lead':'pet','multiple people':'group','one creator':'solo','face out of frame':'faceless'}
const noFace = r => ['hands','none','faceless'].includes(r.cast)
const profiles = {
  luggage:/\b(?:bags?|backpack|luggage|suitcase|tote|purse|handbag|carry on)\b|背包|双肩包|箱包|旅行包|行李箱|包包|手袋/,
  hydration:/\b(?:tumbler|water bottle|travel mug|thermos|drinkware|tea cup)\b|水杯|保温杯|水壶|咖啡杯/,
  scent:/\b(?:perfume|cologne|fragrance|candles?|diffuser|eau de parfum)\b|香水|香薰|蜡烛/,
  face:/\b(?:skin ?care|moisturi[zs]er|sunscreen|spf|lotion|serum|cleanser|face cream|toner)\b|防晒|面霜|乳液|护肤|护肤精华|洁面/,
  color:/\b(?:makeup|lipstick|blush|concealer|mascara|foundation|eyeliner|eyeshadow|tint|lip balm|lip gloss|lashes)\b|口红|唇膏|粉底|彩妆|腮红|眼影|睫毛/,
  hair:/\b(?:hair|haircare|shampoo|conditioner|straightener|curling iron)\b|洗发|美发|护发|吹风机|卷发棒/,
  nutrition:/\b(?:supplements?|protein|pre workout|creatine|vitamins?|electrolytes?|whey|collagen)\b|蛋白粉|乳清|膳食补充|营养粉|维生素|电解质/,
  oral:/\b(?:toothbrush(?:es)?|toothpaste|floss|mouthwash|dental|oral care)\b|牙膏|牙刷|冲牙器|牙线|漱口水/,
  coffeegear:/\b(?:(?:coffee|espresso) (?:machine|maker|grinder|press|filter)|milk frother)\b|咖啡机|咖啡壶|磨豆机|奶泡机/,
  appliance:/\b(?:appliances?|air fryer|oven|blender|kettle|rice cooker|juicer|stand mixer)\b|家电|空气炸锅|电饭煲|搅拌机|烤箱|烧水壶|榨汁机/,
  desk:/\b(?:mouse|keyboard|laptop|docking station|usb|power bank|dock|charger|phone stand|monitor|desk mat)\b|电脑|键盘|鼠标|充电器|显示器|充电宝|拓展坞|手机支架/,
  audio:/\b(?:earbuds?|earphones?|headphones?|headsets?|airpods?|audio|iems?)\b|耳机|耳麦/,
  software:/\b(?:apps?|software|saas|games?|website|platform|dashboard|mobile app|plugin|ai tool)\b|软件|小程序|网页|游戏|应用程序/,
  service:/\b(?:service|booking|hotel|travel|insurance|course|tour|tickets?|membership|subscription|coaching|consulting)\b|课程|预订|服务|保险|旅行|旅游/,
  beauty:/\b(?:cosmetics?|skin ?care|makeup|cream|lotion|serum|lipstick|blush|moisturi[zs]er|mascara|sunscreen|cleanser|lip balm|tint|perfume|fragrance|toner|essence)\b|护肤|美妆|面霜|化妆|口红|防晒|精华|香水|乳液|彩妆|粉底/,
  care:/\b(?:hair|haircare|shampoo|soap|brush|toothbrush|toothpaste|razor|skin ?care|serum|sunscreen)\b|护发|牙膏|牙刷|洗发|护肤|精华/,
  drink:/\b(?:coffee|tea|drinks?|beverages?|soda|water|matcha|juice|lemonade|milk|espresso|latte)\b|饮料|饮品|咖啡|茶饮|抹茶|果汁/,
  food:/\b(?:food|meals?|chocolate|snacks?|chips|candy|cookies?|pizza|pastry|sweets?|oats|ice cream|desserts?|bread|pasta)\b|零食|食物|食品|披萨|巧克力|冰淇淋|饼干/,
  pet:/\b(?:pets?|dogs?|cats?|puppy|kitten|paw|canine)\b|宠物|宠物用品|猫咪|狗狗|猫粮|狗粮|狗绳|狗衣|牵引绳|猫砂/,
  wear:/\b(?:clothes|clothing|fashion|apparel|outfit|shirt|hoodie|jacket|dress|shoes?|footwear|sneakers?|jeans|leggings|pants|coat|activewear|hat|sunglasses|sandals?|streetwear)\b|服装|穿搭|衣服|外套|毛衣|衬衫|卫衣|裤|裙|鞋|眼镜/,
  carry:/\b(?:travel bag|backpack|bags?|luggage|suitcase|wallet|tote|purse|handbag|tumbler|bottle)\b|背包|行李箱|提包|包包|水杯|水壶|保温杯|双肩包|旅行包/,
  jewelry:/\b(?:watch|bracelet|jewell?ery|chain|necklace|ring|earrings?|pendant)\b|首饰|项链|戒指|手表|耳环|手链|手镯/,
  tech:/\b(?:phone|smart|gadgets?|chargers?|camera|keyboard|laptop|tech|speakers?|device|bluetooth|electronics|wireless|wearable|monitor|power bank|projector)\b|充电|手机|智能|相机|键盘|蓝牙|数码|电脑|音箱|投影/,
  home:/\b(?:furniture|chair|desk|bed|sofa|storage|organizer|garden|decor|home|pillow|bedding|candle|mattress)\b|家居|家用|沙发|家具|收纳|香薰|床|蜡烛/,
  light:/\b(?:lighting|lamp|lights?|lantern)\b|灯具|照明|台灯|灯泡/,
  clean:/\b(?:vacuum|cleaner|cleaning|mop|scrub|degreaser|detergent|stain remover)\b|吸尘|去污|清洁剂|扫地机|拖把/,
  kitchen:/\b(?:cookware|pan|pot|kitchen|maker|frother|blender|appliance|grinder|oven|kettle|air fryer)\b|厨房|锅|咖啡机|奶泡机|搅拌机|水壶/,
  fitness:/\b(?:fitness|workout|running|sports?|tennis|gym|recovery|yoga|massage)\b|健身|运动|瑜伽|网球|按摩/,
  gift:/\b(?:gift|present|holiday)\b|礼物|礼盒|送礼/
}
function traits(product) {
  const text=norm(product)
  let tags=Object.keys(profiles).filter(k=>profiles[k].test(text))
  if (tags.includes('drink') && (/\b(?:cup|maker|mug|machine|bottle|kettle|frother|grinder|tumbler|filter)\b|咖啡机|杯|壶/.test(text))) tags.splice(tags.indexOf('drink'),1)
  if (tags.includes('audio') && tags.includes('tech')) tags.splice(tags.indexOf('tech'),1)
  if (tags.includes('pet')) return ['pet']
  if (tags.includes('software')) return ['software', ...(tags.includes('service')?['service']:[])]
  // Compound names describe one object. A travel bag is not a booking and a coffee maker isn't a drink.
  if(tags.includes('carry') && !/hotel|booking|tour |insurance|预订|保险/.test(text))tags=tags.filter(k=>k!=='service')
  if(tags.includes('nutrition')||tags.includes('appliance')||tags.includes('coffeegear'))tags=tags.filter(k=>k!=='drink')
  if(tags.includes('hair') && !/skin|face|护肤/.test(text)) tags=tags.filter(k=>k!=='face')
  if (tags.includes('food') && /ice cream/.test(text)) return ['food']
  return tags
}
function word(text,term) {
  if(/[\u3400-\u9fff]/u.test(term)) return text.includes(term)
  return text.split(' ').some(w=>w===term || w===term+'s' || term===w+'s')
}
function rank(r,product,tags) {
  const box=norm([r.type,r.product,r.title,...r.keywords].join(' '))
  const subject=norm([r.type,r.product].join(' '))
  const terms=uniq(norm(product).split(' ').filter(t=>t.length>1&&!/^(?:the|my|with|our|for|an|new|blue|black|white|red|your|small|in|and|of|pair|set|unit|how|to|wireless|bluetooth)$/.test(t)))
  const matches=terms.filter(t=>word(box,t))
  const profile=tags.filter(t=>r.fit.includes(t))
  const base = tags.length===0 || !tags.some(t=>['software','service','pet'].includes(t))
  // A tablet app, a pet product and a human snack need different fallback pools.
  const applicable=r.fit.includes('general')?12:base&&r.fit.includes('everyday')?7:base&&r.fit.includes('visual')?4:0
  const focus = profile.some(t=>['luggage','hydration','scent','face','color','hair','nutrition','oral','coffeegear','appliance','desk'].includes(t))
  const primary = profile.length ? 32 + (profile.length-1)*6 + (focus?22:0) : 0
  const exact = matches.length ? Math.min(50,matches.length*20) : 0
  const unrelatedFood=r.category==='Food & drinks'&&!profile.length&&tags.length>0&&!tags.some(t=>['food','drink','nutrition'].includes(t))
  const mismatched=unrelatedFood||(tags.includes('pet')&&!r.fit.includes('pet')&&!r.fit.includes('general')) ||
    ((tags.includes('software')||tags.includes('service')) && !profile.length && !r.fit.includes('general'))
  const score=mismatched ? 0 : primary+exact+applicable
  const close=terms.some(t=>word(subject,t) && !/^(?:product|case|box|kit|bottle|pro|mini|pack|size|portable|daily|travel|basic|smart|device|gift)$/.test(t))
  return {r,score,close}
}
function idsFrom(input,db) {
  if(!input)return []
  return uniq(input.split(',').map(s=>{
    const key=s.trim().replace(/^#/, '')
    const id=/^\d{1,4}$/.test(key)?key.padStart(3,'0'):key
    const f=db.formats.find(x=>x.id===id||x.slug===id)
    if(!f)die('Unknown format: '+key)
    return f.id
  }))
}
function check(db,origin) {
  if(db.schema!==1||db.origin!==origin||!Array.isArray(db.formats)||!db.formats.length||db.formats.length>5000)die('Unsupported catalog')
  const ids=new Set()
  for(const r of db.formats){
    if(!/^\d{3,4}$/.test(r.id)||ids.has(r.id)||!casts.includes(r.cast)||!(r.duration>0&&r.duration<=30)||
      !Array.isArray(r.fit)||!Array.isArray(r.categories)||!Array.isArray(r.keywords)||!r.title||!r.useWhen||!r.description||
      !/^\/(?:formats\/media|demos)\/[a-z0-9-]+\.mp4$/.test(r.video)||!/^[a-f0-9]{64}$/.test(r.sha256)||
      !Number.isSafeInteger(r.size)||r.size<=0||r.size>100000000||!Array.isArray(r.beats)||r.beats.length!==4||
      !r.beats.every((b,i)=>typeof b.text==='string'&&typeof b.adapt==='string'&&b.start<r.duration&&(i?b.start>r.beats[i-1].start:b.start===0)))
      die('Invalid format record')
    ids.add(r.id)
  }
  return db
}
async function fetchBytes(url,limit,ms){
  const rsp=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(ms)})
  if(!rsp.ok||!rsp.body||Number(rsp.headers.get('content-length'))>limit) die('Asset unavailable or too large')
  let total=0
  const blocks=[]
  for await(const block of rsp.body){
    if((total+=block.length)>limit)die('Size exceeds manifest')
    blocks.push(block)
  }
  return Buffer.concat(blocks)
}
function summarize(r,origin){
  return {id:r.id,title:r.title,direction:r.direction,category:r.category,categories:r.categories,type:r.type,exampleProduct:r.product,cast:r.cast,
    seconds:r.duration,useWhen:r.useWhen,idea:r.description,link:origin+'/formats/#'+r.id}
}
function detail(r,origin,opt) {
  const extra=opt.example
  const product=extra?r.product:flat(opt.product)||'{product}'
  const lead=extra?r.lead:flat(opt.lead)||({solo:'an adult creator',group:'an adult participant',pet:'a suitable pet'}[r.cast]||'')
  const castLine={
    solo:'Cast '+lead+' as the lead.',group:'Cast '+lead+' as the lead. Keep the other participants distinct and consistent.',
    pet:'Feature '+lead+' as the main pet. Keep its markings consistent.',
    hands:'Film hands and objects only. Keep faces out of frame.',
    none:'Shoot the product alone. Keep people, hands and their reflections out of frame.',
    faceless:'Frame the wearer around the product. Keep faces and their reflections out of view.'
  }[r.cast]
  const seconds=opt.seconds?Number(opt.seconds):r.promptSeconds
  const starts=r.beats.map(b=>opt.seconds?Math.round(b.start*seconds/r.promptSeconds*10)/10:b.start)
  const seq=r.beats.map((b,i)=>starts[i]+'–'+(starts[i+1]??seconds)+'s  '+(extra?b.text:b.adapt))
  const cue=extra?r.sound:r.adaptSound
  const prompt=[
    'Create a vertical '+r.ratio+' ad lasting '+seconds+' seconds. Feature '+product+(/[.?!]$/.test(product)?'':'.')+' '+castLine,
    'Use any supplied product reference for appearance and scale. Keep the shot rhythm. Let the new product’s real use determine the actions.',
    seq.join('\n'),cue+' Keep product details consistent. Use only verified claims and original wording.'
  ].join('\n\n')
  return {...summarize(r,origin),video:origin+r.video,aspect:r.ratio,plannedSeconds:seconds,
    prompt, ...(noFace(r)&&opt.lead?{note:'Lead omitted for this cast.'}:{})}
}
function search(db,o) {
  const ids=idsFrom(o.ids,db)
  const q=norm(o.query||'').split(' ').filter(Boolean)
  const tags=traits(o.product||'')
  const cast=castAliases[norm(o.cast)]||o.cast?.toLowerCase()
  if(cast&&![...casts,'no-face'].includes(cast))die('Unknown cast. Run summary for filter values.')
  const rows=db.formats.filter(r=>{
    if(ids.length&&!ids.includes(r.id))return false
    if(cast&&(cast==='no-face'?!noFace(r):cast!==r.cast))return false
    if(o['max-seconds'] && r.duration>Number(o['max-seconds']))return false
    if(o.category&&!r.categories.some(c=>norm(c)===norm(o.category)))return false
    if(o.type&&norm(r.type)!==norm(o.type))return false
    if(o.direction&&norm(r.direction)!==norm(o.direction))return false
    const text=norm([r.id,r.title,r.slug,...r.categories,r.direction,r.type,r.product,...r.keywords].join(' '))
    return q.every(t=>t.length<=3?word(text,t):text.includes(t))
  })
  const scored=rows.map(r=>rank(r,o.product||'',tags))
  const results=[], used=new Set(), seenTypes=new Set()
  const n=Number(o.limit||5)
  while(scored.length&&results.length<n){
    const value=({r,score})=>score+(used.has(r.direction)?0:26)+(seenTypes.has(r.type)?0:6)
    scored.sort((a,b)=>value(b)-value(a)||b.score-a.score||a.r.id.localeCompare(b.r.id))
    const {r,score,close}=scored.shift()
    const fit=o.product ? !score?'review':close?'similar':'transfer' : undefined
    if(o.product&&!score&&!(ids.length||o.query||o.type||o.category||o.direction))continue
    results.push({...summarize(r,db.origin),fit})
    used.add(r.direction);seenTypes.add(r.type)
  }
  return {inScope:rows.length,results, ...(results.length<n?{note:'Fewer results than requested. Keep the filters unless the user broadens them.'}:{})}
}
async function run() {
  const options=Object.fromEntries(['ids','category','direction','type','cast','limit','query','product','lead','seconds','max-seconds','out'].map(k=>[k,{type:'string'}]))
  for(const k of ['latest','example','help'])options[k]={type:'boolean'}
  const {values:o,positionals:[cmd,key,...other]}=parseArgs({options,allowPositionals:true})
  if(o.help||!cmd){console.log(help);return}
  const allowed={summary:[],search:['ids','category','direction','type','cast','limit','query','product','max-seconds'],show:['product','lead','seconds','example'],clip:['out']}
  if(!Object.hasOwn(allowed,cmd)||other.length||Boolean(key)!==['show','clip'].includes(cmd))die(help)
  for(const name of Object.keys(o))if(name!=='latest'&&!allowed[cmd].includes(name))die('Incompatible flag --'+name+' for '+cmd)
  for(const [name,lo,hi] of [['limit',1,100],['seconds',4,30],['max-seconds',1,30]]) if(o[name]!==undefined&&(!Number.isInteger(+o[name])||+o[name]<lo||+o[name]>hi))die('Check --'+name+' range '+lo+' to '+hi)
  if(o.example&&(o.lead||o.product||o.seconds))die('Use --example alone for the original example.')
  if(o.ids!==undefined&&!o.ids.trim())die('No IDs supplied.')
  let db=JSON.parse(await readFile(new URL('../references/catalog.json',import.meta.url),'utf8'))
  const origin=db.origin
  if(origin!=='https://marketing-playbooks.com')die('Invalid library origin')
  check(db,origin)
  let source='bundled'
  if(o.latest){
    try{
      const data=await fetchBytes(origin+'/kits/ugc-video-formats/catalog.json',12000000,4500)
      db=check(JSON.parse(data.toString('utf8')),origin)
      source='live'
    }catch{source='bundled (live catalog unavailable)'}
  }
  const info={source,revision:db.revision,count:db.formats.length}
  const values=k=>uniq(db.formats.flatMap(r=>r[k])).sort()
  let payload
  if(cmd==='summary')payload={categories:values('categories'),directions:values('direction'),types:values('type'),cast:[...casts,'no-face']}
  if(cmd==='search')payload=search(db,o)
  if(cmd==='show'||cmd==='clip'){
    const ids=idsFrom(key,db)
    const rows=ids.map(id=>db.formats.find(r=>r.id===id))
    if(cmd==='show')payload={results:rows.map(r=>detail(r,origin,o))}
    else {
      if(rows.length!==1||!o.out||!o.out.toLowerCase().endsWith('.mp4'))die('Use clip ID --out new-file.mp4')
      const [r]=rows
      const bytes=await fetchBytes(origin+r.video,r.size,60000)
      if(bytes.length!==r.size || hash(bytes)!==r.sha256)die('Reference file does not match this catalog revision')
      await writeFile(o.out,bytes,{flag:'wx'})
      payload={id:r.id,file:resolve(o.out),size:r.size}
    }
  }
  if(o.latest && source!=='live' && payload.results){
    // During an outage (or before the gallery launches), plans remain useful without unverified links.
    payload.results=payload.results.map(({link,video,...plan})=>plan)
    info.availability='Using the bundled catalog. Gallery links could not be verified.'
  }
  console.log(JSON.stringify({...info,...payload},null,2))
}
run().catch(e=>{console.error(e.message);process.exitCode=1})
