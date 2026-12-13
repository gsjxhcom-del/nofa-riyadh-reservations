import { services, servicePrice } from './nofa-services.mjs';
import { $ } from './nofa-shared.mjs';
import { todayInRiyadh } from './nofa-pricing.mjs';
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
burger.addEventListener('click', () => {
  burger.setAttribute('aria-expanded', String(nav.classList.toggle('open')));
});
nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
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
$('closeServiceImage').addEventListener('click', () => serviceImageDialog.close());
serviceImageDialog.addEventListener('close', () => serviceImageTrigger?.focus({preventScroll:true}));

for(const link of document.querySelectorAll('a[href*="service="]')){const id=new URL(link.href,location.href).searchParams.get('service');const service=services.find(s=>s.id===id);if(!service||!link.closest('article'))continue;const price=document.createElement('p');price.className='activity-price';price.textContent=servicePrice(service)+(id==='sports-17'?' · الكرة الطائرة مجانية':'');link.before(price);if(id==='sports-17'){const extra=link.cloneNode(true);extra.href='/booking/?service=sports-volleyball';extra.textContent='اختر الكرة الطائرة';link.after(extra);}}
