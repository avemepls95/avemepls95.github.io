// Страница аптечки: список, поиск, форма, копия данных в файле и на Яндекс Диске.
(function () {
"use strict";

const {CATS,CAT,TAGS,UNITS,MON,norm,pl,uid,st,mmyy,clean,addPacks}=window.MEDS;
const BACKUP=window.BACKUP,DISK=window.DISK;
const MEDS_KEY='hp.v1.meds',DISK_KEY='hp.v1.disk';
// Ключи, которые попадают в файл копии. Ключа Яндекс Диска среди них нет.
const DATA_KEYS=[MEDS_KEY];
const DISK_DELAY=5000;
const $=i=>document.getElementById(i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
let meds=new Map(),mode='all',tag='',draft=null,timer=0;
const opened=new Set();

const has=(m,s)=>m.packs.some(p=>st(p.exp)===s);
const heb=m=>m.he?` (<bdi lang="he">${esc(m.he)}</bdi>)`:'';
const byName=(a,b)=>a[1].name.localeCompare(b[1].name,'ru');

const CHEV='<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 7.5l5 5 5-5"/></svg>';
const pill=e=>{const s=st(e);return `<span class="exp ${s}">${s==='none'?'срок неизвестен':s==='bad'?'истёк '+mmyy(e):'до '+mmyy(e)}</span>`};
const byExp=(a,b)=>(a.exp||'9')<(b.exp||'9')?-1:1;
// Свёрнутая карточка: название и назначение. Сроки, количество и метки открываются по нажатию.
function card([id,m]){
  const i=esc(id),n=esc(m.name),on=opened.has(id),packs=[...m.packs].sort(byExp),allBad=packs.length&&packs.every(p=>st(p.exp)==='bad'),dead=m.discard&&has(m,'bad');
  const near=!tag&&mode!=='all'?packs.find(p=>st(p.exp)===mode):null;
  return `<article class="${dead?'dead ':''}${on?'on':''}"><div class="head"><div><h3><button type="button" data-a="tog" data-id="${i}" data-k="t-${i}" aria-expanded="${on}">${n}${heb(m)}${m.dose?` <span>${esc(m.dose)}</span>`:''}</button></h3>${m.use?`<p class="use">${esc(m.use)}</p>`:''}</div><div class="side">${near&&!on?pill(near.exp):''}${CHEV}</div></div>${on?`<div class="more">
${packs.map(p=>{const k=esc(id+'-'+p.id),q=`data-id="${i}" data-p="${esc(p.id)}"`;return `<div><div class="pack">${pill(p.exp)}<span class="step"><button type="button" data-a="dec" ${q} data-k="d-${k}" aria-label="Убрать одну: ${n}">−</button><output>${p.qty} ${pl(p.qty,UNITS[p.unit])}</output><button type="button" data-a="inc" ${q} data-k="i-${k}" aria-label="Добавить одну: ${n}">+</button></span></div>${p.note?`<p class="note">${esc(p.note)}</p>`:''}</div>`}).join('')}
${m.tag||m.discard?`<div class="tags">${m.discard?`<span class="tag x">${dead?(allBad?'Просрочено, выбросить':'Просроченное выбросить'):'После срока выбросить'}</span>`:''}${m.tag?`<button class="tag" type="button" data-a="tag" data-tag="${m.tag}">${TAGS[m.tag][0]}: не сочетать</button>`:''}</div>`:''}
<button class="edit" type="button" data-a="edit" data-id="${i}" data-k="e-${i}" aria-label="Изменить: ${n}">Изменить</button></div>`:''}</article>`}

function render(){
  const all=[...meds],bad=all.filter(([,m])=>has(m,'bad')).length,soon=all.filter(([,m])=>has(m,'soon')).length;
  const fk=document.activeElement?.dataset?.k;
  $('sum').innerHTML=[['all','',all.length,pl(all.length,['лекарство','лекарства','лекарств'])+' дома'],['bad','bad',bad,'с истёкшим сроком'],['soon','soon',soon,'скоро '+pl(soon,['истекает','истекают','истекают'])]].map(([k,c,n,t])=>`<button type="button" class="${c}" data-a="mode" data-m="${k}" data-k="m-${k}" aria-pressed="${mode===k&&!tag}"><b>${n}</b>${t}</button>`).join('');
  const words=norm($('q').value).split(/\s+/).filter(Boolean);
  const vis=all.filter(([,m])=>{const t=norm([m.name,m.he,m.dose,m.use,CAT[m.cat]].join(' '));return words.every(w=>t.includes(w))&&(tag?m.tag===tag:mode==='all'||has(m,mode))}).sort(byName);
  const groups=CATS.map(([k,t])=>[k,t,vis.filter(([,m])=>m.cat===k)]).filter(g=>g[2].length);
  $('nav').innerHTML=groups.map(([k,t])=>`<a href="#${k}">${t}</a>`).join('');
  $('list').innerHTML=(tag?`<p class="hint" style="margin-top:22px">${TAGS[tag][1]} <button type="button" class="link" style="color:inherit" data-a="mode" data-m="all">Показать всё</button></p>`:'')+groups.map(([k,t,a])=>`<section id="${k}"><h2>${t} <small>${a.length}</small></h2><div class="grid">${a.map(card).join('')}</div></section>`).join('')+(all.length&&!vis.length?`<p style="margin-top:28px">${words.length?'По такому запросу ничего нет.':mode==='bad'?'Просроченного нет.':'Ничего не найдено.'} <button type="button" class="link" data-a="reset">Показать всё</button></p>`:'');
  $('msg').innerHTML=all.length?'':'Аптечка пуста. Загрузите список из файла копии или нажмите «Добавить», чтобы внести первое лекарство. <button type="button" class="link" data-a="import">Загрузить из файла</button>';
  if(fk)document.querySelector(`[data-k="${CSS.escape(fk)}"]`)?.focus({preventScroll:true});
}

function toast(t,undo,label='Вернуть'){
  clearTimeout(timer);const b=$('toast');b.replaceChildren(document.createTextNode(t));
  if(undo){const u=document.createElement('button');u.className='link';u.type='button';u.textContent=label;u.onclick=()=>{b.hidden=true;undo()};b.append(u)}else{const s=document.createElement('span');s.style.padding='12px 4px';b.append(s)}
  b.hidden=false;timer=setTimeout(()=>b.hidden=true,undo?9000:4000)}

// Список целиком лежит в localStorage. Перед записью он читается заново: его могла изменить другая вкладка.
function load(key){try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}}
function store(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}}
function read(){meds=new Map(Object.entries(load(MEDS_KEY)).map(([id,m])=>[id,clean(m)]))}
function save(id,m){read();m?meds.set(id,m):meds.delete(id);
  const ok=store(MEDS_KEY,Object.fromEntries(meds));
  if(ok)noteChange();else{read();toast('Не получилось сохранить изменение на устройстве.')}
  render();return ok}

const opt=(a,v)=>a.map(([k,t])=>`<option value="${esc(k)}"${k===v?' selected':''}>${esc(t)}</option>`).join('');
function packRow(p,i,n){const y=new Date().getFullYear(),ys=[];for(let k=y-3;k<=y+10;k++)ys.push([String(k),String(k)]);const py=p.exp.slice(0,4);if(py&&!ys.some(a=>a[0]===py))ys.unshift([py,py]);
  return `<fieldset data-p="${esc(p.id)}"><legend>${n>1?'Срок '+(i+1):'Срок и количество'}</legend><div class="two"><label>Месяц<select id="m${i}">${opt([['','не указан'],...MON.map((t,k)=>[String(k+1).padStart(2,'0'),String(k+1).padStart(2,'0')+', '+t])],p.exp.slice(5))}</select></label><label>Год<select id="y${i}">${opt([['','не указан'],...ys],py)}</select></label></div><div class="two"><label>Сколько<input id="n${i}" type="number" inputmode="numeric" min="1" max="999" value="${p.qty}"></label><label>Чего<select id="u${i}">${opt(Object.keys(UNITS).map(k=>[k,UNITS[k][2]]),p.unit)}</select></label></div><label>Заметка<input id="t${i}" maxlength="160" value="${esc(p.note)}"></label>${n>1?`<button type="button" class="link del" data-a="rmpack" data-i="${i}" style="justify-self:start">Убрать этот срок</button>`:''}</fieldset>`}
function readForm(){if(!draft)return;const m=draft.m;for(const[k,i]of[['name','fn'],['he','fh'],['dose','fd'],['use','fu'],['cat','fc'],['tag','ft']])m[k]=$(i).value;m.discard=$('fx').checked;
  m.packs.forEach((p,i)=>{const a=$('m'+i).value,y=$('y'+i).value;p.half=!!a!==!!y;p.rawm=a;p.rawy=y;p.exp=a&&y?y+'-'+a:'';p.qty=Math.min(999,Math.max(1,parseInt($('n'+i).value)||1));p.unit=$('u'+i).value;p.note=$('t'+i).value.trim()})}
function drawForm(){const{id,m}=draft;
  $('f').innerHTML=`<h2 id="dt">${id?'Изменить лекарство':'Новое лекарство'}</h2>
<label>Название<input id="fn" required maxlength="120" list="names" value="${esc(m.name)}"></label><datalist id="names">${id?'':[...meds.values()].map(x=>`<option value="${esc(x.name)}">`).join('')}</datalist><p class="hint" id="same"></p>
<label>Название на иврите, если есть<input id="fh" maxlength="120" dir="auto" lang="he" value="${esc(m.he)}"></label>
<div class="two"><label>Дозировка<input id="fd" maxlength="60" placeholder="например, 500 мг" value="${esc(m.dose)}"></label><label>Раздел<select id="fc">${opt(CATS,m.cat)}</select></label></div>
<label>От чего<input id="fu" maxlength="160" placeholder="например, боль, температура" value="${esc(m.use)}"></label>
${m.packs.map((p,i,a)=>packRow(p,i,a.length)).join('')}
<button type="button" class="link" data-a="addpack" style="justify-self:start">Ещё пачка с другим сроком</button>
<label>Не сочетать с похожими<select id="ft">${opt([['','нет'],...Object.entries(TAGS).map(([k,t])=>[k,t[0]])],m.tag)}</select></label>
<label class="check"><input id="fx" type="checkbox"${m.discard?' checked':''}>После срока обязательно выбросить</label>
<div class="acts"><button class="go" type="submit">Сохранить</button><button class="link" type="button" data-a="close">Отмена</button>${id?'<button class="link del" type="button" data-a="del">Удалить</button>':''}</div>`;
  m.packs.forEach((p,i)=>{if(p.half){$('m'+i).value=p.rawm;$('y'+i).value=p.rawy}});same()}
const twin=()=>draft&&!draft.id&&[...meds].find(([,m])=>norm(m.name)===norm($('fn').value)&&norm($('fn').value));
function same(){$('same').textContent=twin()?'Такое лекарство уже есть. Новая пачка добавится в его карточку.':''}
const blank=()=>({id:uid(),exp:'',qty:1,unit:'пачка',note:''});
function open(id,d){draft=d||{id,m:id?structuredClone(meds.get(id)):{name:'',he:'',dose:'',cat:'other',use:'',tag:'',discard:false,packs:[blank()]}};if(!draft.m.packs.length)draft.m.packs.push(blank());drawForm();if(!$('dlg').open)$('dlg').showModal();if(!id&&!d)$('fn').focus()}
const shut=()=>{draft=null;$('dlg').close()};

function drop(id,m,text){if(save(id,null))toast(text,()=>save(id,m))}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,id=b.dataset.id,m=meds.get(id);
  if(a==='tog'){opened.has(id)?opened.delete(id):opened.add(id);render()}
  else if(a==='mode'){mode=b.dataset.m;tag='';render()}
  else if(a==='reset'){mode='all';tag='';$('q').value='';render()}
  else if(a==='tag'){tag=b.dataset.tag;$('q').value='';render();$('bar').scrollIntoView()}
  else if(a==='edit'&&m)open(id);
  else if((a==='inc'||a==='dec')&&m){const n=structuredClone(m),p=n.packs.find(x=>x.id===b.dataset.p);if(!p)return;
    if(a==='inc'){p.qty++;save(id,n)}
    else if(p.qty>1){p.qty--;save(id,n)}
    else if(n.packs.length>1){n.packs=n.packs.filter(x=>x!==p);if(save(id,n))toast(`${m.name}: ${p.exp?'срок '+mmyy(p.exp):'пачка'} убран${p.exp?'':'а'}.`,()=>save(id,m))}
    else drop(id,m,`${m.name}: закончилось, убрано из списка.`)}
  else if(a==='addpack'){readForm();const l=draft.m.packs.at(-1);draft.m.packs.push({...blank(),unit:l?.unit||'пачка'});drawForm();$('m'+(draft.m.packs.length-1)).focus()}
  else if(a==='rmpack'){readForm();draft.m.packs.splice(+b.dataset.i,1);drawForm()}
  else if(a==='import')$('data-file').click();
  else if(a==='close')shut();
  else if(a==='del'){const i=draft.id,o=meds.get(i);shut();if(o)drop(i,o,`${o.name}: удалено из списка.`)}
});
$('add').onclick=()=>open('');
$('q').oninput=()=>{tag='';render()};
$('dlg').addEventListener('close',()=>{draft=null});
$('f').addEventListener('input',e=>{if(e.target.id==='fn')same()});
$('f').addEventListener('submit',e=>{e.preventDefault();const t=twin();readForm();const h=draft.m.packs.findIndex(p=>p.half);
  if(h>=0){$('same').textContent='Укажите и месяц, и год. Если срок неизвестен, оставьте оба поля пустыми.';$((draft.m.packs[h].rawm?'y':'m')+h).focus();return}
  const m=clean(draft.m);m.name=m.name.trim();m.he=m.he.trim();if(!m.name){$('fn').focus();return}
  let id=draft.id;
  if(t){id=t[0];const o=addPacks(meds.get(id),m.packs);if(m.he&&!o.he)o.he=m.he;if(save(id,o)){shut();toast(`${o.name}: добавлено в карточку.`)}return}
  if(!id)id='m-'+uid();if(save(id,m)){shut();toast(`${m.name}: сохранено.`)}});
