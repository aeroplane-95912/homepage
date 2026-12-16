// Change this one ID to select the portfolio background.
export const defaultVortex = 'N02';
// Portfolio overrides are separate from the original gallery swatches.
const portfolioLook = {
  N02: {colors:['531570','105628','68ee89','7e38ff','9effb6']},
  N09: {
    saturation:97, brightness:66, rotation:-1.5, speed:0,
    turbulence:.579, twist:-.95, folds:4, scale:1.23,
    colors:['050d19','0d686f','36e774','002e01','073f03']
  }
};
export const shapes = ['螺旋','花弁','液体の洞窟','磁場','水面','棘','渦の眼','プリズム','煙','折り紙','星雲','光の帷','気泡','地層','干渉波','絹の流れ'];
export const textures = ['分離インク','真珠層','粒子','等高線','クローム','半透明','版画','油膜','発光','起毛'];

// Palette order: shadow, pigment A, pigment B, deep reflection, exposed ground.
// Each row also specifies finish, saturation, brightness and the number of folds.
const collections = [
  [
    ['蛍光の分離','110739 ff37bc b8ff05 3006bd ece9e2',0,100,100,3],
    ['深紅のニス','240211 c60132 ff9741 520523 fff2bf',4,108,88,2],
    ['白昼の月','323653 96c7df f9fbea 7298cc e2dafa',1,64,112,6],
    ['黒鉛','0b0c0b 949698 e9e9e2 2e2e31 ccff02',2,32,85,4],
    ['酸の雨','081f10 c3ff03 04faab 003333 ffff69',3,122,90,8],
    ['蜜と藤','351856 b07cf2 fbd246 9d3347 f7dacf',5,86,108,3],
    ['群青版','101837 274cee e9f1ff 061283 fcf9e6',6,120,104,5],
    ['極彩の沼','181419 00c28b ff316f 7413ea e9e20c',7,136,95,2],
    ['夜間飛行','020520 163d82 17ddff 0c0d39 78fffa',8,112,74,7],
    ['土の記憶','381e17 ce6943 c6a682 632429 f2dab6',9,76,94,4]
  ],[
    ['芍薬','290224 d81257 ffc1ab 980434 fcf0f2',5,105,106,7],
    ['毒花','17012d b3ff0b e81ff7 540ea4 140a2a',8,137,85,5],
    ['琥珀の菊','442007 fb941a ffdf67 8b3b13 fffeda',3,104,105,16],
    ['白磁','53676f e1f4ff fefcf6 95b6c8 cadddc',1,38,108,4],
    ['睡蓮','091a2b 1cb391 e8f4ca 4f369b f477e1',0,78,93,8],
    ['鋼の薔薇','0b1328 4e77bd ebb2a7 23263a ecf9ff',4,72,92,11],
    ['ポピー','3d0304 ff3008 111013 c70921 f9e9c1',6,138,105,6],
    ['紫陽花','220f43 a469d0 91d5ee 153ca6 f7c8fd',2,89,105,13],
    ['向日葵','271a0d fbc01a ff941d 6f390e d5e965',9,116,96,19],
    ['南国の夜','050521 00f3b5 f73576 052aca e4ff49',7,110,80,3]
  ],[
    ['石灰洞','24262f a59a8a fffde6 665e53 d3d6c3',2,42,93,3],
    ['溶岩湖','170608 9c160e ffa209 370414 ffee6c',8,128,92,5],
    ['サンゴ礁','012c49 0bc1b5 ff785b 004e74 f6efc4',5,115,104,4],
    ['青銅の井戸','0d181e 25716d e0ab57 354253 9debc2',4,83,80,7],
    ['苔の回廊','0b201d 4f9234 d1f763 103439 e1b879',9,92,87,2],
    ['黒い蜂蜜','1d0923 ef6821 ffea22 582636 090c13',0,118,93,8],
    ['氷の裂け目','071145 1a78bd e3ffff 164577 f1fdff',1,99,118,6],
    ['火星の地層','341114 e65e35 f9be82 92233b fff3ce',3,91,98,5],
    ['紫の深淵','070312 3d2770 914cf9 090821 84ffff',7,125,71,9],
    ['朱墨','101010 bc0002 fffff0 241015 e6c1af',6,95,110,4]
  ],[
    ['砂鉄','030303 6d6e74 f4f4f7 111216 c2c1c0',3,0,101,12],
    ['電磁波','07042d 3704ef 04fbea 110486 f286ff',8,142,92,6],
    ['実験室','0d272a 57e468 dcffff 14618d 041923',6,85,101,8],
    ['太陽風','320b04 d44116 ffe697 90270f fffffc',9,107,114,16],
    ['冷たい炎','090426 1377fc e2f1fc 1c1aa8 ff6c8b',0,109,99,3],
    ['磁気テープ','161026 d4d1cc 9f2f72 393557 f9c49e',4,52,92,5],
    ['偏光板','0c1221 24b9b8 fbd85b 8137b1 ff9faf',7,122,96,9],
    ['青写真','021928 275578 b5fff4 0d294b f9ffef',2,77,80,10],
    ['バブルガム','5d1951 ef78d6 52ecff 9568ef ffeae8',1,93,114,7],
    ['残響','19143d 984bdb ff884b 501184 f3e3fa',5,108,88,4]
  ],[
    ['潮だまり','002d43 009399 ceffec 135972 fef9c1',1,85,104,4],
    ['毒の泉','192c01 99df00 281652 4c8704 c5f51e',0,137,88,7],
    ['銀の波','191a1f a1a2a8 ffffff 333742 c1bfb9',4,9,108,2],
    ['夕凪','482547 f97060 f9c880 925289 fceadb',5,89,107,5],
    ['魚影','071836 184578 71bfaf 03142e d7c169',9,72,76,11],
    ['反射池','2e1029 b72d41 fba4cd 540f66 fec442',7,129,90,9],
    ['海図','052f54 285398 c4e4f7 0b6383 f6eee0',3,108,109,6],
    ['流氷','132248 9dd9f7 f9fffd 3149da d4e4ff',6,61,115,8],
    ['渚の砂','705233 d89464 ffeab3 657d74 fff7db',2,64,105,3],
    ['夜光虫','000c1c 035e69 5dffd2 032039 0cd2dc',8,126,80,10]
  ],[
    ['針の王冠','15071c ff1313 fffc09 661021 ffecc0',6,142,102,13],
    ['ガラス片','17212d bbf0ff f0ffed 4f5b96 f9eaff',4,54,111,7],
    ['極地雷','0d0621 6547ef f31cbb 140752 adfffc',8,128,88,17],
    ['石灰の花','23202a d9cdb6 ffffff 705d55 f4e5cc',9,36,100,5],
    ['食虫植物','07170f 58c328 f64274 442458 e1ff44',0,125,94,9],
    ['黄鉄鉱','150f0e 967128 fffda4 472109 e19a48',7,87,87,12],
    ['微熱','431111 ef8689 fbd4be 9f3744 ffe3f1',5,71,110,6],
    ['白い雑音','03050b f6f9f7 a8adac 383b42 ffffff',2,0,104,21],
    ['棘の迷宮','17013b 3c04cb f5edff 8811fd a2ff00',3,118,102,8],
    ['南十字','08232d 32c8d1 f9f4e2 145178 fe614e',1,101,99,4]
  ],[
    ['蛇の瞳','0d1508 b0d820 ff9621 203407 e1eb76',9,121,88,3],
    ['赤い惑星','24060a f4350a fdc47b 60020c f0e9c5',0,134,84,2],
    ['光彩','070e23 1fe5f7 f980d0 2d1bae fffcd5',7,110,100,7],
    ['猫目石','17152b 568e73 f6d992 124941 fbf9ed',1,68,94,4],
    ['夜のレーダー','000805 035533 1fff9e 091d12 70ff22',3,144,74,12],
    ['眼底','2c0417 950543 f27085 4f0e17 f1a23d',2,97,84,9],
    ['コバルトの眼','000b44 003afe fcfcef 000887 ffe426',6,139,111,6],
    ['日食','060408 1d1432 ff7316 4c0b09 fffdca',8,117,81,5],
    ['機械の虹彩','0e0f13 929093 c7fafa 303647 fd5635',4,51,106,15],
    ['薄明','231440 9871d2 ffe3db 5b469f aaf5e3',5,73,112,8]
  ],[
    ['分光器','190558 1aeac6 fc2cab 1128ed ffff1c',7,137,105,6],
    ['水晶塔','281c39 deb7ef fcfff6 8d94cf dbebff',1,52,112,5],
    ['信号機','0b0b09 fb331e febf01 134036 0cffa0',6,140,96,3],
    ['黄昏の窓','232046 f06021 fea2ad 51307f ffe6a2',0,93,104,8],
    ['偏光レンズ','07072c 1951aa 41dcf4 1d085c f83e93',4,115,86,11],
    ['ステンドグラス','161446 7548bf f7671f 255450 aae7b8',3,119,99,7],
    ['霞む鏡','304149 a3cfcc ffedb7 727dab ffd9de',5,60,102,4],
    ['ネオン管','17022e ff0863 22deff 380189 f9fbfd',8,130,81,10],
    ['琥珀標本','201108 cc803a fce780 96472a ffedc9',2,78,96,9],
    ['青い鉛筆','141738 3768b5 b8deff 20227f fff4dc',9,94,109,13]
  ],[
    ['霧の中','2d4146 75989b f2f5ec 456072 fffefe',5,22,112,3],
    ['硫黄','1a1710 d4d80a f4ed8c 434028 f7fbdb',2,118,100,5],
    ['残り火','110403 eb3704 ffbc1c 3b071a ffe3ae',8,139,79,4],
    ['線香','130a1e 9954a1 f9efff 301a55 cbb6d6',9,67,90,7],
    ['妖気','17032b e324fe 02fc79 531cca bff5ff',0,128,91,6],
    ['黄砂','3c240a b48b41 fbf0c8 8e6a2c f7df98',3,68,96,12],
    ['青い幻','050e35 143be4 96ffea 31148a ffb3dd',7,124,84,9],
    ['水蒸気','334054 bbbdc1 ffffff 565e70 e0f9ff',4,24,107,2],
    ['竜巻','130b1e 111111 e9d8be a29689 f2f2f2',6,16,103,8],
    ['桜霞','8a456d f7b5c5 fdf4d3 c179c8 fff7f8',1,82,110,10]
  ],[
    ['折り鶴','50110a e73420 fdf1cd 8f240f fffef1',6,121,108,4],
    ['稲妻','0d062c a20fff e7fa00 1c079f fdf9ee',0,147,98,7],
    ['千代紙','11244b cd5570 f6c275 3d5b73 fef3d7',2,83,108,12],
    ['アルミ箔','0a111c c9d3df ffffff 445265 9aa6b2',4,19,94,9],
    ['屏風','211606 db9a2f f7df90 48330c ffffdf',1,106,109,6],
    ['地形模型','130d24 9b3928 f4ce8e 3b5f49 d6dfbc',3,77,98,8],
    ['紙吹雪','1f0050 ff3561 14f4d1 7e21e9 feee3a',7,135,100,15],
    ['夏の影','0a3f3b 36af68 93efb6 115148 f7ffe2',5,84,100,5],
    ['炭紙','070707 444446 dadbcb 17191c f8f9f8',9,0,88,13],
    ['超新星','0b001e ff1e64 efff00 4b0adf 00ffd5',8,148,99,10]
  ]
];

