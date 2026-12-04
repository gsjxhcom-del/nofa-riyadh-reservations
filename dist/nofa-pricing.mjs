import { units } from './nofa-units.mjs';
import { services } from './nofa-services.mjs';

export const feedingRate = 50;
export const activities = [
  {
    id: 'wild', category: 'safari', name: 'سفاري الحياة البرية', weekday: 150, weekend: 165,
    first: '08:00', last: '14:00', closes: '16:30', arrivalMinutes: 30,
    description: 'جولة لمدة ساعتين بمركبة مكشوفة. تعرض نوفا أيضًا مركبات يونيموغ المزوّدة بأقفاص. تشمل الجولة المنشورة زيارة مركز الحيوانات الصغيرة لمشاهدة الطيور والقرود والزواحف، مع شاي وقهوة وماء قبل الانطلاق.',
    note: 'لجميع الأعمار. إطعام الزرافات وإطعام الفيلة إضافتان اختياريتان، بسعر 50 ر.س للشخص لكل تجربة.',
  },
  {
    id: 'private', category: 'safari', name: 'سفاري بمركبة خاصة', weekday: null, weekend: null,
    description: 'خيار مركبة خاصة لجولة الحياة البرية بحسب التوفر.',
    note: 'يُؤكَّد السعر ووقت الانطلاق ونوع المركبة عند الطلب.',
  },
  {
    id: 'horse', minAge: 7, category: 'safari', name: 'سفاري الخيل', weekday: 200, weekend: 250,
    first: '07:00', last: '16:00', closes: '17:00', arrivalMinutes: 30,
    description: 'جولة على ظهور الخيل العربية مع مرشدين عبر مسارات رملية وسهول مفتوحة، مع فرصة لمشاهدة الحياة البرية.',
    note: 'المشاركة من عمر 7 سنوات.',
  },
  {
    id: 'camel', minAge: 7, category: 'safari', name: 'سفاري الجمال', weekday: 200, weekend: 250,
    first: '07:00', last: '16:00', closes: '17:00', arrivalMinutes: 30,
    description: 'جولة على ظهور الجمال برفقة مرشدين عبر الكثبان والمسارات الصحراوية، مع فرصة لمشاهدة الغزلان والزرافات.',
    note: 'المشاركة من عمر 7 سنوات.',
  },
  {
    id: 'park', category: 'activities', name: 'منتزه نوفا للمغامرات', weekday: 200, weekend: 250,
    first: '08:00', last: '15:00', closes: '17:00', arrivalMinutes: 30,
    description: 'مسارات حبال وعقبات مرتفعة، ومساران للانزلاق الهوائي بطول 250 م، وجدار تسلق بارتفاع 16 م وتجربة سقوط حر من 13 م. تتضمن التجربة شايًا وقهوة وماء.',
    note: 'تُراجع شروط المشاركة بحسب اللعبة والموعد.',
  }
];

const day = 86400000;
const riyadhDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Riyadh', year: 'numeric', month: '2-digit', day: '2-digit'
});

export const todayInRiyadh = (now = new Date()) => riyadhDate.format(now);

function dateNumber(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
  const stamp = Date.parse(value);
  return Number.isFinite(stamp) && dateText(stamp) === value ? stamp : NaN;
}

const dateText = stamp => new Date(stamp).toISOString().slice(0, 10);
const isWeekend = stamp => [5, 6].includes(new Date(stamp).getUTCDay());
const isCount = (count, min, max) => Number.isInteger(count) && count >= min && count <= max;
const error = message => ({ error: message });

export function nextDate(value) {
  const stamp = dateNumber(value);
  return Number.isFinite(stamp) ? dateText(stamp + day) : '';
}

