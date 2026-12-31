self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('push',event=>{
 let data={};try{data=event.data?.json()||{}}catch{}
 event.waitUntil(self.registration.showNotification('Andrea Studio',{body:typeof data.body==='string'?data.body:'Tienes una nueva solicitud.',data:{url:'./?store=80d56c3a-7e08-4fbf-8df6-69150a3b1c05'}}));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 event.waitUntil(clients.openWindow(new URL('./?store=80d56c3a-7e08-4fbf-8df6-69150a3b1c05',self.registration.scope).href));
});