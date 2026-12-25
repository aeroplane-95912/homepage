// [stock, ink, highlight, spiral ink, spiral alpha, pitch, height, grain, key, rate]
export const stocks={
 A:['112b24','f2f8ed','baff38','bde0c8',21,102,91,.045,.54,.82],
 B:['f5f2e9','113a2e','13734a','385236',15,86,78,.067,.32,.65],
 C:['281642','e6ff83','c2ff22','bc6fff',60,64,109,.024,.74,1.2],
 D:['071420','d7f6ff','5cecc8','4f95b9',26,142,87,.038,.46,.52],
 E:['ffffff','101312','007842','202522',11,135,68,.009,.24,.6],
 F:['e8eae5','101710','006d40','65786c',19,107,88,.044,.39,.68]
}
const query=new URLSearchParams(location.search)
const id=Object.hasOwn(stocks,query.get('edition'))?query.get('edition'):'F'
const [stock,ink,accent,spiral,opacity,pitch,height,grain,key,speed]=stocks[id]
const read=(key,fallback)=>query.has(key)&&Number.isFinite(+query.get(key))?Math.max(0,Math.min(5,+query.get(key))):fallback
const color=(key,fallback)=>/^[0-9a-f]{6}$/i.test(query.get(key))?query.get(key):fallback
export const edition={id,stock:color('stock',stock),ink:color('ink',ink),accent:color('accent',accent),spiral,opacity,pitch,height,
 grain:read('grain',grain),grainScale:read('grainScale',1),noise:read('noise',.025),frequency:read('frequency',1),contrast:read('contrast',1),fluid:read('fluidGain',1),
 metalness:read('metalness',1),roughness:read('roughness',3.6),exposure:read('exposure',1),lightIntensity:read('key',key),lightDirection:read('direction',1),
 depth:read('thickness',.78),cameraZ:read('camera',1),fov:read('fov',1),speed:read('rate',speed),reflection:read('reflection',.36),softness:read('softness',1)}
for(const k of ['ink','accent','stock'])document.documentElement.style.setProperty('--'+k,'#'+edition[k])
document.documentElement.dataset.edition=id
