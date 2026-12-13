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
 const replace=s=>s.replace(/(?:\+?966535938971|0535939871|966535939871|0535939871)/g,m=>m.startsWith('+')?'+966553462341':m.startsWith('966')?'966553462341':'0553462341');
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
 let n;while(n=walker.nextNode()){if(!['SCRIPT','STYLE','TEXTAREA'].includes(n.parentElement?.tagName))n.nodeValue=replace(n.nodeValue);}
 for(const a of document.querySelectorAll('a[href]')){const href=a.getAttribute('href');if(/535938971|535939871|0535939871/.test(href))a.setAttribute('href',replace(href));}
}
updatePhone();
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
 for(const link of document.querySelectorAll('a[href*="booking/?"]')){
  const u=new URL(link.href,location.href);if(u.origin!==location.origin)continue;
  const kind=['unit','activity','service'].find(k=>u.searchParams.has(k));if(!kind)continue;
  const id=u.searchParams.get(kind);if(!nameOf(kind,id))continue;
  const card=link.closest('article');if(card){
    const price=document.createElement('p');price.className='activity-price';price.textContent=rateOf(kind,id)+(kind==='service'&&id==='sports-17'?tr(' · الكرة الطائرة مجانية',' · Volleyball is free'):'');
    if(!card.querySelector('.activity-price,.unit-price'))link.before(price);
    const add=document.createElement('button');add.type='button';add.className='outline';add.textContent=tr('أضف إلى الحجز','Add to booking');add.onclick=()=>{writeCart(addSelection(readCart(),kind,id));render();add.textContent=tr('تمت الإضافة','Added');};link.before(add);
    if(kind==='service'&&id==='sports-17'){const extra=document.createElement('button');extra.type='button';extra.className='outline';extra.textContent=tr('أضف الكرة الطائرة','Add volleyball');extra.onclick=()=>{writeCart(addSelection(readCart(),'service','sports-volleyball'));render();};link.before(extra);}
  }
  link.href=bookingPath()+'?'+kind+'='+encodeURIComponent(id);
 }
 render();
}
