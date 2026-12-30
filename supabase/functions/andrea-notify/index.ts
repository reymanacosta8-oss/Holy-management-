import {createClient} from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";
const store="80d56c3a-7e08-4fbf-8df6-69150a3b1c05";
const env=(n:string)=>Deno.env.get(n)??"";
const headers={"Access-Control-Allow-Origin":"https://reymanacosta8-oss.github.io","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Content-Type":"application/json","Cache-Control":"no-store"};
const reply=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers});
function valid(s:any){try{const u=new URL(s.endpoint);return u.protocol==="https:"&&!u.username&&!u.password&&!u.port&&(u.hostname==="fcm.googleapis.com"||u.hostname==="updates.push.services.mozilla.com"||u.hostname==="web.push.apple.com"||u.hostname.endsWith(".push.apple.com"))&&/^[A-Za-z0-9_-]{87}$/.test(s.keys.p256dh)&&/^[A-Za-z0-9_-]{22}$/.test(s.keys.auth)}catch{return false}}
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response(null,{headers});
 if(req.method!=="POST")return reply({error:"Method not allowed"},405);
 try{
 const body=await req.json();
 const db=createClient(env("SUPABASE_URL"),env("SUPABASE_SERVICE_ROLE_KEY"),{auth:{persistSession:false}});
 const publicKey=env("ANDREA_VAPID_PUBLIC_KEY"),privateKey=env("ANDREA_VAPID_PRIVATE_KEY"),subject=env("ANDREA_VAPID_SUBJECT");
 if(body.action==="publicKey"){
 const token=req.headers.get("authorization")?.replace(/^Bearer /i,"")??"";
 const {data:{user},error}=await db.auth.getUser(token);
 if(error||!user)return reply({error:"Unauthorized"},401);
 const {data:owner}=await db.from("stores").select("owner_id").eq("id",store).single();
 const {data:admin}=await db.from("platform_admins").select("user_id").eq("user_id",user.id).maybeSingle();
 if(owner?.owner_id!==user.id&&!admin)return reply({error:"Forbidden"},403);
 if(!/^[A-Za-z0-9_-]{87}$/.test(publicKey)||!/^[A-Za-z0-9_-]{43}$/.test(privateKey)||!subject)return reply({error:"Invalid configuration"},503);
 return reply({publicKey});
 }
 if(body.action!=="deliver"||!env("ANDREA_WORKER_SECRET")||req.headers.get("x-andrea-worker")!==env("ANDREA_WORKER_SECRET"))return reply({error:"Unauthorized"},401);
 webpush.setVapidDetails(subject,publicKey,privateKey);
 const {data:jobs,error}=await db.rpc("andrea_claim_push");
 if(error)throw error;
 for(const j of jobs??[]){
 let status="retry";
 try{
 const {data:s,error:se}=await db.from("andrea_push_subscriptions").select("*").eq("id",j.subscription_id).eq("store_id",store).maybeSingle();
 if(se)throw se;
 if(!s||!valid(s.subscription)||s.endpoint!==s.subscription.endpoint){status="discard";}
 else{
 const {data:o,error:oe}=await db.from("stores").select("owner_id").eq("id",store).single();
 const {data:a,error:ae}=await db.from("platform_admins").select("user_id").eq("user_id",s.user_id).maybeSingle();
 if(oe||ae)throw oe||ae;
 if(o.owner_id!==s.user_id&&!a)status="discard";
 else{await webpush.sendNotification(s.subscription,JSON.stringify({title:"Andrea Studio",body:"Tienes una nueva solicitud."}),{TTL:3600,timeout:10000});status="sent";}
 }
 }catch(e:any){if(e?.statusCode===404||e?.statusCode===410)status="discard";console.error("Andrea delivery failed",e?.statusCode??"internal");}
 const {error:finish}=await db.rpc("andrea_finish_push",{job_id:j.id,claim_id:j.claim_id,outcome:status});if(finish)console.error("Andrea job update failed");
 }
 return reply({processed:jobs?.length??0});
 }catch{console.error("Andrea worker error");return reply({error:"Service error"},500);}
});