$('copy').onclick=async()=>{const t=CATS.map(([k,n])=>{const a=[...meds].filter(([,m])=>m.cat===k).sort(byName);return a.length?n+'\n'+a.map(([,m])=>`- ${m.name}${m.he?` (\u2068${m.he}\u2069)`:''}${m.dose?' '+m.dose:''}: `+m.packs.map(p=>`${p.qty} ${pl(p.qty,UNITS[p.unit])} ${p.exp?'до '+mmyy(p.exp):'(срок неизвестен)'}`).join(', ')).join('\n'):''}).filter(Boolean).join('\n\n');
  try{await navigator.clipboard.writeText(t);toast('Список скопирован.')}catch{toast('Браузер не дал скопировать список.')}};

/* Копия данных в файле */

const timeText=d=>d.toLocaleString('ru-RU',{day:'numeric',month:'long',hour:'numeric',minute:'2-digit'});

// В приложении с экрана «Домой» ссылка на скачивание открывает просмотр файла вместо сохранения
// (WebKit bug 275288), поэтому там файл уходит в меню «Поделиться».
$('data-export').onclick=()=>{const now=new Date(),name=DISK.fileName(now),file=new File([BACKUP.pack(localStorage,DATA_KEYS,now)],name,{type:'application/json'});
  if(navigator.standalone&&navigator.canShare?.({files:[file]})){navigator.share({files:[file]}).catch(e=>{if(e.name!=='AbortError')toast('Не получилось выгрузить данные.')});return}
  const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=name;a.click()};

