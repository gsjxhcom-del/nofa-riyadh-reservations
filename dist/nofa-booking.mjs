import { bookingLink, enquiryReference, enquiryText } from './nofa-whatsapp.mjs';
import { services, servicePrice, quoteServices } from './nofa-services.mjs';
import { units } from './nofa-units.mjs';
import { activities, getQuote, nextDate, todayInRiyadh } from './nofa-pricing.mjs';
import { $, money, readCart, writeCart, addSelection, bookingPath } from './nofa-shared.mjs';

export function initBooking() {
  const en = document.documentElement.lang === 'en';
  const tr = (ar, english) => en ? english : ar;
  const unitNames = ['Bungalow with private pool','Luxury one-bedroom villa','Royal two-bedroom villa','Terrace villa','Collection two-bedroom villa','Family two-bedroom villa','Family three-bedroom villa'];
  const activityNames = {wild:'Wildlife safari',private:'Private vehicle safari',horse:'Horse safari',camel:'Camel safari',park:'Adventure park'};
  const serviceNames = ['Amani treatments','Moroccan hammam','Jacuzzi and steam room','Hair and nail salon','Fitness','Ladies outdoor pool','Business meetings','Conferences','Private dining','Weddings','Bridal and honeymoon','Padel','Kayaking','Golf','Mini golf','Billiards and table tennis','Tennis and volleyball','Cycling and running','Cinema','Bowling','Indoor adventure playground','Kids club','Family holiday package','Aquarabia package','Six Flags package','Group horse safari'];
  const unitName = u => en ? unitNames[u.id-1] : u.name_ar;
  const activityName = a => en ? activityNames[a.id] : a.name;
  const serviceName = s => en ? (s.id==='sports-volleyball'?'Volleyball':s.id==='sports-17'?'Tennis':serviceNames[services.indexOf(s)] || s.name) : s.name;

  const form = $('bookForm');
  const modes = $('mode');
  const unitSel = $('unitSel');
  const activitySel = $('activitySel');
  const checkin = $('checkin');
  const checkout = $('checkout');
  const activityDate = $('activityDate');
  const activityTime = $('activityTime');
  const participants = $('participants');

  const rateLabel = (weekday, weekend, suffix) => {
    const fmt = n => n == null ? tr('عند الطلب','On request') : money(n);
    return tr('الأحد–الخميس: ','Sun–Thu: ') + fmt(weekday) + ' | ' + tr('الجمعة والسبت: ','Fri–Sat: ') + fmt(weekend) + suffix;
  };
  const unitRate = u => rateLabel(u.pricing.weekday, u.pricing.weekend, tr(' / ليلة',' / night'));
  const activityRate = a => a.id==='private' ? money(950)+tr(' / مركبة حتى 6 أشخاص',' / vehicle up to 6') : rateLabel(a.weekday, a.weekend, tr(' / شخص',' / person'));
  const serviceRate = s => servicePrice(s,en);
  const selectedItems = new Map();
  const box = document.createElement('fieldset');
  const legend = document.createElement('legend');
  legend.textContent = tr('الخدمات الإضافية (اختيار متعدد)','Additional services (multiple selection)');
  box.append(legend);
  const hint = document.createElement('p');
  hint.textContent = tr('اختر الخدمات والعدد والكمية حسب وحدة التسعير. الخدمات المجانية للنزلاء تخضع لتأكيد الإقامة.','Choose services, participants and quantity. Guest-only benefits require confirmed accommodation.');
  box.append(hint);
  const picker = document.createElement('select');
  picker.setAttribute('aria-label',tr('اختر خدمة','Choose service'));
  picker.add(new Option(tr('اختر خدمة إضافية','Choose additional service'),''));
  services.forEach(s=>picker.add(new Option(serviceName(s)+' — '+serviceRate(s),s.id)));
  box.append(picker);
  const add = document.createElement('button');add.type='button';add.className='outline';add.textContent=tr('إضافة الخدمة','Add service');box.append(add);
  const date = document.createElement('input');date.type='date';date.setAttribute('aria-label',tr('تاريخ الخدمات','Service date'));
  const dateLabel=document.createElement('label');dateLabel.textContent=tr('تاريخ الخدمات','Service date');dateLabel.append(date);box.append(dateLabel);
  const itemsBox=document.createElement('div');box.append(itemsBox);
  $('serviceFields').after(box);
  function addItem(id, initial={people:1,qty:1}){
    if(!id||selectedItems.has(id))return;
    const service=services.find(s=>s.id===id);if(!service)return;
    const row=document.createElement('div');row.className='f-group';
    const title=document.createElement('p');title.textContent=serviceName(service)+' — '+serviceRate(service);row.append(title);
    const input=(label,max)=>{const l=document.createElement('label');l.textContent=label;const x=document.createElement('input');x.type='number';x.min='1';x.max=String(max);x.value='1';x.required=true;l.append(x);row.append(l);return x;};
    const people=input(tr('عدد المستفيدين','Participants'),service.max||750);
    const qty=input(tr('الكمية (جلسات / ساعات / ليالٍ / باقات حسب الخدمة)','Quantity (sessions / hours / nights / packages)'),30);
    if(service.basis==='guest'||service.waive){qty.parentElement.hidden=true;qty.disabled=true;}
    const remove=document.createElement('button');remove.type='button';remove.className='outline';remove.textContent=tr('إزالة','Remove');
    remove.addEventListener('click',()=>{selectedItems.delete(id);row.remove();sync();});
    people.value=String(initial.people);qty.value=String(initial.qty);row.append(remove);itemsBox.append(row);selectedItems.set(id,{people,qty});
  }
  add.addEventListener('click',()=>{addItem(picker.value);picker.value='';sync();});
  unitSel.add(new Option(tr('اختر الوحدة','Select accommodation'), ''));
  units.forEach(unit => unitSel.add(new Option(unitName(unit) + ' — ' + unitRate(unit), unit.id)));
  activitySel.add(new Option(tr('اختر الفعالية','Select activity'), ''));
  activities.forEach(activity => activitySel.add(new Option(activityName(activity) + ' — ' + activityRate(activity), activity.id)));

  const serviceSel = $('serviceSel');
  serviceSel.add(new Option(tr('اختر الخدمة أو العرض','Select service'), ''));
  services.forEach(service => serviceSel.add(new Option(serviceName(service) + ' — ' + serviceRate(service), service.id)));
  const selection = new URLSearchParams(window.location.search);
  let cart=readCart();
  for(const kind of ['unit','activity','service'])if(selection.get(kind))cart=addSelection(cart,kind,selection.get(kind));
  if(cart.unit)unitSel.value=String(cart.unit);
  cart.services.forEach(x=>addItem(x.id,x));
  const pickedActivities=cart.activities.filter(id=>activities.some(a=>a.id===id));
  if(pickedActivities.length)activitySel.value=pickedActivities[0];
  modes.value=cart.unit?(pickedActivities.length?'combined':'stay'):(pickedActivities.length?'activity':cart.services.length?'service':'stay');
  const extraBox=document.createElement('fieldset');
  const extraLegend=document.createElement('legend');extraLegend.textContent=tr('فعاليات إضافية','Additional activities');extraBox.append(extraLegend);
  const extraPicker=document.createElement('select');extraPicker.setAttribute('aria-label',tr('اختر فعالية إضافية','Choose additional activity'));
  extraPicker.add(new Option(tr('اختر فعالية','Choose activity'),''));
  activities.forEach(a=>extraPicker.add(new Option(activityName(a)+' — '+activityRate(a),a.id)));extraBox.append(extraPicker);
  const extraAdd=document.createElement('button');extraAdd.type='button';extraAdd.className='outline';extraAdd.textContent=tr('أضف فعالية','Add activity');extraBox.append(extraAdd);
  const extraRows=document.createElement('div');extraBox.append(extraRows);$('activityFields').after(extraBox);
  const extraActivities=new Map();
  function addExtra(id){
    const a=activities.find(x=>x.id===id);if(!a||id===activitySel.value||extraActivities.has(id))return;
    const row=document.createElement('div');row.className='f-group';const title=document.createElement('p');title.textContent=activityName(a)+' — '+activityRate(a);row.append(title);
    const label=document.createElement('label');label.textContent=tr('عدد المشاركين','Participants');
    const count=document.createElement('input');count.type='number';count.min='1';count.max=String(id==='private'?6:50);count.value='1';count.required=true;label.append(count);row.append(label);
    const remove=document.createElement('button');remove.type='button';remove.className='outline';remove.textContent=tr('إزالة','Remove');remove.onclick=()=>{extraActivities.delete(id);row.remove();sync();};row.append(remove);extraRows.append(row);extraActivities.set(id,{count,row});
  }
  pickedActivities.slice(1).forEach(addExtra);
  extraAdd.onclick=()=>{addExtra(extraPicker.value);extraPicker.value='';sync();};
  const mobileSummary=document.createElement('div');mobileSummary.className='nofa-mobile-total';mobileSummary.setAttribute('aria-live','polite');
  const mobileText=document.createElement('strong');const mobileReview=document.createElement('button');mobileReview.type='button';mobileReview.className='outline';mobileReview.textContent=tr('مراجعة التكلفة','Review total');mobileReview.onclick=()=>$('quoteBody').scrollIntoView({block:'center',behavior:'smooth'});mobileSummary.append(mobileText,mobileReview);document.body.append(mobileSummary);

  const selectedService = services.find(service => service.id === selection.get('service'));
  if (selectedService) {
    if(!cart.unit&&!pickedActivities.length)modes.value = 'service';
    serviceSel.value = selectedService.id;
    addItem(selectedService.id);
  }
  const selectedUnit = units.find(unit => String(unit.id) === selection.get('unit'));
  const selectedActivity = activities.find(activity => activity.id === selection.get('activity'));
  if (selectedUnit) unitSel.value = selectedUnit.id;
  if (selectedActivity) {
    if(!pickedActivities.length)activitySel.value = selectedActivity.id;
    modes.value = unitSel.value ? 'combined' : 'activity';
  }

  function fieldset(id, enabled) {
    $(id).hidden = !enabled;
    $(id).disabled = !enabled;
  }

  function requestValues() {
    return {
      service: serviceSel.value, serviceDate: date.value, servicePeople: $('servicePeople').valueAsNumber,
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
    extraBox.hidden=!(request.mode==='activity'||combined);extraBox.disabled=extraBox.hidden;
    if(extraActivities.has(request.activity)){extraActivities.get(request.activity).row.remove();extraActivities.delete(request.activity);}
    fieldset('serviceFields', false);
    date.required=selectedItems.size>0;date.disabled=!selectedItems.size;date.min=today;date.max=combined||request.mode==='stay'?checkout.value:'';
    $('serviceDate').min = today;
    checkin.min = today;
    checkout.min = nextDate(checkin.value || today);
    activityDate.min = combined && checkin.value > today ? checkin.value : today;
    activityDate.max = combined && checkout.value >= activityDate.min ? checkout.value : '';
    const activity = activities.find(item => item.id === request.activity);
    activityTime.min = activity?.first ?? '';
    activityTime.max = activity?.last ?? '';
    $('timeHint').textContent = activity?.first ? tr('أول انطلاق ','First departure ') + activity.first + tr(' · آخر انطلاق ',' · Last departure ') + activity.last : '';
    const feeding = (combined || request.mode === 'activity') && request.activity === 'wild';
    $('safariExtras').hidden = !feeding;
    for (const input of [$('giraffe'), $('elephant')]) {
      input.disabled = !feeding;
      input.max = participants.valueAsNumber || 50;
    }
    const items=Array.from(selectedItems,([id,x])=>({id,people:x.people.valueAsNumber,qty:x.qty.valueAsNumber}));
    let quote=request.mode==='service'?{stay:null,event:null,total:0,knownTotal:0}:getQuote(request,today);
    if(!quote.error&&request.mode==='service'&&!items.length)quote={error:tr('اختر خدمة واحدة على الأقل','Select at least one service')};
    if(!quote.error&&items.length){
      if(!request.serviceDate||request.serviceDate<today||(quote.stay&&(request.serviceDate<request.checkin||request.serviceDate>request.checkout)))quote={error:tr('اختر تاريخ الخدمات ضمن الفترة المناسبة','Choose a valid service date')};
      else {const sq=quoteServices(items,Boolean(quote.stay),request.adults+request.kids);if(sq.error)quote=sq;else quote={...quote,serviceLines:sq.lines,knownTotal:quote.knownTotal+sq.knownTotal,total:quote.total===null||sq.total===null?null:quote.total+sq.total};}
    }
    if(!quote.error&&(request.mode==='activity'||combined)){
      const additional=[];
      for(const [id,x] of extraActivities){
        const n=x.count.valueAsNumber;
        if(combined&&n>request.adults+request.kids){quote={error:tr('عدد المشاركين يتجاوز عدد النزلاء','Participants exceed staying guests')};break;}
        const q=getQuote({...request,mode:'activity',activity:id,participants:n,activityTime:'',giraffe:0,elephant:0},today);
        if(q.error){quote=q;break;}
        additional.push({...q.event,participants:n,date:request.activityDate});
      }
      if(!quote.error){const extraTotal=additional.reduce((sum,e)=>sum+(e.total??0),0);quote={...quote,extraEvents:additional,knownTotal:quote.knownTotal+extraTotal,total:quote.total===null||additional.some(e=>e.total===null)?null:quote.total+extraTotal};}
    }
    writeCart({unit:(request.mode==='stay'||combined)?request.unit:null,activities:(request.mode==='activity'||combined)?[request.activity,...extraActivities.keys()].filter(Boolean):[],services:items});
    mobileText.textContent=quote.error?tr('أكمل تفاصيل الحجز','Complete booking details'):quote.total===null?tr('المبلغ المعروف: ','Known subtotal: ')+money(quote.knownTotal):tr('الإجمالي: ','Total: ')+money(quote.total);
    renderQuote(quote, request);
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

  function renderQuote(quote, request) {
    const { stay, event } = quote;
    const summary = $('quoteBody');
    const rows = [];
    const showStay = request.mode === 'stay' || request.mode === 'combined';
    const showEvent = request.mode === 'activity' || request.mode === 'combined';
    const selectedStay = units.find(u => u.id === request.unit);
    const selectedEvent = activities.find(a => a.id === request.activity);
    const selectedService = services.find(s => s.id === request.service);
    if (showStay && selectedStay) rows.push(line(unitName(selectedStay), unitRate(selectedStay)));
    if (showEvent && selectedEvent) rows.push(line(activityName(selectedEvent), activityRate(selectedEvent)));
    if (showEvent && selectedEvent?.id === 'wild') rows.push(line(tr('إطعام الزرافات أو الفيلة','Giraffe or elephant feeding'), money(50) + tr(' / شخص لكل تجربة',' / person per experience')));
    for(const [id] of selectedItems){const service=services.find(s=>s.id===id);rows.push(line(serviceName(service),serviceRate(service)));}
    if (quote.error) {
      rows.push(line(tr('أكمل تفاصيل الطلب','Complete request details'), en ? 'Check dates, capacity and required fields.' : quote.error));
      summary.replaceChildren(...rows);
      return;
    }
    for(const item of quote.serviceLines||[])rows.push(line(serviceName(services.find(s=>s.id===item.id)),item.total===null?tr('سعر الزائر عند الطلب','Visitor price on request'):money(item.total)));
    if (quote.service) rows.push(line(serviceName(quote.service), tr('السعر والتوفر عند المراجعة','Price and availability on request')));
    if (stay) {
      rows.push(line(tr('تكلفة الإقامة','Stay subtotal'), stay.total === null ? tr('السعر عند الطلب','Price on request') : money(stay.total)));
      rows.push(line(tr('الليالي','Nights'), stay.weekdayNights + tr(' وسط الأسبوع · ',' weekday · ') + stay.weekendNights + tr(' نهاية الأسبوع',' weekend')));
    }
    if (event) {
      rows.push(line(tr('تكلفة الفعالية','Activity subtotal'), event.total === null ? tr('السعر عند الطلب','Price on request') : money(event.total - event.extrasTotal)));
      if (event.extrasTotal) rows.push(line(tr('إطعام الحيوانات','Animal feeding'), money(event.extrasTotal)));
    }
    for(const e of quote.extraEvents||[])rows.push(line(activityName(e.activity)+' × '+e.participants,e.total===null?tr('السعر عند الطلب','On request'):money(e.total)));
    if (quote.total !== null) rows.push(line(tr('الإجمالي التقديري','Estimated total'), money(quote.total), 'quote-total'));
    else if (quote.knownTotal) rows.push(line(tr('المبلغ المحسوب · إجمالي الطلب يُؤكَّد لاحقًا','Known subtotal; final total pending'), money(quote.knownTotal), 'quote-total'));
    summary.replaceChildren(...rows);
  }

  // Review card is a local enquiry, never a confirmed reservation or payment receipt.
  let reference=enquiryReference();
  const actions=document.createElement('div');actions.className='nofa-final-actions';
  const clear=document.createElement('button');clear.type='button';clear.className='outline';clear.textContent=tr('مسح السلة وبدء طلب جديد','Clear basket and start again');
  clear.onclick=()=>{if(window.confirm(tr('مسح الاختيارات والبيانات من هذا الطلب؟','Clear selections and form details?'))){form.reset();writeCart({});window.location.replace(bookingPath());}};
  actions.append(clear);form.prepend(actions);
  const reviewDialog=document.createElement('dialog');reviewDialog.className='nofa-enquiry-dialog';reviewDialog.setAttribute('aria-labelledby','nofa-review-title');
  const heading=document.createElement('h2');heading.id='nofa-review-title';heading.textContent=tr('بطاقة طلب الحجز','Booking enquiry card');
  const status=document.createElement('p');status.className='nofa-enquiry-status';status.textContent=tr('طلب غير مؤكد — ليس إيصال دفع','Unconfirmed enquiry — not a payment receipt');
  const preview=document.createElement('pre');preview.dir='auto';preview.className='nofa-enquiry-preview';
  const notice=document.createElement('p');notice.setAttribute('role','status');notice.className='form-note';
  const reviewActions=document.createElement('div');reviewActions.className='nofa-final-actions';
  function action(label,handler,primary=false){const b=document.createElement('button');b.type='button';b.className=primary?'submit-btn':'outline';b.textContent=label;b.onclick=handler;reviewActions.append(b);return b;}
  let snapshot=null;
  action(tr('تعديل الطلب','Edit enquiry'),()=>reviewDialog.close());
  action(tr('تنزيل البطاقة HTML','Download card HTML'),()=>{
    if(!snapshot)return;
    const escape=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const html='<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+escape(reference)+'</title><style>body{margin:2rem auto;padding:1rem;max-width:720px;font-family:system-ui,sans-serif;background:#f6f3eb;color:#23362b}article{background:white;border:1px solid #c6b78d;border-radius:12px;padding:1.5rem}pre{font:inherit;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.8}h1{font-size:1.4rem}small{color:#6d5431}</style><article><h1>بطاقة طلب — نوفا الرياض</h1><small>منصة مستقلة · طلب غير مؤكد</small><pre>'+escape(snapshot.text)+'</pre></article></html>';
    const url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=reference+'.html';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
    notice.textContent=tr('تم تجهيز البطاقة للتنزيل. تحتوي على بياناتك؛ شاركها فقط مع الجهة المقصودة.','Card prepared for download. Share its personal details only with intended recipients.');
  });
  action(tr('مشاركة البطاقة','Share card'),async()=>{
    if(!snapshot)return;
    const text=snapshot.text;
    try{if(navigator.share){await navigator.share({title:reference,text});}else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(text);notice.textContent=tr('تم نسخ تفاصيل الطلب.','Enquiry details copied.');}else{notice.textContent=tr('استخدم تنزيل البطاقة أو انسخ النص يدويًا.','Download the card or copy the text manually.');}}
    catch(e){if(e.name!=='AbortError')notice.textContent=tr('تعذرت المشاركة؛ استخدم تنزيل البطاقة.','Sharing unavailable; download the card instead.');}
  });
  action(tr('إرسال الطلب عبر واتساب','Continue to WhatsApp'),()=>{if(snapshot)window.location.assign(snapshot.link);},true);
  reviewDialog.append(heading,status,preview,notice,reviewActions);document.body.append(reviewDialog);
  reviewDialog.addEventListener('close',()=>{snapshot=null;preview.textContent='';notice.textContent='';});
  form.addEventListener('input', sync);
  form.addEventListener('change', sync);
  form.addEventListener('submit', event => {
    event.preventDefault();
    const {request, quote} = sync();
    if (quote.error || !form.reportValidity()) return;
    try {
      const guest={name:$('gname').value.trim(),phone:$('guestPhone').value.trim(),email:$('guestEmail').value.trim(),notes:$('notes').value.trim()};
      const text=enquiryText(request,quote,guest,reference);
      snapshot={text,link:bookingLink(request,quote,guest,reference)};
      preview.textContent=text;
      reviewDialog.showModal();
    } catch (error) { $('quoteBody').textContent = error.message; }
  });
  sync();
}
