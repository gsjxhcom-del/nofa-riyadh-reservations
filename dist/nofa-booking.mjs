import { services } from './nofa-services.mjs';
import { units } from './nofa-units.mjs';
import { activities, getQuote, nextDate, todayInRiyadh } from './nofa-pricing.mjs';
import { $, money } from './nofa-shared.mjs';

export function initBooking() {
  const form = $('bookForm');
  const modes = $('mode');
  const unitSel = $('unitSel');
  const activitySel = $('activitySel');
  const checkin = $('checkin');
  const checkout = $('checkout');
  const activityDate = $('activityDate');
  const activityTime = $('activityTime');
  const participants = $('participants');

  unitSel.add(new Option('اختر الوحدة', ''));
  units.forEach(unit => unitSel.add(new Option(unit.name_ar, unit.id)));
  activitySel.add(new Option('اختر الفعالية', ''));
  activities.forEach(activity => activitySel.add(new Option(activity.name, activity.id)));

  const serviceSel = $('serviceSel');
  serviceSel.add(new Option('اختر الخدمة أو العرض', ''));
  const availableServices = services.filter(service => !service.validThrough || service.validThrough >= todayInRiyadh());
  availableServices.forEach(service => {
    const label = service.priceUnit === 'per_person_hour' ? service.name + ' — ' + money(service.price) + ' للشخص/ساعة' : service.name;
    serviceSel.add(new Option(label, service.id));
  });
  const selection = new URLSearchParams(window.location.search);
  const selectedService = availableServices.find(service => service.id === selection.get('service'));
  if (selection.has('service')) modes.value = 'service';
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
      service: serviceSel.value, serviceDate: $('serviceDate').value, servicePeople: $('servicePeople').valueAsNumber, serviceHours: $('serviceHours').valueAsNumber,
      serviceTime: $('serviceTime').value, serviceFreeAge5: $('serviceFreeAge5').valueAsNumber,
      mode: modes.value, unit: Number(unitSel.value), checkin: checkin.value, checkout: checkout.value,
      adults: $('adults').valueAsNumber, kids: $('kids').valueAsNumber, activity: activitySel.value,
      activityDate: activityDate.value, activityTime: activityTime.value, participants: participants.valueAsNumber,
      giraffe: $('giraffe').valueAsNumber, elephant: $('elephant').valueAsNumber, ageConfirmed: $('ageConfirmed').checked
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
    const service = availableServices.find(item => item.id === request.service);
    const isService = request.mode === 'service';
    const hourly = isService && service?.priceUnit === 'per_person_hour';
    const breakfast = isService && service?.freeAge === 5;
    $('serviceHourly').hidden = !hourly;
    $('serviceHours').disabled = !hourly;
    $('serviceTime').disabled = !hourly;
    $('serviceBreakfast').hidden = !breakfast;
    $('serviceFreeAge5').disabled = !breakfast;
    $('serviceFreeAge5').max = Number.isInteger(request.servicePeople) ? request.servicePeople : 750;
    $('serviceHint').textContent = hourly ? '100 ر.س للشخص في الساعة · من 15:00 إلى 22:00.' : breakfast ? 'الطفل بعمر خمس سنوات مجانًا؛ أسعار بقية الأعمار عند الطلب.' : 'تراجع الإدارة الطلب وتؤكد السعر والتوفر.';
    checkin.min = today;
    checkout.min = nextDate(checkin.value || today);
    activityDate.min = combined && checkin.value > today ? checkin.value : today;
    activityDate.max = combined && checkout.value >= activityDate.min ? checkout.value : '';
    const activity = activities.find(item => item.id === request.activity);
    const ageRestricted = (request.mode === 'activity' || combined) && Boolean(activity?.minAge);
    $('ageConfirmation').hidden = !ageRestricted;
    $('ageConfirmed').disabled = !ageRestricted;
    if (!ageRestricted) $('ageConfirmed').checked = false;
    activityTime.min = activity?.first ?? '';
    activityTime.max = activity?.last ?? '';
    $('timeHint').textContent = activity?.first ? 'أول انطلاق ' + activity.first + ' · آخر انطلاق ' + activity.last : '';
    const feeding = (request.mode === 'activity' || combined) && request.activity === 'wild';
    $('safariExtras').hidden = !feeding;
    for (const input of [$('giraffe'), $('elephant')]) {
      input.disabled = !feeding;
      input.max = participants.valueAsNumber || 50;
    }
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
      summary.textContent = quote.error;
      return;
    }
    const rows = [];
    if (quote.service) {
      rows.push(line(quote.service.name, quote.total === null ? 'السعر والتوفر عند المراجعة' : money(quote.total)));
      if (quote.hours) rows.push(line('مدة الخدمة', quote.hours + ' ساعة'));
      if (quote.freeGuests) rows.push(line('الأطفال بعمر خمس سنوات (مجانًا)', String(quote.freeGuests)));
    }
    if (stay) {
      rows.push(line(stay.unit.name_ar, stay.total === null ? 'السعر عند الطلب' : money(stay.total)));
      rows.push(line('الليالي', stay.weekdayNights + ' وسط الأسبوع · ' + stay.weekendNights + ' نهاية الأسبوع'));
    }
    if (event) {
      rows.push(line(event.activity.name, event.total === null ? 'السعر عند الطلب' : money(event.total - event.extrasTotal)));
      if (event.extrasTotal) rows.push(line('إطعام الحيوانات', money(event.extrasTotal)));
    }
    if (quote.total !== null) rows.push(line('الإجمالي التقديري', money(quote.total), 'quote-total'));
    else if (quote.knownTotal) rows.push(line('المبلغ المحسوب · إجمالي الطلب يُؤكَّد لاحقًا', money(quote.knownTotal), 'quote-total'));
    summary.replaceChildren(...rows);
  }

  form.addEventListener('input', sync);
  form.addEventListener('change', sync);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const { request, quote } = sync();
    if (quote.error) {
      $('quoteBody').setAttribute('tabindex', '-1');
      $('quoteBody').focus();
      return;
    }
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    button.textContent = 'جارٍ إرسال الطلب…';
    try {
      let session;
      try { session = JSON.parse(sessionStorage.getItem('nofa-request') || 'null'); } catch {}
      if (!session) {
        session = { requestKey: crypto.randomUUID(), token: Array.from(crypto.getRandomValues(new Uint8Array(32)), n=>n.toString(16).padStart(2,'0')).join('') };
        sessionStorage.setItem('nofa-request', JSON.stringify(session));
      }
      const response = await fetch('/api/requests', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({request,requestKey:session.requestKey,token:session.token,name:$('gname').value.trim(),phone:$('guestPhone').value.trim(),email:$('guestEmail').value.trim(),carPlate:$('carPlate').value.trim(),notes:$('notes').value.trim()})
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'تعذر حفظ الطلب.');
      session.id = data.id;
      sessionStorage.setItem('nofa-request', JSON.stringify(session));
      const contact = showReceipt(session);
      // The request is persisted first. Opening a prefilled conversation never sends a message.
      window.location.assign(contact);
    } catch (error) {
      $('quoteBody').textContent = error.message;
    } finally { button.disabled = false; button.textContent = 'إرسال طلب الحجز'; }
  });

  function showReceipt(session) {
    form.hidden = true;
    const box = $('bookingReceipt');
    box.hidden = false;
    box.replaceChildren();
    const heading = document.createElement('h3');
    heading.textContent = 'تم استلام طلبك';
    const ref = document.createElement('p');
    ref.textContent = 'مرجع الطلب · ' + session.id;
    const state = document.createElement('p');
    state.setAttribute('aria-live','polite');
    const refresh = document.createElement('button');
    refresh.type = 'button';
    refresh.className = 'outline';
    refresh.textContent = 'تحديث حالة الطلب';
    async function check() {
      try {
        const response = await fetch('/api/status/'+session.id, {headers:{'X-Booking-Token':session.token}});
        const data = await response.json();
        if (!response.ok) throw new Error(data.error);
        state.textContent = {review:'قيد المراجعة',approved: 'موافقة مبدئية', awaiting_payment:'بانتظار الدفع',confirmed:'تم تأكيد حجزك',rejected:'مرفوض'}[data.status];
      } catch (error) { state.textContent=error.message || 'تعذر تحديث الحالة.'; }
    }
    refresh.onclick = check;
    const start = document.createElement('button');
    start.className='outline';
    start.type='button';
    start.textContent='طلب جديد';
    start.onclick=()=>{ sessionStorage.removeItem('nofa-request'); window.location.href='/booking/'; };
    const contact = $('bookingContact').content.firstElementChild.cloneNode(true);
    const conversation = new URL(contact.href);
    conversation.searchParams.set('text', 'مرحبًا، أود متابعة طلب الحجز رقم ' + session.id);
    contact.href = conversation.href;
    box.append(heading,ref,state,contact,refresh,start);

    check();
    box.scrollIntoView();
    return contact.href;
  }
  try {
    const previous = JSON.parse(sessionStorage.getItem('nofa-request') || 'null');
    if (previous?.id) showReceipt(previous);
  } catch {}
  sync();
}
