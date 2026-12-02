const $ = id => document.getElementById(id);
const labels = { review:'قيد المراجعة', approved: 'موافقة مبدئية', awaiting_payment:'بانتظار الدفع', confirmed:'تم تأكيد حجزك', rejected:'مرفوض' };
let requests = [];
let busy = false;
const message = text => $('adminMessage').textContent = text;

async function api(path, options = {}) {
  const response = await fetch(path, { ...options, headers: { 'Content-Type':'application/json', ...options.headers } });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'تعذر تنفيذ العملية.');
  return data;
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function render() {
  const filter = $('statusFilter').value;
  const visible = requests.filter(row => !filter || row.status === filter);
  const cards = visible.map(row => {
    const card = document.createElement('article');
    card.className = 'admin-request';
    card.append(element('h3', row.guest_name), element('p', labels[row.status], 'request-status'));
    const { payload, quote } = row;
    card.append(element('p', 'مرجع الطلب · ' + row.id));
    card.append(element('p', 'الجوال · ' + row.phone));
    card.append(element('p', 'استلام الطلب · ' + new Date(row.created_at.replace(' ','T')+'Z').toLocaleString('ar-SA')));
    if (quote.service) card.append(element('p', quote.service.name + ' · ' + payload.serviceDate + ' · الأشخاص ' + payload.servicePeople));
    if (quote.stay) card.append(element('p', quote.stay.unit.name_ar + ' · ' + payload.checkin + ' إلى ' + payload.checkout), element('p', 'الضيوف · ' + payload.adults + ' بالغ / ' + payload.kids + ' طفل'));
    if (quote.event) card.append(element('p', quote.event.activity.name + ' · ' + payload.activityDate + ' · ' + (payload.activityTime || 'الموعد يُراجع') + ' · المشاركون ' + payload.participants));
    if (quote.event?.extrasTotal) card.append(element('p', 'إطعام الزرافات · ' + quote.event.extras[0] + ' / إطعام الفيلة · ' + quote.event.extras[1]));
    card.append(element('p', quote.total === null ? 'الإجمالي عند الطلب' : 'الإجمالي التقديري · ' + quote.total.toLocaleString('ar-SA') + ' ر.س'));
    if (payload.email) card.append(element('p', 'البريد الإلكتروني · ' + payload.email));
    if (payload.carPlate) card.append(element('p', 'لوحة السيارة · ' + payload.carPlate));
    if (payload.notes) card.append(element('p','ملاحظات · ' + payload.notes));
    const controls = element('div','', 'admin-tools');
    const select = document.createElement('select');
    select.setAttribute('aria-label', 'حالة طلب ' + row.guest_name);
    Object.entries(labels).forEach(([key,label]) => select.add(new Option(label,key)));
    select.value = row.status;
    const save = element('button', 'حفظ الحالة', 'book-mini');
    save.onclick = async () => {
      save.disabled = true;
      try {
        await api('/api/admin/requests/'+row.id, {method:'PATCH',body:JSON.stringify({status:select.value,revision:row.revision})});
        message('تم تحديث الحالة. يمكن للعميل الاطلاع عليها من صفحة طلبه.');
        await refresh();
      } catch (error) { message(error.message); }
      finally { save.disabled = false; }
    };
    controls.append(select,save);
    card.append(controls);
    return card;
  });
  $('adminRequests').replaceChildren(...cards);
  if (!cards.length) $('adminRequests').append(element('p','لا توجد طلبات مطابقة.'));
}

async function refresh() {
  if (busy) return;
  busy = true;
  try { requests = (await api('/api/admin/requests')).requests; render(); }
  catch (error) { message(error.message); }
  finally { busy = false; }
}

$('statusFilter').onchange = render;
$('refreshRequests').onclick = refresh;
$('enablePush').onclick = async () => {
  try {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) throw new Error('أضف التطبيق إلى الشاشة الرئيسية وافتحه من الأيقونة لتفعيل الإشعارات.');
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') throw new Error('اسمح بالإشعارات من إعدادات التطبيق ثم أعد المحاولة.');
    const registration = await navigator.serviceWorker.register('/sw.js');
    await navigator.serviceWorker.ready;
    const { publicKey } = await api('/api/admin/config');
    const base = publicKey.replace(/-/g,'+').replace(/_/g,'/');
    const key = Uint8Array.from(atob(base+'='.repeat((4-base.length%4)%4)),c=>c.charCodeAt(0));
    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) subscription = await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
    await api('/api/admin/push',{method:'POST',body:JSON.stringify({endpoint:subscription.endpoint})});
    message('تم تفعيل الإشعارات لهذا الجهاز. اضغط اختبار الإشعارات للتحقق من وصولها.');
  } catch (error) { message(error.message); }
};
$('testPush').onclick = async () => {
  try {
    const registration = await navigator.serviceWorker.getRegistration();
    const sub = await registration?.pushManager.getSubscription();
    if (!sub) throw new Error('فعّل الإشعارات أولًا.');
    await api('/api/admin/push-test',{method:'POST',body:JSON.stringify({endpoint:sub.endpoint})});
    message('قَبِل مزود الإشعارات رسالة الاختبار. تحقق من إشعار الجوال.');
  } catch (error) { message(error.message); }
};
await refresh();
setInterval(() => { if (!document.hidden) refresh(); }, 30000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