$('data-file').onchange=async e=>{const[file]=e.target.files;if(!file)return;const text=await file.text();
  // Значение сбрасывается, чтобы повторный выбор того же файла тоже дал change.
  e.target.value='';
  const b=BACKUP.unpack(text),list=b?.data?.[MEDS_KEY];
  if(!list||typeof list!=='object'){toast('В файле нет списка лекарств.');return}
  const n=Object.keys(list).length;
  if(meds.size&&!confirm(`Заменить весь список на этом устройстве списком из файла от ${timeText(b.exported)} (${n} ${pl(n,['лекарство','лекарства','лекарств'])})?`))return;
  if(!BACKUP.restore(localStorage,DATA_KEYS,b.data)){toast('Не получилось сохранить данные на устройстве.');return}
  read();noteChange();mode='all';tag='';$('q').value='';render();scrollTo(0,0);toast('Данные загружены.')};

/* Копия на Яндекс Диске, состояние см. DISK.due */

const DISK_ERRORS={auth:'Ключ не подходит, впишите новый.',space:'На Диске нет места.',network:'Нет связи с Диском, копия уйдёт позже.'};
let disk=load(DISK_KEY),diskTimer=0,diskBusy=false,diskWarned=false;

function noteChange(){if(!disk.token)return;disk.rev=(disk.rev||0)+1;store(DISK_KEY,disk);scheduleCopy()}
function scheduleCopy(){clearTimeout(diskTimer);diskTimer=setTimeout(sendCopy,DISK_DELAY)}
async function sendCopy(){clearTimeout(diskTimer);if(diskBusy||!DISK.due(disk))return;
  // Новое устройство до загрузки копии ничего не отправляет, самой свежей на Диске остаётся копия с данными.
  if(DATA_KEYS.every(k=>localStorage.getItem(k)===null))return;
  const started=disk,{rev}=disk,now=new Date();
  diskBusy=true;renderDisk();
  const result=await DISK.upload(started.token,DISK.fileName(now),BACKUP.pack(localStorage,DATA_KEYS,now));
  diskBusy=false;
  // Отключение ключа и новый ключ во время отправки заменяют объект состояния.
  if(disk!==started){renderDisk();sendCopy();return}
  disk=DISK.settle(disk,rev,now,result);store(DISK_KEY,disk);renderDisk();
  if(result==='ok'&&DISK.due(disk))scheduleCopy();
  if(result==='auth'&&!diskWarned){diskWarned=true;toast('Ключ Яндекс Диска не подходит.',()=>$('data').scrollIntoView(),'Заменить')}}
