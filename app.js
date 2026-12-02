(()=>{
const API='https://api.changes.tg';
const tg=window.Telegram?.WebApp;if(tg){tg.ready();tg.expand();tg.setHeaderColor?.('#0d111d');tg.setBackgroundColor?.('#0d111d')}
const $=id=>document.getElementById(id),msg=$('message');
let currency='both',gifts=[],selectedGift=null,attributes={models:[],backdrops:[],symbols:[]},selected={models:[],backdrops:[],symbols:[]};
const defaults={gift:'*',currency:'both',gramMin:'0',gramMax:'100000',starsMin:'',starsMax:'',sources:'all',notify:true,owner:true};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const arr=d=>Array.isArray(d)?d:Array.isArray(d?.items)?d.items:Array.isArray(d?.gifts)?d.gifts:Array.isArray(d?.data)?d.data:[];
const nameOf=x=>typeof x==='string'?x:(x?.name??x?.title??x?.gift??x?.slug??x?.telegramName??'');
const idOf=x=>String(typeof x==='string'?x:(x?.name??x?.title??x?.gift??x?.slug??x?.id??''));
async function get(path){const r=await fetch(API+path);if(!r.ok)throw new Error('API '+r.status);return r.json()}
function show(text){msg.textContent=text;msg.classList.add('show')}
function save(){const s={gift:$('gift').value,currency,gramMin:$('gramMin').value,gramMax:$('gramMax').value,starsMin:$('starsMin').value,starsMax:$('starsMax').value,sources:$('sources').value,notify:$('notify').checked,owner:$('owner').checked,selected};localStorage.setItem('giftHunterFilters',JSON.stringify(s));return s}
function setImage(urls){
const img=$('previewImage'),fallback=$('previewFallback');
const candidates=(Array.isArray(urls)?urls:[urls]).filter(Boolean);
let index=0;
img.onload=()=>{img.style.display='block';fallback.style.display='none'};
img.onerror=()=>{index++;if(index<candidates.length){img.src=candidates[index]}else{img.style.display='none';fallback.style.display='block'}};
if(!candidates.length){img.removeAttribute('src');img.style.display='none';fallback.style.display='block';return}
img.style.display='none';fallback.style.display='block';img.src=candidates[0];
}
function findValueDeep(obj,keys,depth=0){
if(!obj||typeof obj!=='object'||depth>5)return null;
for(const key of keys){const value=obj[key];if(value!==undefined&&value!==null&&value!=='')return value}
for(const value of Object.values(obj)){if(value&&typeof value==='object'){const found=findValueDeep(value,keys,depth+1);if(found!==null)return found}}
return null;
}
function originalId(g){
return findValueDeep(g,['giftId','originalId','stickerId','documentId','id']);
}
async function updatePreview(g){
$('previewName').textContent=g?nameOf(g):'Все подарки';
$('previewHint').textContent=g?'Загружаем изображение подарка…':'Выбери подарок, чтобы увидеть его изображение';
if(!g){setImage(null);return}
const direct=findValueDeep(g,['imageUrl','image_url','image','photo','thumbnail','preview','img']);
if(typeof direct==='string'&&/^https?:\/\//i.test(direct)){
setImage([direct]);$('previewHint').textContent='Коллекционный подарок Telegram';return;
}
try{
let details=null,oid=originalId(g);
if(!oid||String(oid)===nameOf(g)){
details=await get('/gift/'+encodeURIComponent(nameOf(g)));
oid=originalId(details)||oid;
}
const detailImage=details&&findValueDeep(details,['imageUrl','image_url','image','photo','thumbnail','preview','img']);
if(typeof detailImage==='string'&&/^https?:\/\//i.test(detailImage)){
setImage([detailImage]);$('previewHint').textContent='Коллекционный подарок Telegram';return;
}
if(oid){
const encoded=encodeURIComponent(String(oid));
setImage([`${API}/original/${encoded}.svg`,`${API}/original/${encoded}.png`]);
$('previewHint').textContent='Коллекционный подарок Telegram';
}else{
$('previewHint').textContent='Изображение для этого подарка пока недоступно';
setImage(null);
}
}catch(e){
$('previewHint').textContent='Не удалось загрузить изображение подарка';
setImage(null);
}
}
function normalizeList(data){return arr(data).map(x=>typeof x==='string'?{name:x}:x).filter(x=>nameOf(x))}
function renderOptions(kind){const list=attributes[kind],target=$(kind+'List');if(!list.length){target.innerHTML='<div class="empty">Нет данных для этого подарка</div>';return}
const allLabel={models:'Все модели',backdrops:'Все фоны',symbols:'Все узоры'}[kind];
target.innerHTML=`<label class="option all-option"><input type="checkbox" data-all="${kind}" ${selected[kind].length===0?'checked':''}><span>${allLabel}</span></label>`+list.map((x,i)=>{const n=nameOf(x),id=idOf(x),rarity=x.rarity??x.rarityPermille;return `<label class="option"><input type="checkbox" data-kind="${kind}" data-index="${i}" ${selected[kind].includes(id)?'checked':''}><span>${esc(n)}${rarity!==undefined?` <small>${esc(rarity)}${Number(rarity)<=100?'%':''}</small>`:''}</span></label>`}).join('');
target.querySelectorAll('input').forEach(input=>input.addEventListener('change',()=>{if(input.dataset.all){selected[kind]=[]}else{const id=idOf(list[Number(input.dataset.index)]);if(input.checked){if(!selected[kind].includes(id))selected[kind].push(id)}else selected[kind]=selected[kind].filter(v=>v!==id)}renderOptions(kind);updateTrigger(kind);save()}));
updateTrigger(kind)}
function updateTrigger(kind){const n=selected[kind].length,all={models:'Все модели',backdrops:'Все фоны',symbols:'Все узоры'}[kind];const btn=document.querySelector(`[data-target="${kind}List"]`);if(btn)btn.innerHTML=`${n?`Выбрано: ${n}`:all}<span>▾</span>`}
async function loadGiftAttributes(gift){attributes={models:[],backdrops:[],symbols:[]};selected={models:[],backdrops:[],symbols:[]};['models','backdrops','symbols'].forEach(k=>{renderOptions(k);updateTrigger(k)});if(!gift||$('gift').value==='*'){updatePreview(null);return}
$('catalogStatus').textContent='Загрузка фильтров…';
const key=encodeURIComponent(nameOf(gift));
const results=await Promise.allSettled([get('/models/'+key+'?sorted'),get('/backdrops/'+key+'?sorted'),get('/symbols/'+key+'?sorted')]);
['models','backdrops','symbols'].forEach((k,i)=>{if(results[i].status==='fulfilled')attributes[k]=normalizeList(results[i].value);renderOptions(k)});
updatePreview(gift);$('catalogStatus').textContent='Каталог подключён';save()}
async function loadCatalog(){try{$('catalogStatus').textContent='Загрузка каталога…';const data=await get('/gifts');gifts=normalizeList(data);if(!gifts.length)throw new Error('API вернул пустой список подарков');$('gift').innerHTML='<option value="*">Все подарки</option>'+gifts.map((g,i)=>`<option value="${i}">${esc(nameOf(g))}</option>`).join('');$('catalogStatus').textContent=`Загружено: ${gifts.length} подарков`;const stored=JSON.parse(localStorage.getItem('giftHunterFilters')||'null');if(stored?.gift!=='*'&&stored?.gift!==undefined){const found=gifts.findIndex(g=>nameOf(g)===stored.gift);if(found>=0)$('gift').value=String(found)}$('gift').dispatchEvent(new Event('change'))}catch(e){$('catalogStatus').textContent='Каталог недоступен';show('Не удалось загрузить каталог GiftChanges API. Проверь подключение к интернету или попробуй обновить страницу. Ошибка: '+e.message)}}
$('gift').addEventListener('change',async()=>{const v=$('gift').value;selectedGift=v==='*'?null:gifts[Number(v)];updatePreview(selectedGift);try{await loadGiftAttributes(selectedGift)}catch(e){$('catalogStatus').textContent='Ошибка атрибутов';show('Не удалось загрузить модели, фоны и узоры: '+e.message)}});
document.querySelectorAll('.multi-trigger').forEach(b=>b.addEventListener('click',()=>{const id=b.dataset.target;document.querySelectorAll('.multi-list').forEach(el=>{if(el.id!==id)el.classList.remove('open')});$(id).classList.toggle('open')}));
document.addEventListener('click',e=>{if(!e.target.closest('.multi'))document.querySelectorAll('.multi-list').forEach(el=>el.classList.remove('open'))});
$('currency').addEventListener('click',e=>{const b=e.target.closest('button[data-value]');if(!b)return;currency=b.dataset.value;document.querySelectorAll('#currency button').forEach(x=>x.classList.toggle('selected',x===b));$('gramBlock').style.display=currency==='stars'?'none':'block';$('starsBlock').style.display=currency==='gram'?'none':'block';save()});
['gramMin','gramMax','starsMin','starsMax','sources','notify','owner'].forEach(id=>$(id).addEventListener('change',save));
$('reset').onclick=()=>{Object.entries(defaults).forEach(([k,v])=>{if(k==='currency')currency=v;else if($(k))$(k).value=v});['notify','owner'].forEach(k=>$(k).checked=defaults[k]);selected={models:[],backdrops:[],symbols:[]};document.querySelectorAll('#currency button').forEach(b=>b.classList.toggle('selected',b.dataset.value==='both'));$('gramBlock').style.display='block';$('starsBlock').style.display='block';$('gift').value='*';$('gift').dispatchEvent(new Event('change'));save();show('Фильтры сброшены.')};
$('search').onclick=()=>{const s=save(),gm=Number(s.gramMin||0),gx=Number(s.gramMax||100000),sm=s.starsMin===''?null:Number(s.starsMin),sx=s.starsMax===''?null:Number(s.starsMax);if(gm<0||gx<gm||gx>100000||sm!==null&&sm<0||sx!==null&&sx<0||sm!==null&&sx!==null&&sm>sx){show('Проверь диапазоны цен: минимум не должен превышать максимум. Максимум GRAM — 100 000.');return}show('Фильтры сохранены. Каталог и атрибуты загружены, но поиск объявлений и отправка результатов в чат бота ещё не подключены.');tg?.HapticFeedback?.notificationOccurred('success')};

const themeButton=$('themeButton'),themeMenu=$('themeMenu');
const allowedThemes=['neutral','slate','blue','sky','cyan','teal','green','lime','yellow','amber','orange','coral','red','rose','pink','fuchsia','purple','violet','indigo','brown'];
function applyTheme(theme){
const value=allowedThemes.includes(theme)?theme:'neutral';
document.documentElement.dataset.theme=value;
localStorage.setItem('giftHunterTheme',value);
themeMenu.querySelectorAll('button').forEach(b=>b.classList.toggle('active',b.dataset.theme===value));
}
applyTheme(localStorage.getItem('giftHunterTheme')||'neutral');
themeButton.addEventListener('click',()=>themeMenu.classList.toggle('open'));
themeMenu.querySelectorAll('button[data-theme]').forEach(b=>b.addEventListener('click',()=>{applyTheme(b.dataset.theme);themeMenu.classList.remove('open')}));
document.addEventListener('click',e=>{if(!e.target.closest('.theme-picker'))themeMenu.classList.remove('open')});

(async()=>{try{const s=JSON.parse(localStorage.getItem('giftHunterFilters')||'null');if(s){currency=s.currency||'both';['gramMin','gramMax','starsMin','starsMax','sources'].forEach(k=>{if(s[k]!==undefined)$(k).value=s[k]});['notify','owner'].forEach(k=>{if(s[k]!==undefined)$(k).checked=s[k]})}}catch{}document.querySelectorAll('#currency button').forEach(b=>b.classList.toggle('selected',b.dataset.value===currency));$('gramBlock').style.display=currency==='stars'?'none':'block';$('starsBlock').style.display=currency==='gram'?'none':'block';await loadCatalog()})();
})();