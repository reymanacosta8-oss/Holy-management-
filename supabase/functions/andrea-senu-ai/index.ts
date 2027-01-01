import { createClient } from "npm:@supabase/supabase-js@2.105.0";
const headers={"Access-Control-Allow-Origin":"https://reymanacosta8-oss.github.io","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS","Content-Type":"application/json","Cache-Control":"no-store","Vary":"Origin"};
const TOPICS={"escrow":"depósito en garantía (escrow)","mortgage":"hipotecas y financiación inmobiliaria","preapproval":"preaprobación hipotecaria","closing":"costos y proceso de cierre","inspection":"inspección de vivienda","appraisal":"tasación inmobiliaria","offer":"ofertas y negociación inmobiliaria","contract":"contratos inmobiliarios en términos generales","invest":"inversión inmobiliaria y rentabilidad","rent":"alquiler y arrendamiento","buy":"proceso de compra de vivienda","sell":"proceso de venta de vivienda","marketing":"marketing inmobiliario","listing":"redacción y presentación de anuncios inmobiliarios","followup":"seguimiento comercial y atención a clientes","construction":"planificación de construcción y remodelación","budget":"presupuesto de obra","permit":"permisos de construcción en términos generales","schedule":"organización de visitas y agenda","market":"conceptos del mercado inmobiliario","insurance":"seguros de vivienda en general","tax":"impuestos inmobiliarios en términos generales","hoa":"asociaciones de propietarios (HOA)","title":"título de propiedad","staging":"preparación y presentación de viviendas","social":"contenido inmobiliario para redes sociales","commission":"comisiones inmobiliarias en términos generales","fairhousing":"equidad y no discriminación en vivienda","studio":"buenas prácticas para organizar un negocio inmobiliario"};
const MODES={"explain":"Explica el concepto claramente.","steps":"Propón pasos prácticos y generales.","compare":"Compara los conceptos solicitados, sin inventar datos.","ideas":"Da ideas prácticas, ejemplos genéricos y útiles.","risks":"Explica riesgos y puntos que conviene verificar.","short":"Responde más brevemente, en lenguaje sencillo.","example":"Da un ejemplo ficticio y genérico sin datos personales."};
const MODEL="gemini-3.1-flash-lite";
const limit=new Map();
function reply(data,status=200){return new Response(JSON.stringify(data),{status,headers});}
function queryPrompt(topics,mode){return "Eres Senu, asistente profesional de un estudio inmobiliario. Responde en español natural, sobrio y breve, 2 a 5 frases, sin saludos repetidos. Solo ofrece información general, no asesoramiento legal, financiero ni fiscal personalizado. No inventes cifras actuales, noticias, disponibilidad, datos del cliente ni acciones ejecutadas. No tienes acceso a la agenda, contactos o registros. No solicites información privada. Si se necesita un dato actual o profesional, dilo. "+MODES[mode]+" Temas generales: "+topics.map(k=>TOPICS[k]).join("; ")+". Respuesta en texto plano.";}
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response(null,{headers});
 if(req.method!=="POST")return reply({error:"method"},405);
 try{
 const auth=req.headers.get("Authorization");
 if(!auth?.startsWith("Bearer "))return reply({error:"unauthorized"},401);
 const len=Number(req.headers.get("content-length")||0);if(len>2048)return reply({error:"invalid"},413);
 const txt=await req.text();if(txt.length>2048)return reply({error:"invalid"},413);
 let body;try{body=JSON.parse(txt)}catch{return reply({error:"invalid"},400)}
 if(!body||typeof body!=="object"||!["status","query"].includes(body.action)||typeof body.store_id!=="string"||!/^\w{8}-\w{4}-\w{4}-\w{4}-\w{12}$/.test(body.store_id))return reply({error:"invalid"},400);
 const db=createClient(Deno.env.get("SUPABASE_URL"),Deno.env.get("SUPABASE_ANON_KEY"),{global:{headers:{Authorization:auth}},auth:{persistSession:false,autoRefreshToken:false}});
 const {data:{user},error:authError}=await db.auth.getUser();
 if(authError||!user)return reply({error:"unauthorized"},401);
 const {data:own,error:ownerError}=await db.from("stores").select("id").eq("id",body.store_id).eq("owner_id",user.id).maybeSingle();
 if(ownerError||!own)return reply({error:"forbidden"},403);
 const {data:can,error:canErr}=await db.rpc("andrea_can_manage",{p_store_id:body.store_id});
 if(canErr||can!==true)return reply({error:"forbidden"},403);
 // Dedicated key from a non-billed Google project. Never fall back to other API keys.
 const key=Deno.env.get("SENU_GEMINI_FREE_API_KEY");
 if(body.action==="status")return reply({configured:!!key,model:MODEL,privacy:"topics_only"});
 if(!Array.isArray(body.topics)||body.topics.length<1||body.topics.length>3||!body.topics.every(x=>typeof x==="string"&&Object.hasOwn(TOPICS,x))||!Object.hasOwn(MODES,body.mode)||Object.keys(body).some(k=>!["action","store_id","topics","mode"].includes(k)))return reply({error:"invalid"},400);
 if(!key)return reply({ok:false,reason:"not_configured"});
 const now=Date.now(),prev=limit.get(user.id)||[];const recent=prev.filter(t=>now-t<60000);
 if(recent.length>=6)return reply({ok:false,reason:"rate_limit"});limit.set(user.id,[...recent,now]);
 if(limit.size>512)for(const [id,ts] of limit)if(ts.every(t=>now-t>=60000))limit.delete(id);
 const res=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+MODEL+":generateContent",{method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":key},signal:AbortSignal.timeout(18000),body:JSON.stringify({contents:[{role:"user",parts:[{text:queryPrompt([...new Set(body.topics)],body.mode)}]}],generationConfig:{maxOutputTokens:450,temperature:0.55}})});
 if(!res.ok)return reply({ok:false,reason:res.status===429?"rate_limit":"provider_unavailable"});
 const data=await res.json();
 const answer=data.candidates?.[0]?.content?.parts?.filter(p=>!p.thought&&typeof p.text==="string").map(p=>p.text).join(" ").trim();
 if(!answer)return reply({ok:false,reason:"provider_unavailable"});
 return reply({ok:true,answer:answer.slice(0,1600),model:MODEL});
 }catch{return reply({ok:false,reason:"unavailable"})}
});