export function getQuote(request, today = todayInRiyadh()) {
  if (!request || typeof request !== 'object' || Array.isArray(request)) return error('تفاصيل الطلب غير صحيحة.');
  const { mode } = request;
  if (mode === 'service') {
    const service = services.find(item => item.id === request.service);
    const date = dateNumber(request.serviceDate);
    if (!service || !Number.isFinite(date) || request.serviceDate < today || !isCount(request.servicePeople, 1, 750)) return error('اختر الخدمة وتاريخًا من اليوم فصاعدًا وعدد الأشخاص من 1 إلى 750.');
    if (service.validThrough && service.validThrough < today) return error('انتهت صلاحية العرض. اختر عرضًا آخر.');
    let total = null;
    let hours = null;
    let freeGuests = null;
    if (service.priceUnit === 'per_person_hour') {
      hours = request.serviceHours ?? 1;
      if (!isCount(hours, 1, service.maxHours)) return error('اختر عدد ساعات الخدمة ضمن المدة المسموحة.');
      const time = request.serviceTime;
      if (time != null && time !== '') {
        const toMinutes = value => Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
        if (typeof time !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time) || time < service.first || toMinutes(time) + hours * 60 > toMinutes(service.closes)) return error('اختر موعدًا بين 15:00 و22:00 يسمح بمدة الحجز كاملة.');
      }
      total = service.price * request.servicePeople * hours;
    }
    if (service.freeAge === 5) {
      freeGuests = request.serviceFreeAge5 ?? 0;
      if (!isCount(freeGuests, 0, request.servicePeople)) return error('عدد الأطفال بعمر خمس سنوات لا يتجاوز عدد الأشخاص.');
      if (freeGuests === request.servicePeople) total = 0;
    }
    return { service, hours, freeGuests, total, knownTotal: total ?? 0, stay: null, event: null };
  }
  if (!['stay', 'activity', 'combined'].includes(mode)) return error('اختر نوع الطلب.');
  const todayStamp = dateNumber(today);
  let stay = null;
  let event = null;

  if (mode !== 'activity') {
    const unit = units.find(item => item.id === request.unit);
    const start = dateNumber(request.checkin);
    const end = dateNumber(request.checkout);
    if (!unit || !Number.isFinite(start) || !Number.isFinite(end)) return error('اختر الوحدة وتواريخ الوصول والمغادرة.');
    const nights = (end - start) / day;
    if (start < todayStamp || nights < 1 || nights > 30) return error('اختر تواريخ من اليوم فصاعدًا وإقامة من ليلة إلى 30 ليلة.');
    if (!isCount(request.adults, 1, unit.max_guests) || !isCount(request.kids, 0, unit.max_guests - request.adults)) {
      return error('الحد الأقصى لعدد الضيوف في هذه الوحدة هو ' + unit.max_guests + '.');
    }
    const weekendNights = Array.from({ length: nights }, (_, i) => start + i * day).filter(isWeekend).length;
    const weekdayNights = nights - weekendNights;
    const { weekday, weekend } = unit.pricing;
    const total = (weekdayNights && weekday === null) || (weekendNights && weekend === null) ? null : (weekday ?? 0) * weekdayNights + (weekend ?? 0) * weekendNights;
    stay = { unit, start, end, total, nights, weekdayNights, weekendNights };
  }

  if (mode !== 'stay') {
    const activity = activities.find(item => item.id === request.activity);
    const date = dateNumber(request.activityDate);
    if (!activity || !Number.isFinite(date) || date < todayStamp) return error('اختر فعالية وتاريخًا من اليوم فصاعدًا.');
    if (stay && (date < stay.start || date > stay.end)) return error('اختر تاريخ فعالية بين الوصول والمغادرة.');
    const cap = stay ? request.adults + request.kids : 50;
    if (!isCount(request.participants, 1, cap)) return error('عدد المشاركين يجب أن يكون بين 1 و' + cap + '.');
    if (activity.minAge && request.ageConfirmed !== true) return error('أكّد أن جميع المشاركين بعمر ' + activity.minAge + ' سنوات فأكثر.');
    const time = request.activityTime;
    if (time != null && time !== '' && (typeof time !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time) || (activity.first && (time < activity.first || time > activity.last)))) {
      return error('اختر وقتًا ضمن ساعات انطلاق الفعالية.');
    }
    const extras = activity.id === 'wild' ? [request.giraffe, request.elephant] : [0, 0];
    if (extras.some(count => !isCount(count, 0, request.participants))) return error('عدد المشاركين في الإضافة يجب ألا يتجاوز عدد المشاركين في الجولة.');
    const rate = isWeekend(date) ? activity.weekend : activity.weekday;
    const extrasTotal = (extras[0] + extras[1]) * feedingRate;
    const total = rate === null ? null : rate * request.participants + extrasTotal;
    event = { activity, rate, total, extrasTotal, extras };
  }

  const knownTotal = (stay?.total ?? 0) + (event?.total ?? 0);
  return { stay, event, knownTotal, total: stay?.total === null || event?.total === null ? null : knownTotal };
}
