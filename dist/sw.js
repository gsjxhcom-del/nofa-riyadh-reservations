self.addEventListener('push', event => {
  event.waitUntil(self.registration.showNotification('منصة نوفا للحجوزات', {
    body:'يوجد تحديث في طلبات الحجز. افتح لوحة التحكم للمراجعة.',
    icon:'/app-icon-192.png',badge:'/app-icon-192.png',tag:'nofa-booking',renotify:true,data:{url:'/admin/'}
  }));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async () => {
    const tabs=await clients.matchAll({type:'window',includeUncontrolled:true});
    const tab=tabs.find(item=>new URL(item.url).pathname.startsWith('/admin'));
    if (tab) return tab.focus();
    return clients.openWindow('/admin/');
  })());
});
