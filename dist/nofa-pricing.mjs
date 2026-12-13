import { units } from './nofa-units.mjs';
import { services } from './nofa-services.mjs';

export const feedingRate = 50;
export const activities = [
  {
    id: 'wild', category: 'safari', name: 'سفاري العربة المكشوفة', weekday: 150, weekend: 165,
    first: '08:00', last: '14:00', closes: '16:30', arrivalMinutes: 30,
    description: 'جولة لمدة 45 دقيقة بمركبة مكشوفة، تشمل زيارة مركز الحيوانات الصغيرة وضيافة ترحيبية من الماء والشاي والقهوة.',
    note: 'لجميع الأعمار؛ مجانًا للأطفال دون سنتين. إطعام الزرافات والفيلة إضافتان مع العربة المكشوفة، 50 ر.س للشخص لكل تجربة.',
  },
  {
    id: 'private', category: 'safari', name: 'سفاري بمركبة خاصة', weekday: null, weekend: null,
    description: 'خيار مركبة خاصة لجولة الحياة البرية بحسب التوفر.',
    note: 'يُؤكَّد السعر ووقت الانطلاق ونوع المركبة عند الطلب.',
  },
  {
    id: 'horse', category: 'safari', name: 'سفاري الخيل', weekday: 200, weekend: 250,
    first: '07:00', last: '16:00', closes: '17:00', arrivalMinutes: 30,
    description: 'جولة على ظهور الخيل العربية مع مرشدين عبر مسارات رملية وسهول مفتوحة، مع فرصة لمشاهدة الحياة البرية.',
    note: 'العمر 15 سنة فأكثر، الوزن حتى 100 كجم، المدة ساعة واحدة، بحد أقصى 10 أشخاص للرحلة.',
  },
  {
    id: 'camel', category: 'safari', name: 'سفاري الجمال', weekday: 200, weekend: 250,
    first: '07:00', last: '16:00', closes: '17:00', arrivalMinutes: 30,
    description: 'جولة على ظهور الجمال برفقة مرشدين عبر الكثبان والمسارات الصحراوية، مع فرصة لمشاهدة الغزلان والزرافات.',
    note: 'جولة تقليدية ضمن مجموعات صغيرة.',
  },
  {
    id: 'park', category: 'activities', name: 'منتزه نوفا للمغامرات', weekday: 200, weekend: 250,
    first: '08:00', last: '15:00', closes: '17:00', arrivalMinutes: 30,
    description: 'مسارات حبال وعقبات مرتفعة، ومساران للانزلاق الهوائي بطول 250 م، وجدار تسلق بارتفاع 16 م وتجربة سقوط حر من 13 م. تتضمن التجربة شايًا وقهوة وماء.',
    note: 'المدة ساعتان (انزلاق بالحبل وتسلق)، العمر 7 سنوات فأكثر، الوزن حتى 100 كجم.',
  }
];

export const departures = {
  wild: [['08:00','09:00','13:00','14:00'],['08:00','09:00','10:00','11:00','12:00','13:00','14:00']],
  horse: [['07:00','08:30','10:00','14:30','16:00'],['07:00','08:30','10:00','11:30','13:00','14:30','16:00']],
  camel: [['07:00','08:30','10:00','14:30','16:00'],['07:00','08:30','10:00','11:30','13:00','14:30','16:00']],
  park: [['08:00','09:00','10:00','13:00','14:00','15:00'],['08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00']]
};
export const servicePriceText = (id, en=false) => {
  if(id==='day-pass') return en?'500–580 SAR/person · 500 SAR resort credit':'500–580 ر.س للشخص · رصيد 500 ر.س داخل المنتجع';
  if(id==='sports-14') return en?'Sun–Thu 150 SAR · Fri 350 SAR · Sat & holidays 300 SAR':'الأحد–الخميس 150 ر.س · الجمعة 350 ر.س · السبت والعطلات 300 ر.س';
  if(['sports-12','sports-13','sports-15','activities-19','activities-20','game-room','pedal-boats'].includes(id)) return en?'Day Pass credit or internal rate':'من رصيد الدخول اليومي أو التسعيرة الداخلية';
  if(id==='tea-room') return en?'Individual menu or group quote':'حسب قائمة الأفراد أو عرض المجموعة';
  return '';
};
export function getDepartures(id,date) {
  const stamp=dateNumber(date);
  return Number.isFinite(stamp)?(departures[id]?.[isWeekend(stamp)?1:0]??[]):[];
}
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
  const { mode } = request;
  if (mode === 'service') {
    const service = services.find(item => item.id === request.service);
    const date = dateNumber(request.serviceDate);
    if (!service || !Number.isFinite(date) || request.serviceDate < today || !isCount(request.servicePeople, 1, 750)) return error('اختر الخدمة وتاريخًا من اليوم فصاعدًا وعدد الأشخاص من 1 إلى 750.');
    const rateText = servicePriceText(service.id);
    const range = service.id==='day-pass' ? [500*request.servicePeople,580*request.servicePeople] : null;
    // Golf holiday classification and charging unit are not specified by the source; display published rates without inventing a total.
    return { service, rateText, range, total: null, knownTotal: 0, stay: null, event: null };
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
    const total = weekday === null || weekend === null ? null : weekday * weekdayNights + weekend * weekendNights;
    stay = { unit, start, end, total, nights, weekdayNights, weekendNights };
  }

  if (mode !== 'stay') {
    const activity = activities.find(item => item.id === request.activity);
    const date = dateNumber(request.activityDate);
    if (!activity || !Number.isFinite(date) || date < todayStamp) return error('اختر فعالية وتاريخًا من اليوم فصاعدًا.');
    if (stay && (date < stay.start || date > stay.end)) return error('اختر تاريخ فعالية بين الوصول والمغادرة.');
    const cap = Math.min(stay ? request.adults + request.kids : 50, activity.id==='horse' ? 10 : 50);
    if (!isCount(request.participants, 1, cap)) return error('عدد المشاركين يجب أن يكون بين 1 و' + cap + '.');
    const time = request.activityTime;
    if (time && (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time) || (activity.first && !getDepartures(activity.id,request.activityDate).includes(time)))) {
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
