const STORE='80d56c3a-7e08-4fbf-8df6-69150a3b1c05';
const HOME='./?store='+STORE;
const uuid=id=>typeof id==='string'&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id);
const ids=v=>Array.isArray(v)?[...new Set(v.filter(uuid))]:[];
function mergeBadge(current,event){
 const known=new Set(ids(current.known)),unread=new Set(ids(current.unread)),pending=new Set(ids(current.pending));
 if(event.type==='sync'){
  const nextKnown=new Set(ids(event.known)),nextUnread=new Set(ids(event.unread).filter(id=>nextKnown.has(id)));
  for(const id of pending)if(!nextKnown.has(id))nextUnread.add(id);
  return {known:[...nextKnown],unread:[...nextUnread],pending:[...pending].filter(id=>!nextKnown.has(id))};
 }
 if(event.type==='push'&&uuid(event.id)&&!known.has(event.id)){pending.add(event.id);unread.add(event.id)}
 return {known:[...known],unread:[...unread],pending:[...pending]};
}
function openBadgeDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open('andrea-studio-badge-v1',1);req.onupgradeneeded=()=>req.result.createObjectStore('state');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
async function persistBadge(event){
 const db=await openBadgeDB();
 try{return await new Promise((resolve,reject)=>{const tx=db.transaction('state','readwrite'),store=tx.objectStore('state'),get=store.get(STORE);let count=0;get.onsuccess=()=>{const next=mergeBadge(get.result||{},event);count=next.unread.length;store.put(next,STORE)};tx.oncomplete=()=>resolve(count);tx.onabort=tx.onerror=()=>reject(tx.error)})}finally{db.close()}
}
let badgeQueue=Promise.resolve();
function updateBadge(event){
 const work=badgeQueue.catch(()=>{}).then(async()=>{const n=await persistBadge(event);if(n&&typeof navigator.setAppBadge==='function')await navigator.setAppBadge(n);else if(!n&&typeof navigator.clearAppBadge==='function')await navigator.clearAppBadge()});
 badgeQueue=work.catch(()=>{});return work;
}
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('message',event=>{
 const d=event.data;
 if(d?.type!=='andrea-badge-sync'||!event.source?.url?.startsWith(self.registration.scope)||!Array.isArray(d.known)||!Array.isArray(d.unread))return;
 event.waitUntil(updateBadge({type:'sync',known:d.known,unread:d.unread}).catch(()=>{}));
});
self.addEventListener('push',event=>{
 let data={};try{data=event.data?.json()||{}}catch{}
 if(data.kind==='senu-news'&&/^\d{4}-\d{2}-\d{2}$/.test(data.date||'')){event.waitUntil(self.registration.showNotification('Senu · Informe inmobiliario',{body:'Tu resumen del mercado de hoy está disponible.',tag:'senu-news-'+data.date,data:{url:HOME+'&senu=news'}}));return}
 const show=self.registration.showNotification('Andrea Studio',{body:'Tienes una nueva solicitud.',...(uuid(data.inquiryId)?{tag:'andrea-'+data.inquiryId}:{}),data:{url:HOME}});
 const badge=uuid(data.inquiryId)?updateBadge({type:'push',id:data.inquiryId}).catch(()=>{}):Promise.resolve();
 event.waitUntil(Promise.all([show,badge]));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();const path=event.notification.data?.url===HOME+'&senu=news'?HOME+'&senu=news':HOME;event.waitUntil(clients.openWindow(new URL(path,self.registration.scope).href));
});