export const presets=collections.flatMap((group,shape)=>group.map((row,index)=>{
  const [name,colors,texture,saturation,brightness,folds]=row;
  const number=shape*10+index+1;
  return {
    id:'V'+String(number).padStart(3,'0'),name,colors:colors.split(' '),shape,texture,
    saturation,brightness,folds,
    twist:[1.55,-.82,.65,1.05,-1.42,.55,1.2,-.42,1.85,-.95][index],
    speed: .16 + ((number*7)%13)*.018,
    rotation: (number%3===0?-1:1)*(.08+((number*3)%11)*.019),
    turbulence:number===1 ? 1.12 : .52+((number*5)%14)*.051,
    scale:.76+((number*11)%15)*.05
  };
}));
// Planar motion. No dependence on a radial origin, even at high drift speeds.
const flatSets=[
  ['薄明の星雲','101233 332486 577cff a251c9 ffc6ef',10, .48,3],
  ['極夜の雲','070924 102657 39c7ec 5756eb d2fbff',2, .52,5],
  ['桃の霞','301747 b44362 ffba85 c678b7 ffe6d4',1, .39,4],
  ['墨煙','1e1b23 46414b a89ca3 e6e4df fffff7',9,.87,6],
  ['青い帳','0b1549 18a1ab 67ffe1 374fee d7fcff',8,.68,6],
  ['金の雨','250c07 b96409 ffd576 8b3929 fff3bd',4,.34,11],
  ['偏光カーテン','131037 9957e6 fd84c4 1bb2cd f5eaff',7,.56,5],
  ['氷壁','131c35 417389 c4dbe9 4366aa f9feff',5,.24,4],
  ['深海の泡','050d19 0d686f 36e7b7 223372 cdf8ef',8,.38,5],
  ['葡萄の膜','250b34 642e8a eba3d6 4531b7 fceef8',7,.27,8],
  ['水銀','151523 686975 cccdd4 292943 ffffff',4,.23,3],
  ['アメーバ','14201a 41cc41 effc37 174580 e7f6e6',6,.82,6],
  ['砂丘','4c2419 c97733 f9c581 a33628 feeacb',3,.66,6],
  ['珊瑚の断面','311637 fd5a54 f8ac7d 5536ba e9e0dc',0,.76,9],
  ['縞瑪瑙','171618 707487 d3d7da 233e41 f6f4ec',9,.36,10],
  ['高原','0c2c2e 179181 9ecb59 225557 f4e9b2',6,.3,4],
  ['水底','031241 0e7e96 82fcf2 123b95 d8f9f7',5,.34,8],
  ['電波','12092e c235bd b1ff39 3841dc fcfcfc',3,.46,7],
  ['陽炎','3c132c e34521 ffb300 77256c fff5a3',7,.23,5],
  ['霜','213248 95b8d9 d6ebfc 5579a1 f3fbff',1,.58,11],
  ['孔雀の羽','041530 006e70 0ddba0 313ebb fff790',4,.66,4],
  ['朱のリボン','120402 671720 ff4628 a52316 ffdaac',9,.38,3],
  ['蛍光の漂流','110739 ff37bc b8ff05 3006bd ece9e2',0,.91,5],
  ['月光の絹','0c0c22 5c6ca8 b8bce5 9c5f84 efe9e8',1,.31,7]
];
textures.push('星明かり');
export const flatPresets=flatSets.map(([name,colors,texture,turbulence,folds],i)=>({
  id:'N'+String(i+1).padStart(2,'0'),name,colors:colors.split(' '),shape:10+Math.floor(i/4),
  texture,turbulence,folds,rotation:i%2?-.14:.18,speed:.22+.04*(i%4),
  scale:.9+.13*(i%4),twist:i%2?-.75:1.1,saturation:100,brightness:100
}));
presets.push(...flatPresets);
export const storeKey='mesaki.vortex.favorites';
const originals=new Map(presets.map(p=>[p.id,p]));
// Derive IDs from the source so a shared URL also works without local favorites.
export function variations(source){
  return Array.from({length:6},(_,i)=>{
    const shape=10+((i+(source.shape>=10?source.shape-9:0))%6);
    const base=flatPresets[(shape-10)*4+i%4];
    return {...base,id:source.id+'-'+(i+1),name:source.name+'・'+shapes[shape],source:source.id,
      colors:[...source.colors],texture:i%2 ? base.texture : source.texture,
      saturation:Math.min(220,Math.round(source.saturation*(i%2?1.15:.94))),
      brightness:Math.round(source.brightness*(i%2?.94:1.06))};
  });
}
export function lookup(id){
  if(originals.has(id))return originals.get(id);
  const m=/^([VN]\d{2,3})-([1-6])$/.exec(id);
  const source=m && originals.get(m[1]);
  return source ? variations(source)[+m[2]-1] : null;
}
export function favorites(){
  try{return new Set(JSON.parse(localStorage.getItem(storeKey)||'[]').filter(id=>lookup(id)));}
  catch{return new Set();}
}
export function suggestions(stars){
  const parents=new Set([...stars].map(id=>lookup(id)?.source||id));
  return [...parents].flatMap(id=>variations(originals.get(id)));
}
export function presetFor(id){
  return lookup(id)||originals.get(defaultVortex);
}

