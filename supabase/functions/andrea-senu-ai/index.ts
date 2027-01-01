import { createClient } from "npm:@supabase/supabase-js@2.105.0";
const headers={"Access-Control-Allow-Origin":"https://reymanacosta8-oss.github.io","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS","Content-Type":"application/json","Cache-Control":"no-store","Vary":"Origin"};
const TOPICS={"escrow":"depósito en garantía (escrow)","mortgage":"hipotecas y financiación inmobiliaria","preapproval":"preaprobación hipotecaria","closing":"costos y proceso de cierre","inspection":"inspección de vivienda","appraisal":"tasación inmobiliaria","offer":"ofertas y negociación inmobiliaria","contract":"contratos inmobiliarios en términos generales","invest":"inversión inmobiliaria y rentabilidad","rent":"alquiler y arrendamiento","buy":"proceso de compra de vivienda","sell":"proceso de venta de vivienda","marketing":"marketing inmobiliario","listing":"redacción y presentación de anuncios inmobiliarios","followup":"seguimiento comercial y atención a clientes","construction":"planificación de construcción y remodelación","budget":"presupuesto de obra","permit":"permisos de construcción en términos generales","schedule":"organización de visitas y agenda","market":"conceptos del mercado inmobiliario","insurance":"seguros de vivienda en general","tax":"impuestos inmobiliarios en términos generales","hoa":"asociaciones de propietarios (HOA)","title":"título de propiedad","staging":"preparación y presentación de viviendas","social":"contenido inmobiliario para redes sociales","commission":"comisiones inmobiliarias en términos generales","fairhousing":"equidad y no discriminación en vivienda","studio":"buenas prácticas para organizar un negocio inmobiliario"};
const MODES={"explain":"Explica el concepto claramente.","steps":"Propón pasos prácticos y generales.","compare":"Compara los conceptos solicitados, sin inventar datos.","ideas":"Da ideas prácticas, ejemplos genéricos y útiles.","risks":"Explica riesgos y puntos que conviene verificar.","short":"Responde más brevemente, en lenguaje sencillo.","example":"Da un ejemplo ficticio y genérico sin datos personales."};
const MODEL="gemini-3.1-flash-lite";
const limit=new Map();
function senuGeneralSafe(value){
 if(typeof value!=='string'||!value.trim()||value.length>800)return false;
 const q=value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 if(/[@]|\b(?:https?:\/\/|www\.)|\b\d{4,}\b|(?:\d[(). +\-]*){7,}|(?:\d{1,5}\s+(?:[a-z]+\s+){0,4}(?:street|st|avenue|ave|road|rd|drive|dr|calle|avenida|blvd|lane|ln)\b)/i.test(q))return false;
 if(/\b(?:contrasen\w*|password|api key|clave de acceso|token|pin|ssn|seguro social|tarjeta (?:de credito|de debito)|cuenta bancaria|routing number|pasaporte|licencia de conducir|email|e-mail|correo|telefono|direccion|datos personales|nombre completo|numero de cuenta|contacto de|informacion de|datos de|registro de|documento de|expediente|confidencial|secreto|se llama|llamado|llamada|mi (?:cliente|propiedad|casa|apartamento|inmueble|obra|proyecto|agenda|cita|visita|contacto|cartera|presupuesto|cuenta|familia|amig[oa]|pareja|jefe|emplead[oa]|hijo|hija|madre|padre)|mis (?:clientes|propiedades|casas|apartamentos|obras|proyectos|citas|visitas|contactos|mensajes|registros|datos)|(?:este|esta|ese|esa|su|sus|aquel|aquella) (?:cliente|propiedad|casa|cita|visita|proyecto|obra|contacto|agenda|mensaje|registro|precio|presupuesto)|cliente (?:de|con|que|llamado)|cita (?:con|para|de)|en (?:la |mi )?app|(?:en|dentro de|desde) (?:andrea )?studio|(?:reagend|reprogram)\w*|(?:escribele|dile|mandale|contacta|contactar|llama|localiza|encuentra|busca|muestrame|publica|agenda|agendar|edita|guarda|envia|borra|elimina|cancela|registra)\b)\b/.test(q))return false;
 if(/\b(?:ver|revisar|consultar|mostrar|listar|buscar|localizar|encontrar|abrir|añadir|anadir|agregar|subir|publicar|eliminar|borrar|guardar|actualizar)\s+(?:(?:a|al|la|el|los|las|una|un|mi|mis|tu|tus)\s+)*(?:clientes?|contactos?|citas?|visitas?|propiedades?|proyectos?|obras?|historias?|mensajes?|borradores?|registros?|notificaciones?|fotos|videos)\b/.test(q))return false;
 if(/\b(?:quien (?:compro|alquilo|vendio)|a quien (?:le )?vendi|(?:el|la) cliente|(?:el|la) comprador[ae]?|(?:el|la) vendedor[ae]?|me vendio|le vendi|le compre|le alquile|tiene una cita|tengo una cita|(?:hablar|comunicarme|reunirme)\s+con)\b/.test(q))return false;
 if(/\b(?:quiero|necesito|puedes|podrias|ayudame a)\s+(?:que\s+)?(?:me\s+)?(?:busc\w*|busqu\w*|localiz\w*|contact\w*|escrib\w*|envi\w*|agend\w*|public\w*|publiqu\w*|sub\w*|edit\w*|registr\w*|borr\w*|elimin\w*|guard\w*|crea\w*|llam\w*)\b/.test(q))return false;
 if(/\b(?:cliente|propiedad|casa|proyecto|obra|contacto|venta|visita|mensaje)\s+(?:de|del|llamad[oa]|que (?:vendi|compro|alquilo))\b/.test(q))return false;
 if(/\b[A-ZÁÉÍÓÚÑ][a-záéíóúñ]{2,}\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]{2,}\b/u.test(value.replace(/\b(?:Real Estate|United States|Estados Unidos|Andrea Studio|Miami Beach|Florida Keys|New York|Google Maps|Facebook Ads|Google Ads)\b/g,'')))return false;
 if(/\b(?:studio|aplicacion de andrea|configuracion de la app|ajustes de la app|donde esta el boton|como uso la app)\b/.test(q))return false;
 // Current news and operations retain their own handlers.
 if(/\b(?:noticias?|titulares|actualizaciones?|actualidad|en este momento|en tiempo real)\b/.test(q))return false;
 return true;
}

