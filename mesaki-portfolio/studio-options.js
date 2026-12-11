const mixes=[
 ['白銀',[8,1,1]],['翡翠',[2,9,1]],['紫水晶',[2,1,10]],['緑と紫',[2,7,7]],['三色の反射',[6,5,5]]
];
const rigs=[['正面',0,1],['左斜め',-.65,.83],['右斜め',.85,1.15],['逆光',2.42,1.3],['低照度',-.32,.55]];
export const lights=mixes.flatMap(([name,powers],i)=>rigs.map(([angle,rotation,gain],j)=>({
 id:'L'+String(i*5+j+1).padStart(2,'0'),name:name+'・'+angle,detail:'白 / 緑 / 紫　'+powers.map(x=>(x*gain).toFixed(1)).join(' / '),rotation,powers:powers.map(x=>x*gain)
})));
export const fluids=['背景のみ','漢字とアルファベット','漢字のみ','画面全体'].map((name,i)=>({id:'F0'+(i+1),name,detail:'カーソルの変形対象'}));