export const ranges = [
  ['saturation','彩度',0,220,1,'%'],['brightness','明度',10,200,1,'%'],
  ['rotation','回転',-1.5,1.5,.001,''],['speed','吸い込み',0,1.5,.001,''],
  ['turbulence','うねり',0,2.5,.001,''],['twist','ねじれ',-4,4,.01,''],
  ['folds','ひだ',1,32,1,''],['scale','模様の密度',.2,4,.01,'']
];

export function readVortex(params){
  const preset=presetFor(params.get('vortex'));
  const p=structuredClone(params.has('vortex') ? preset : {...preset,...portfolioLook[preset.id]});
  for (const [key,,min,max] of ranges){
    const value=params.get('vx_'+key);
    if(value && Number.isFinite(+value))p[key]=Math.min(max,Math.max(min,+value));
  }
  p.folds=Math.round(p.folds);
  for(const [key,items] of [['shape',shapes],['texture',textures]]){
    const value=params.get('vx_'+key);
    if(value!==null && /^\d+$/.test(value) && items[+value])p[key]=+value;
  }
  const colors=params.get('vx_colors');
  if(colors && /^[0-9a-f]{30}$/i.test(colors))p.colors=colors.match(/.{6}/g);
  return p;
}
export function writeVortex(url,p){
  const original=presetFor(p.id);
  const params=url.searchParams;
  params.set('vortex',p.id);
  for(const key of [...params.keys()])if(key.startsWith('vx_'))params.delete(key);
  for(const key of [...ranges.map(r=>r[0]),'shape','texture']){
    if(p[key]!==original[key])params.set('vx_'+key,p[key]);
  }
  if(p.colors.join('')!==original.colors.join(''))params.set('vx_colors',p.colors.join(''));
  return url;
}