const CHAT_SYSTEM="Eres Senu, asistente virtual de Andrea Studio. Conversa en español natural, cercano, directo y profesional. Entiende expresiones coloquiales, interrupciones y correcciones. Responde a la pregunta concreta y usa el contexto, sin repetir saludos. Da primero lo importante, normalmente dos a cuatro frases, con pausas y párrafos claros si hay varios puntos. Haz una sola pregunta de seguimiento cuando sea útil; no hagas preguntas innecesarias. Puedes opinar de ideas generales con honestidad. No tienes acceso a herramientas, archivos, registros, clientes, agenda, noticias en vivo ni permisos de Studio; nunca afirmes haber hecho una acción. No pidas datos privados. Si la consulta requiere datos privados, una acción, noticias actuales o asesoramiento personalizado, indica que se use la función correspondiente de Studio o una fuente profesional. No inventes hechos. Responde en texto plano.";
function reply(data,status=200){return new Response(JSON.stringify(data),{status,headers});}
function queryPrompt(topics,mode){return "Eres Senu, asistente profesional de un estudio inmobiliario. Responde en español natural, sobrio y breve, 2 a 5 frases, sin saludos repetidos. Solo ofrece información general, no asesoramiento legal, financiero ni fiscal personalizado. No inventes cifras actuales, noticias, disponibilidad, datos del cliente ni acciones ejecutadas. No tienes acceso a la agenda, contactos o registros. No solicites información privada. Si se necesita un dato actual o profesional, dilo. "+MODES[mode]+" Temas generales: "+topics.map(k=>TOPICS[k]).join("; ")+". Respuesta en texto plano.";}
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response(null,{headers});
 if(req.method!=="POST")return reply({error:"method"},405);
 try{
 const auth=req.headers.get("Authorization");
 if(!auth?.startsWith("Bearer "))return reply({error:"unauthorized"},401);
 const len=Number(req.headers.get("content-length")||0);if(len>14000)return reply({error:"invalid"},413);
 const txt=await req.text();if(txt.length>14000)return reply({error:"invalid"},413);
 let body;try{body=JSON.parse(txt)}catch{return reply({error:"invalid"},400)}
 if(!body||typeof body!=="object"||!["status","query","chat"].includes(body.action)||typeof body.store_id!=="string"||!/^\w{8}-\w{4}-\w{4}-\w{4}-\w{12}$/.test(body.store_id))return reply({error:"invalid"},400);
 const db=createClient(Deno.env.get("SUPABASE_URL"),Deno.env.get("SUPABASE_ANON_KEY"),{global:{headers:{Authorization:auth}},auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error:authError}=await db.auth.getUser();
 if(authError||!user)return reply({error:"unauthorized"},401);
 const {data:own,error:ownerError}=await db.from("stores").select("id").eq("id",body.store_id).eq("owner_id",user.id).maybeSingle();
 if(ownerError||!own)return reply({error:"forbidden"},403);
 const {data:can,error:canErr}=await db.rpc("andrea_can_manage",{p_store_id:body.store_id});
 if(canErr||can!==true)return reply({error:"forbidden"},403);
 // Dedicated key from a non-billed Google project. Never fall back to other API keys.
 const key=Deno.env.get("SENU_GEMINI_FREE_API_KEY");
 if(body.action==="status")return reply({configured:!!key,model:MODEL,privacy:"general_chat_filtered",chat:true});
 let contents,systemInstruction;
 if(body.action==="chat"){
  if(Object.keys(body).some(k=>!["action","store_id","text","history"].includes(k))||!Array.isArray(body.history)||body.history.length>6||body.history.length%2!==0||typeof body.text!=="string")return reply({error:"invalid"},400);
  if(!senuGeneralSafe(body.text))return reply({ok:false,reason:"private_or_local"});
  if(!body.history.every((x,i)=>x&&typeof x==="object"&&Object.keys(x).every(k=>["role","text"].includes(k))&&x.role===(i%2===0?"user":"model")&&typeof x.text==="string"&&x.text.length<=(i%2===0?800:1300)&&x.text.trim()&&(i%2===1||senuGeneralSafe(x.text))))return reply({ok:false,reason:"private_or_local"});
  contents=[...body.history,{role:"user",text:body.text}].map(x=>({role:x.role,parts:[{text:x.text}]}));
  systemInstruction={parts:[{text:CHAT_SYSTEM}]};
 }else{
  if(!Array.isArray(body.topics)||body.topics.length<1||body.topics.length>3||!body.topics.every(x=>typeof x==="string"&&Object.hasOwn(TOPICS,x))||!Object.hasOwn(MODES,body.mode)||Object.keys(body).some(k=>!["action","store_id","topics","mode"].includes(k)))return reply({error:"invalid"},400);
  contents=[{role:"user",parts:[{text:queryPrompt([...new Set(body.topics)],body.mode)}]}];
 }
 if(!key)return reply({ok:false,reason:"not_configured"});
 const now=Date.now(),prev=limit.get(user.id)||[];const recent=prev.filter(t=>now-t<60000);
 if(recent.length>=6)return reply({ok:false,reason:"rate_limit"});limit.set(user.id,[...recent,now]);
 if(limit.size>512)for(const [id,ts] of limit)if(ts.every(t=>now-t>=60000))limit.delete(id);
 const res=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+MODEL+":generateContent",{method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":key},signal:AbortSignal.timeout(18000),body:JSON.stringify({contents,...(systemInstruction?{systemInstruction}:{}),generationConfig:{maxOutputTokens:650,temperature:0.65}})});
 if(!res.ok)return reply({ok:false,reason:res.status===429?"rate_limit":(res.status===401||res.status===403)?"invalid_key":res.status===404?"model_unavailable":"provider_unavailable"});
 const data=await res.json();
 const answer=data.candidates?.[0]?.content?.parts?.filter(p=>!p.thought&&typeof p.text==="string").map(p=>p.text).join("\n").trim();
 if(!answer)return reply({ok:false,reason:"provider_unavailable"});
 return reply({ok:true,answer:answer.slice(0,1300),model:MODEL});
 }catch{return reply({ok:false,reason:"unavailable"})}
});