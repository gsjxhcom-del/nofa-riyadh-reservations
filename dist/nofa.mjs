import { units } from './nofa-units.mjs';
import { services, servicePrice, localizedServiceName } from './nofa-services.mjs';
import { $, english, tr, money, readCart, writeCart, addSelection, bookingPath } from './nofa-shared.mjs';
import { todayInRiyadh, activities } from './nofa-pricing.mjs';
import { initBooking } from './nofa-booking.mjs';
import { initActivities, initUnits } from './nofa-catalog.mjs';

const legacySections = new Map([
  ['#about', '/destination/'],
  ['#location', '/destination/#location'],
  ['#facilities', '/destination/#facilities'],
  ['#dining', '/destination/#dining'],
  ['#en', '/destination/#en'],
  ['#units', '/units/'],
  ['#gallery', '/units/'],
  ['#activities', '/activities/'],
  ['#safari', '/safari/'],
  ['#offers', '/offers/'],
  ['#booking', '/booking/'],
  ['#policies', '/booking/#policies']
]);

function redirectLegacySection() {
  const target = legacySections.get(window.location.hash);
  if (window.location.pathname === '/' && target) window.location.replace(target);
}

redirectLegacySection();
window.addEventListener('hashchange', redirectLegacySection);

updatePhone();
const unitsGrid = $('unitsGrid');
const activityGrid = $('activityGrid');
const emptyOffers = $('noSeasonalOffers');
if (unitsGrid) initUnits(unitsGrid);
if (activityGrid) initActivities(activityGrid);
if ($('bookForm')) initBooking();
if (emptyOffers) {
  const today = todayInRiyadh();
  const offers = Array.from(document.querySelectorAll('[data-valid-through]'));
  for (const offer of offers) offer.hidden = offer.dataset.validThrough < today;
  emptyOffers.hidden = offers.some(offer => !offer.hidden);
}

const burger = $('burger');
const nav = $('mainNav');
burger?.addEventListener('click', () => {
  burger.setAttribute('aria-expanded', String(nav.classList.toggle('open')));
});
nav?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  nav.classList.remove('open');
  burger.setAttribute('aria-expanded', 'false');
}));

const serviceImageDialog = $('serviceImageDialog');
let serviceImageTrigger;
document.addEventListener('click', event => {
  const button = event.target.closest('[data-service-photo]');
  if (!button) return;
  serviceImageTrigger = button;
  $('serviceImage').src = button.dataset.servicePhoto;
  $('serviceImage').alt = button.dataset.caption;
  $('serviceImageCaption').textContent = button.dataset.caption;
  serviceImageDialog.showModal();
});
$('closeServiceImage')?.addEventListener('click', () => serviceImageDialog.close());
serviceImageDialog?.addEventListener('close', () => serviceImageTrigger?.focus({preventScroll:true}));


