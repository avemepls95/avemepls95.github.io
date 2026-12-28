// Лекарства: разделы, метки «не сочетать», единицы, проверка записи и состояние срока годности. Без обращения к странице.
(function (root) {
"use strict";

const CATS=[['pain','Боль и температура'],['migraine','Мигрень'],['cold','Простуда и нос'],['throat','Горло и рот'],['allergy','Аллергия'],['stomach','Желудок и кишечник'],['eyes','Глаза и уши'],['antibio','Антибиотики'],['skin','Кожа и грибок'],['wounds','Раны и мозоли'],['muscles','Мышцы и суставы'],['calm','Успокоительное'],['hormones','Гормоны'],['other','Другое']];
const CAT=Object.fromEntries(CATS);
const TAGS={
para:['Парацетамол','Во всех этих лекарствах есть парацетамол. Не принимайте два из них одновременно: дозы складываются.'],
nsaid:['Группа ибупрофена','Это обезболивающие одной группы (НПВС). Выбирайте одно, вместе их не принимают.'],
suma:['Суматриптан','Это одно и то же вещество под разными названиями. Не принимайте их вместе, дозы складываются.'],
ppi:['Группа омепразола','Эти средства от изжоги действуют одинаково. Выбирайте одно.']};
const UNITS={'пачка':['пачка','пачки','пачек'],'упаковка':['упаковка','упаковки','упаковок'],'блистер':['блистер','блистера','блистеров'],'таблетка':['таблетка','таблетки','таблеток'],'флакон':['флакон','флакона','флаконов'],'тюбик':['тюбик','тюбика','тюбиков'],'штука':['штука','штуки','штук'],'коробочка':['коробочка','коробочки','коробочек']};
const MON=['январь','февраль','март','апрель','май','июнь','июль','август','сентябрь','октябрь','ноябрь','декабрь'];
const norm=s=>String(s??'').toLowerCase().replace(/ё/g,'е').trim();
const pl=(n,a)=>{const x=n%100,y=n%10;return x>10&&x<20?a[2]:y===1?a[0]:y>1&&y<5?a[1]:a[2]};
const uid=()=>Math.random().toString(36).slice(2,10);
const month=d=>d.getFullYear()*12+d.getMonth();
const left=(e,now=new Date())=>{const m=/^(\d{4})-(\d\d)$/.exec(e||'');return m?m[1]*12+(m[2]-1)-month(now):null};
const st=(e,now)=>{const n=left(e,now);return n===null?'none':n<0?'bad':n<=3?'soon':'ok'};
const mmyy=e=>e?e.slice(5)+'.'+e.slice(0,4):'';
// mute у пачки: «не напоминать в Telegram», бывает только у истёкшей. Срок поменяли на новый: пометка снимается.
const clean=d=>({name:String(d.name??''),he:String(d.he??''),dose:String(d.dose??''),cat:CAT[d.cat]?d.cat:'other',use:String(d.use??''),tag:TAGS[d.tag]?d.tag:'',discard:!!d.discard,packs:(Array.isArray(d.packs)?d.packs:[]).map(p=>({id:String(p.id||uid()),exp:/^\d{4}-\d\d$/.test(p.exp)?p.exp:'',qty:Math.max(1,p.qty|0),unit:UNITS[p.unit]?p.unit:'пачка',note:String(p.note??''),...(p.mute&&st(p.exp)==='bad'?{mute:true}:{})}))});

// Новые пачки того же лекарства: пачка с тем же сроком и единицей прибавляется к прежней, иначе ложится отдельной строкой.
function addPacks(m,packs){const o=structuredClone(m);for(const p of packs){const q=o.packs.find(x=>x.exp===p.exp&&x.unit===p.unit);q?q.qty+=p.qty:o.packs.push(p)}return o}

// Лекарство, у которого все истёкшие сейчас пачки помечены «не напоминать» (on) или пометка снята.
function setMute(m,on){const o=structuredClone(m);for(const p of o.packs)if(on&&st(p.exp)==='bad')p.mute=true;else delete p.mute;return o}
// Есть ли истёкшая пачка, о которой ещё напоминает бот.
const nags=m=>m.packs.some(p=>st(p.exp)==='bad'&&!p.mute);

const api={setMute,nags,CATS,CAT,TAGS,UNITS,MON,norm,pl,uid,st,mmyy,clean,addPacks};
if(typeof module==='object'&&module.exports)module.exports=api;
else root.MEDS=api;
})(typeof window!=='undefined'?window:globalThis);
