import { activityPhotos } from './nofa-activity-photos.mjs';
import { units } from './nofa-units.mjs';
import { activities, departures } from './nofa-pricing.mjs';
import { $, money } from './nofa-shared.mjs';

function range(first, last) {
  return '<bdi dir="ltr">' + first + ' – ' + last + '</bdi>';
}

function rates(weekday, weekend, unit) {
  if (weekday === null) return 'السعر عند الطلب';
  if (weekday === weekend) return money(weekday) + ' <small>' + unit + '</small>';
  return money(weekday) + ' وسط الأسبوع · ' + money(weekend) + ' الجمعة والسبت <small>' + unit + '</small>';
}

export function initUnits(grid) {
  const dialog = $('photoDialog');
  let activeUnit;
  let activePhoto = 0;
  let photoTrigger;

  if (!grid.querySelector('.unit-card')) grid.innerHTML = units.map(unit => `
    <article class="unit-card">
      <div class="unit-gallery"><img src="${unit.cover}" alt="${unit.name_ar}" loading="lazy" decoding="async"></div>
      <div class="unit-body">
        <h4>${unit.name_ar}</h4>
        <div class="unit-feats"><span>${unit.area_numeric_sqm} م²</span><span>حتى ${unit.max_guests} ضيوف</span><span>${unit.bedrooms} غرف نوم</span></div>
        <details>
          <summary>مواصفات الوحدة</summary>
          <p>${unit.description_ar}</p><p><b>الأسرّة</b> · ${unit.beds}</p>
          <p><b>الصالة</b> · ${unit.living_area}</p><p><b>الحمام</b> · ${unit.bathroom}</p><p><b>المساحة الخارجية</b> · ${unit.outdoor}</p>
        </details>
        <div class="unit-price"><div class="price">${rates(unit.pricing.weekday, unit.pricing.weekend, 'لليلة الواحدة')}</div></div>
        <div class="unit-actions">
          <button type="button" class="outline" data-photos="${unit.id}" aria-label="صور ${unit.name_ar}">عرض الصور (${unit.photos.length})</button>
          <a class="book-mini" href="/booking/?unit=${unit.id}">اختر الوحدة</a>
        </div>
      </div>
    </article>`).join('');

  function showPhoto(index) {
    const count = activeUnit.photos.length;
    activePhoto = (index + count) % count;
    const photo = activeUnit.photos[activePhoto];
    $('photoMain').src = photo.src;
    $('photoMain').alt = photo.alt;
    $('photoCaption').textContent = photo.alt + ' · ' + (activePhoto + 1) + ' / ' + count;
    Array.from($('photoThumbs').children).forEach((button, i) => {
      button.setAttribute('aria-pressed', String(i === activePhoto));
    });
  }

  function openGallery(unit, trigger) {
    activeUnit = unit;
    photoTrigger = trigger;
    $('photoTitle').textContent = unit.name_ar;
    $('photoThumbs').innerHTML = unit.photos.map((photo, i) =>
      `<button type="button" data-photo-index="${i}" aria-label="${photo.alt}"><img alt="" src="${photo.src}" loading="lazy"></button>`
    ).join('');
    showPhoto(0);
    dialog.showModal();
  }

  $('closePhotos').addEventListener('click', () => dialog.close());
  $('prevPhoto').addEventListener('click', () => showPhoto(activePhoto - 1));
  $('nextPhoto').addEventListener('click', () => showPhoto(activePhoto + 1));
  $('photoThumbs').addEventListener('click', event => {
    const button = event.target.closest('[data-photo-index]');
    if (button) showPhoto(Number(button.dataset.photoIndex));
  });
  dialog.addEventListener('close', () => photoTrigger?.focus({ preventScroll: true }));
  dialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') showPhoto(activePhoto + 1);
    if (event.key === 'ArrowRight') showPhoto(activePhoto - 1);
  });

  grid.addEventListener('click', event => {
    const button = event.target.closest('[data-photos]');
    if (button) openGallery(units.find(unit => unit.id === Number(button.dataset.photos)), button);
  });
}

export function initActivities(grid) {
  const experiences = activities.filter(activity => activity.category === grid.dataset.category);
  grid.innerHTML = experiences.map(activity => `
    <article class="activity-card">
      <figure class="service-photo">
        <button type="button" data-service-photo="${activityPhotos[activity.id].path}" data-caption="${activityPhotos[activity.id].caption}" aria-label="تكبير صورة ${activity.name}">
          <img src="${activityPhotos[activity.id].path}" alt="${activityPhotos[activity.id].caption}" width="${activityPhotos[activity.id].width}" height="${activityPhotos[activity.id].height}" loading="lazy" decoding="async">
        </button>
        <figcaption>${activityPhotos[activity.id].caption}</figcaption>
      </figure>
      <h4>${activity.name}</h4>
      <p>${activity.description}</p>
      ${departures[activity.id] ? `<p><b>الأحد–الخميس:</b> <bdi dir="ltr">${departures[activity.id][0].join(' · ')}</bdi><br><b>الجمعة–السبت:</b> <bdi dir="ltr">${departures[activity.id][1].join(' · ')}</bdi></p>` : ''}
      <p>${activity.note}</p>
      <p class="activity-price">${rates(activity.weekday, activity.weekend, activity.id === 'private' ? 'للمركبة حتى 6 أشخاص' : 'للشخص')}</p>
      <a class="book-mini" href="/booking/?activity=${activity.id}">اختر التجربة</a>
    </article>`).join('');
}
