import { bookingLink } from './nofa-whatsapp.mjs';
import { services } from './nofa-services.mjs';
import { units } from './nofa-units.mjs';
import { activities, getQuote, nextDate, todayInRiyadh, getDepartures, servicePriceText } from './nofa-pricing.mjs';
import { $, money } from './nofa-shared.mjs';

export function initBooking() {
  const en = document.documentElement.lang === 'en';
  const tr = (ar, english) => en ? english : ar;
  const unitNames = ['Bungalow with private pool','Luxury one-bedroom villa','Royal two-bedroom villa','Terrace villa','Collection two-bedroom villa','Family two-bedroom villa','Family three-bedroom villa'];
  const activityNames = {wild:'Wildlife safari',private:'Private vehicle safari',horse:'Horse safari',camel:'Camel safari',park:'Adventure park'};
  const serviceNames = ['Amani treatments','Moroccan hammam','Jacuzzi and steam room','Hair and nail salon','Fitness','Ladies outdoor pool','Business meetings','Conferences','Private dining','Weddings','Bridal and honeymoon','Padel','Kayaking','Golf','Mini golf','Billiards and table tennis','Tennis and volleyball','Cycling and running','Cinema','Bowling','Indoor adventure playground','Kids club','Family holiday package','Aquarabia package','Six Flags package','Group horse safari','Day Pass','Games room','Pedal boats','Afternoon tea and occasions'];
  const unitName = u => en ? unitNames[u.id-1] : u.name_ar;
  const activityName = a => en ? activityNames[a.id] : a.name;
  const serviceName = s => en ? serviceNames[services.indexOf(s)] : s.name;

  const form = $('bookForm');
  const modes = $('mode');
  const unitSel = $('unitSel');
  const activitySel = $('activitySel');
  const checkin = $('checkin');
  const checkout = $('checkout');
  const activityDate = $('activityDate');
  const activityTime = $('activityTime');
  const participants = $('participants');

  unitSel.add(new Option(tr('اختر الوحدة','Select accommodation'), ''));
  units.forEach(unit => unitSel.add(new Option(unitName(unit), unit.id)));
  activitySel.add(new Option(tr('اختر الفعالية','Select activity'), ''));
  activities.forEach(activity => activitySel.add(new Option(activityName(activity) + (activity.weekday===null?'':' · '+activity.weekday+' / '+activity.weekend+' SAR'), activity.id)));

  const serviceSel = $('serviceSel');
  serviceSel.add(new Option(tr('اختر الخدمة أو العرض','Select service'), ''));
  services.forEach(service => serviceSel.add(new Option(serviceName(service) + (servicePriceText(service.id,en)?' · '+servicePriceText(service.id,en):''), service.id)));
  const selection = new URLSearchParams(window.location.search);
  const selectedService = services.find(service => service.id === selection.get('service'));
  if (selectedService) {
    modes.value = 'service';
    serviceSel.value = selectedService.id;
  }
  const selectedUnit = units.find(unit => String(unit.id) === selection.get('unit'));
  const selectedActivity = activities.find(activity => activity.id === selection.get('activity'));
  if (selectedUnit) unitSel.value = selectedUnit.id;
  if (selectedActivity) {
    activitySel.value = selectedActivity.id;
    modes.value = selectedUnit ? 'combined' : 'activity';
  }

  function fieldset(id, enabled) {
    $(id).hidden = !enabled;
    $(id).disabled = !enabled;
  }

  function requestValues() {
    return {
      service: serviceSel.value, serviceDate: $('serviceDate').value, servicePeople: $('servicePeople').valueAsNumber,
      mode: modes.value, unit: Number(unitSel.value), checkin: checkin.value, checkout: checkout.value,
      adults: $('adults').valueAsNumber, kids: $('kids').valueAsNumber, activity: activitySel.value,
      activityDate: activityDate.value, activityTime: activityTime.value, participants: participants.valueAsNumber,
      giraffe: $('giraffe').valueAsNumber, elephant: $('elephant').valueAsNumber
    };
  }

  function sync() {
    const request = requestValues();
    const today = todayInRiyadh();
    const combined = request.mode === 'combined';
    fieldset('stayFields', request.mode === 'stay' || combined);
    fieldset('activityFields', request.mode === 'activity' || combined);
    fieldset('serviceFields', request.mode === 'service');
    $('serviceDate').min = today;
    checkin.min = today;
    checkout.min = nextDate(checkin.value || today);
    activityDate.min = combined && checkin.value > today ? checkin.value : today;
    activityDate.max = combined && checkout.value >= activityDate.min ? checkout.value : '';
    const activity = activities.find(item => item.id === request.activity);
    activityTime.min = activity?.first ?? '';
    activityTime.max = activity?.last ?? '';
    $('timeHint').textContent = getDepartures(request.activity,request.activityDate).join(' · ');
    const feeding = request.mode !== 'stay' && request.activity === 'wild';
    $('safariExtras').hidden = !feeding;
    for (const input of [$('giraffe'), $('elephant')]) {
      input.disabled = !feeding;
      input.max = participants.valueAsNumber || 50;
    }
    let rateHint=$('visibleActivityRate');
    if(!rateHint){ rateHint=document.createElement('p');rateHint.id='visibleActivityRate';rateHint.className='activity-price';rateHint.setAttribute('aria-live','polite');$('quoteBody').before(rateHint); }
    const selected=services.find(x=>x.id===request.service);
    rateHint.textContent=request.mode==='service'&&selected?servicePriceText(selected.id,en):request.mode!=='stay'&&activity&&activity.weekday!==null?tr('الأحد–الخميس ','Sun–Thu ')+activity.weekday+' SAR · '+tr('الجمعة–السبت ','Fri–Sat ')+activity.weekend+' SAR'+(activity.id==='wild'?tr(' · دون سنتين مجانًا؛ عدد المشاركين المدفوعين فقط.',' · Under 2 free; enter paying participants only.'):''):'';
    const quote = getQuote(request, today);
    renderQuote(quote);
    return { request, quote };
  }

  function line(label, value, className = 'quote-line') {
    const row = document.createElement('div');
    const title = document.createElement('span');
    const amount = document.createElement('b');
    row.className = className;
    title.textContent = label;
    amount.textContent = value;
    row.append(title, amount);
    return row;
  }

  function renderQuote(quote) {
    const { stay, event } = quote;
    const summary = $('quoteBody');
    if (quote.error) {
      summary.textContent = en ? 'Check the selected dates, capacity and required fields.' : quote.error;
      return;
    }
    const rows = [];
    if (quote.service) rows.push(line(serviceName(quote.service), servicePriceText(quote.service.id,en)||tr('السعر والتوفر عند المراجعة','Price and availability on request')));
    if(quote.range) rows.push(line(tr('إجمالي تقديري للدخول','Estimated day pass total'),money(quote.range[0])+' – '+money(quote.range[1])));
    if (stay) {
      rows.push(line(unitName(stay.unit), stay.total === null ? tr('السعر عند الطلب','Price on request') : money(stay.total)));
      rows.push(line(tr('الليالي','Nights'), stay.weekdayNights + tr(' وسط الأسبوع · ',' weekday · ') + stay.weekendNights + tr(' نهاية الأسبوع',' weekend')));
    }
    if (event) {
      rows.push(line(activityName(event.activity), event.total === null ? tr('السعر عند الطلب','Price on request') : money(event.total - event.extrasTotal)));
      if (event.extrasTotal) rows.push(line(tr('إطعام الحيوانات','Animal feeding'), money(event.extrasTotal)));
    }
    if (quote.total !== null) rows.push(line(tr('الإجمالي التقديري','Estimated total'), money(quote.total), 'quote-total'));
    else if (quote.knownTotal) rows.push(line(tr('المبلغ المحسوب · إجمالي الطلب يُؤكَّد لاحقًا','Known subtotal; final total pending'), money(quote.knownTotal), 'quote-total'));
    summary.replaceChildren(...rows);
  }

  form.addEventListener('input', sync);
  form.addEventListener('change', sync);
  form.addEventListener('submit', event => {
    event.preventDefault();
    const {request, quote} = sync();
    if (quote.error || !form.reportValidity()) return;
    try {
      const link = bookingLink(request, quote, {name:$('gname').value.trim(),phone:$('guestPhone').value.trim(),email:$('guestEmail').value.trim(),notes:$('notes').value.trim()});
      window.location.assign(link);
    } catch (error) { $('quoteBody').textContent = error.message; }
  });
  sync();
}