const en=english();
const unitNames=['Bungalow','Luxury villa','Royal villa','Terrace villa','Collection villa','Family two-bedroom villa','Family three-bedroom villa'];
const activityNames={wild:'Wildlife safari',private:'Private vehicle safari',horse:'Horse safari',camel:'Camel safari',park:'Adventure park'};
function nameOf(kind,id){if(kind==='unit'){const u=units.find(x=>x.id===Number(id));return u?(en?unitNames[u.id-1]:u.name_ar):'';}if(kind==='activity'){const a=activities.find(x=>x.id===id);return a?(en?activityNames[id]:a.name):'';}const service=services.find(x=>x.id===id);return service?localizedServiceName(service,en):'';}
function rateOf(kind,id){
 if(kind==='service'){const s=services.find(x=>x.id===id);return s?servicePrice(s,en):'';}
 const a=kind==='unit'?units.find(x=>x.id===Number(id))?.pricing:activities.find(x=>x.id===id);
 if(!a)return '';
 const suffix=kind==='unit'?tr(' / ليلة',' / night'):id==='private'?tr(' / مركبة حتى 6 أشخاص',' / vehicle up to 6') :tr(' / شخص',' / person');
 if(a.weekday===null)return tr('السعر عند الطلب','On request');
 return (a.weekday===a.weekend?money(a.weekday):money(a.weekday)+tr(' وسط الأسبوع · ',' Sun–Thu · ')+money(a.weekend)+tr(' الجمعة والسبت',' Fri–Sat'))+suffix;
}
function updatePhone(){
 const replace=s=>s.replace(/(?:\+?966535938971|0535938971|\+?966535939871|0535939871)/g,m=>m.startsWith('+')?'+966553462341':m.startsWith('966')?'966553462341':'0553462341');
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
 let n;while(n=walker.nextNode()){if(!['SCRIPT','STYLE','TEXTAREA'].includes(n.parentElement?.tagName))n.nodeValue=replace(n.nodeValue);}
 for(const a of document.querySelectorAll('a[href]')){const href=a.getAttribute('href');if(/535938971|535939871|0535939871|0535938971/.test(href))a.setAttribute('href',replace(href));}
}
if(!$('bookForm')){
 const panel=document.createElement('aside');panel.className='nofa-browse-cart';panel.setAttribute('aria-label',tr('سلة الحجز','Booking basket'));
 const title=document.createElement('strong');title.textContent=tr('سلة الحجز','Booking basket');
 const detail=document.createElement('details');const summary=document.createElement('summary');detail.append(summary);
 const list=document.createElement('div');detail.append(list);
 const go=document.createElement('a');go.className='book-mini';go.href=bookingPath();go.textContent=tr('إكمال الحجز','Continue booking');
 panel.append(title,detail,go);document.body.append(panel);
 function render(){
  const c=readCart();const items=[...(c.unit?[['unit',c.unit]]:[]),...c.activities.map(x=>['activity',x]),...c.services.map(x=>['service',x.id])].filter(([k,id])=>nameOf(k,id));
  panel.hidden=!items.length;summary.textContent=items.length+' '+tr('اختيارات · الأسعار أدناه','selections · rates below');list.replaceChildren();
  for(const [kind,id] of items){const row=document.createElement('div');const text=document.createElement('span');text.textContent=nameOf(kind,id)+' — '+rateOf(kind,id);const remove=document.createElement('button');remove.type='button';remove.className='outline';remove.textContent=tr('إزالة','Remove');remove.onclick=()=>{const c=readCart();if(kind==='unit')c.unit=null;if(kind==='activity')c.activities=c.activities.filter(x=>x!==id);if(kind==='service')c.services=c.services.filter(x=>x.id!==id);writeCart(c);render();};row.append(text,remove);list.append(row);}
 }
 const category=location.pathname.replace(/^\/en\//,'/').split('/').filter(Boolean)[0]||'home';
 const pageItems=category==='safari'?activities.filter(a=>a.category==='safari').map(a=>['activity',a.id]):category==='activities'?[...activities.filter(a=>a.category==='activities').map(a=>['activity',a.id]),...services.filter(s=>s.id.startsWith('activities-')).map(s=>['service',s.id])]:['spa','sports','events','offers'].includes(category)?services.filter(s=>s.id.startsWith(category+'-')&&s.id!=='sports-volleyball').map(s=>['service',s.id]):[];
 const existing=new Set(Array.from(document.querySelectorAll('article a[href*="booking/?"]')).filter(a=>!a.closest('[hidden]')).map(a=>{const u=new URL(a.href,location.href);const k=['unit','activity','service'].find(k=>u.searchParams.has(k));return k+':'+u.searchParams.get(k);}));
 const missing=pageItems.filter(([k,id])=>!existing.has(k+':'+id));
 if(missing.length){
  const section=document.createElement('section');const container=document.createElement('div');container.className='container';
  const heading=document.createElement('h2');heading.textContent=tr('الأسعار المعتمدة في منصة الحجز','Booking platform rates');container.append(heading);
  const note=document.createElement('p');note.textContent=tr('تخضع المواعيد والتوفر وشروط الاستفادة للتأكيد.','Dates, availability and eligibility are subject to confirmation.');container.append(note);
  const grid=document.createElement('div');grid.className='directory-grid service-grid';
  for(const [kind,id] of missing){const card=document.createElement('article');const h=document.createElement('h3');h.textContent=nameOf(kind,id);const link=document.createElement('a');link.className='book-mini';link.href=bookingPath()+'?'+kind+'='+encodeURIComponent(id);link.textContent=tr('اختر للحجز','Select for booking');card.append(h);if(kind==='service'&&['activities-day-pass','events-tea-room','sports-pedal-boats','activities-game-room'].includes(id)){const desc=document.createElement('p');desc.textContent=id==='activities-day-pass'?tr('دخول المنتجع مع رصيد 500 ريال للمطاعم والمرافق والأنشطة.','Resort access with SAR 500 credit for dining, facilities and activities.'):id==='events-tea-room'?tr('شاي وحلويات وتنسيق للمجموعات وأعياد الميلاد.','Tea, sweets and arrangements for groups and birthdays.'):tr('تجربة ترفيهية داخل المنتجع.','Recreation at the resort.');card.append(desc);}card.append(link);grid.append(card);}
  container.append(grid);section.append(container);$('main')?.append(section);
 }
 for(const link of document.querySelectorAll('a[href*="booking/?"]')){
  const u=new URL(link.href,location.href);if(u.origin!==location.origin)continue;
  const kind=['unit','activity','service'].find(k=>u.searchParams.has(k));if(!kind)continue;
  const id=u.searchParams.get(kind);if(!nameOf(kind,id))continue;
  const card=link.closest('article');if(card){
    const price=document.createElement('p');price.className='activity-price';price.textContent=rateOf(kind,id)+(kind==='service'&&id==='sports-17'?tr(' · الكرة الطائرة مجانية',' · Volleyball is free'):'');
    if(!card.querySelector('.activity-price,.unit-price'))link.before(price);else if(en){const old=card.querySelector('.activity-price,.unit-price');old.textContent=price.textContent;}
    const add=document.createElement('button');add.type='button';add.className='outline';add.textContent=tr('أضف إلى الحجز','Add to booking');add.onclick=()=>{writeCart(addSelection(readCart(),kind,id));render();add.textContent=tr('تمت الإضافة','Added');};link.before(add);
    if(kind==='service'&&id==='sports-17'){const extra=document.createElement('button');extra.type='button';extra.className='outline';extra.textContent=tr('أضف الكرة الطائرة','Add volleyball');extra.onclick=()=>{writeCart(addSelection(readCart(),'service','sports-volleyball'));render();};link.before(extra);}
  }
  link.href=bookingPath()+'?'+kind+'='+encodeURIComponent(id);
 }
 render();
}