function renderDisk(){const asking=!disk.token||disk.error==='auth';
  $('disk-form').hidden=$('disk-get').hidden=!asking;$('disk-off').hidden=!disk.token;
  let s='С ключом копия списка уходит в папку «Приложения» на Диске после каждой правки.',err='';
  if(disk.token){s=diskBusy?'Копия отправляется…':disk.at?`Последняя копия ${timeText(new Date(disk.at))}.`:'С этого устройства копий ещё не было.';
    if(!diskBusy&&disk.error)err=DISK_ERRORS[disk.error]||`Диск не принял копию (ошибка ${disk.error}).`}
  $('disk-state').innerHTML=esc(s)+(err?` <span class="disk-err">${esc(err)}</span>`:'')}
$('disk-form').onsubmit=e=>{e.preventDefault();const i=$('disk-token'),token=i.value.trim();if(!token)return;i.value='';i.blur();
  disk={token,rev:1};if(!store(DISK_KEY,disk))toast('Не получилось сохранить ключ на устройстве.');renderDisk();sendCopy()};
$('disk-off').onclick=()=>{clearTimeout(diskTimer);disk={};store(DISK_KEY,disk);renderDisk()};

/* Запуск */

addEventListener('storage',e=>{if(e.key===MEDS_KEY){read();render()}});
// Приложение на айфоне может днями висеть в памяти: при возврате сроки пересчитываются, а неушедшая копия отправляется.
document.addEventListener('visibilitychange',()=>{if(!document.hidden){render();sendCopy()}});
read();render();renderDisk();sendCopy();
navigator.storage?.persist?.().catch(()=>{});
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
