'use strict';
// Generic, no private content in a push payload. Open the authenticated inbox to see messages.
self.addEventListener('push',event=>{event.waitUntil(self.registration.showNotification('HANPORT',{body:'Check your Korea life updates. · 한국 생활 알림을 확인하세요.',icon:'/assets/hanport.svg',tag:'hanport-life-alert',data:{href:'/today?hp=alerts'}}))});
self.addEventListener('notificationclick',event=>{event.notification.close();event.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(w=>{const existing=w.find(x=>new URL(x.url).origin===self.location.origin);if(existing)return existing.navigate('/today?hp=alerts').then(c=>c?.focus());return clients.openWindow('/today?hp=alerts')}))});
