export function cinematicIntro({id,video,poster='',brand='',tagline='',subtitle='',accent='#d9bd85',onFinish=()=>{},once=true}){
const key='cinematic-intro:'+id;
try{if(once&&sessionStorage.getItem(key)){onFinish();return;}}catch{}
if(matchMedia('(prefers-reduced-motion: reduce)').matches){onFinish();return;}
const root=document.createElement('div');root.style.cssText='position:fixed;inset:0;z-index:99999;background:#101419;color:white;display:grid;place-items:center;overflow:hidden;font-family:Georgia,serif';
const v=document.createElement('video');v.src=video;v.poster=poster;v.muted=true;v.playsInline=true;v.preload='auto';v.style.cssText='position:absolute;width:100%;height:100%;object-fit:cover';root.append(v);
const overlay=document.createElement('div');overlay.style.cssText='position:relative;text-align:center;padding:24px;opacity:0;transition:opacity 1s;color:'+accent+';text-shadow:0 2px 20px black';
for(const [str,size] of [[brand,'clamp(48px,10vw,110px)'],[subtitle,'18px'],[tagline,'22px']]){const el=document.createElement('div');el.textContent=str;el.style.fontSize=size;overlay.append(el)}root.append(overlay);
let finished=false,timer;function finish(){if(finished)return;finished=true;clearTimeout(timer);v.pause();root.remove();try{sessionStorage.setItem(key,'1')}catch{}onFinish()}
function button(label,right,fn){const b=document.createElement('button');b.textContent=label;b.style.cssText='position:absolute;top:24px;'+(right?'right':'left')+':20px;padding:12px;background:#0009;color:white;border:1px solid #fff5;border-radius:20px;cursor:pointer';b.onclick=fn;root.append(b);return b}
button('Saltar',true,finish);const sound=button('Activar sonido',false,()=>{v.muted=!v.muted;sound.textContent=v.muted?'Activar sonido':'Silenciar';v.play().catch(()=>{})});
v.addEventListener('timeupdate',()=>{if(v.duration-v.currentTime<=2)overlay.style.opacity=1});v.addEventListener('ended',finish);v.addEventListener('error',finish);document.body.append(root);timer=setTimeout(finish,15000);v.play().catch(()=>{overlay.style.opacity=1;const play=button('Reproducir',true,()=>{play.remove();v.play().catch(finish)});play.style.top='80px'});return finish;
}
