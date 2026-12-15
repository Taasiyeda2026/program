(()=>{
'use strict';
const BASE='https://szinlhjuwyiyszdpsdop.supabase.co';
const KEY='sb_publishable_k0IbDJlgPA9KTVuDWrCyFw_Zsa5kZIM';
const ANON='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN6aW5saGp1d3lpeXN6ZHBzZG9wIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc5NzIyOTgsImV4cCI6MjA5MzU0ODI5OH0.yOK5rkApbYd4jbLAA_FR3F9JvBXJU_6wWCiReu0k70Q';
const SESSION='stem-catalog-admin-v1';
const BUCKET='stem-catalog-images';
const signed=new Map();
let refreshPromise=null;
let printToken=null;
async function connectPrintSession(){
  const nonce=new URLSearchParams(location.search).get('printBridge');
  const opener=window.opener;
  if(!opener||!nonce||!/^[0-9a-f]{48}$/.test(nonce))return false;
  const token=await new Promise(resolve=>{
    const finish=value=>{clearTimeout(timer);window.removeEventListener('message',receive);resolve(value);};
    function receive(e){if(e.origin===location.origin&&e.source===opener&&e.data?.type==='stem:print-session'&&e.data?.nonce===nonce)finish(e.data.access_token||null);}
    const timer=setTimeout(()=>finish(null),15000);
    window.addEventListener('message',receive);
    opener.postMessage({type:'stem:print-session-request',nonce},location.origin);
  });
  const url=new URL(location.href);url.searchParams.delete('printBridge');history.replaceState(null,'',url.href);
  window.opener=null;
  if(!token)return false;
  try{if(await rpc('science_tech_is_admin',{},token)!==true)return false;printToken=token;return true;}catch{return false;}
}

function session(){try{return JSON.parse(sessionStorage.getItem(SESSION)||'null')}catch{return null}}
function store(s){sessionStorage.setItem(SESSION,JSON.stringify(s));signed.clear();return s}

async function request(path,opts={}){
  const {method='POST',body,token=ANON,raw=false,headers={}}=opts;
  const response=await fetch(BASE+path,{
    method,
    headers:{apikey:KEY,Authorization:'Bearer '+token,...(!raw?{'Content-Type':'application/json'}:{}),...headers},
    body:body===undefined?undefined:raw?body:JSON.stringify(body),
    cache:'no-store',
    credentials:'omit'
  });
  let data;try{data=await response.json()}catch{data=null}
  if(!response.ok){
    const err=new Error(data?.message||data?.msg||data?.error_description||data?.error||'שגיאה בשרת ('+response.status+')');
    err.status=response.status;
    throw err;
  }
  return data;
}

async function adminToken(){
  if(printToken)return printToken;
  const s=session();
  if(!s?.access_token)throw Error('יש להתחבר כמנהל מורשה');
  if(s.expires_at>Date.now()/1000+60)return s.access_token;
  if(!refreshPromise){
    refreshPromise=request('/auth/v1/token?grant_type=refresh_token',{body:{refresh_token:s.refresh_token}})
      .then(data=>store({...data,expires_at:data.expires_at||Math.floor(Date.now()/1000)+data.expires_in}))
      .finally(()=>refreshPromise=null);
  }
  try{return (await refreshPromise).access_token}
  catch(e){sessionStorage.removeItem(SESSION);throw e}
}

const rpc=(name,args={},token=ANON)=>request('/rest/v1/rpc/'+name,{body:args,token});

const publicData=()=>rpc('science_tech_public');
const resolveShortShare=code=>rpc('stem_catalog_resolve_short_share',{p_code:code});
const marketingContact=token=>rpc('stem_catalog_marketing_contact',{p_token:token});
const createShortShare=async o=>rpc('stem_catalog_create_short_share',{
  p_catalog:o.catalog||'science',
  p_ids:o.ids||null,
  p_age:o.age||'',
  p_category:o.category||'',
  p_marketing:o.marketing||null
},await adminToken());

/** Reuse workshops cover / private signed URL pattern. */
async function imageUrl(path,admin=false){
  if(typeof path!=='string'||!path)return null;
  if(/^\/space-workshops\/images\/[0-9]+(?:-[0-9]+)?(?:\.[0-9]+)?\.webp$/.test(path))
    return new URL(path,'https://taasiyeda.work').href;
  if(/^\/(?:pictures|workshops\/assets)\//.test(path)||/^https?:\/\//.test(path))
    return path.startsWith('http')?path:new URL(path,'https://taasiyeda.work').href;
  if(!path.startsWith('private:'))return null;
  const name=path.slice(8);
  if(!/^[0-9]+(?:-[0-9]+)?(?:\.[0-9]+)?\.webp$/.test(name))return null;
  const key=(admin?'admin:':'public:')+name;
  const cached=signed.get(key);
  if(cached&&cached.exp>Date.now())return cached.url;
  const data=await request('/storage/v1/object/sign/'+BUCKET+'/'+encodeURIComponent(name),{
    body:{expiresIn:600},
    token:admin?await adminToken():ANON
  });
  const relative=data?.signedURL||data?.signedUrl;
  if(typeof relative!=='string'||!relative.startsWith('/object/sign/'))return null;
  const url=BASE+'/storage/v1'+relative;
  signed.set(key,{url,exp:Date.now()+540000});
  return url;
}

const versionPath='/rest/v1/stem_pdf_syllabus_versions';
async function syllabusVersions(courseId){
  return request(versionPath+'?course_id=eq.'+encodeURIComponent(courseId)+'&select=*&order=name',{method:'GET',token:await adminToken()});
}
async function saveSyllabusVersion(record){
  const token=await adminToken();
  const {id,...body}=record;
  const result=await request(versionPath+(id?'?id=eq.'+encodeURIComponent(id):''),{method:id?'PATCH':'POST',body:{...body,updated_at:new Date().toISOString()},token,headers:{Prefer:'return=representation'}});
  if(!result?.length)throw Error('הגרסה לא נשמרה');
  return result[0];
}
async function deleteSyllabusVersion(id){
  const result=await request(versionPath+'?id=eq.'+encodeURIComponent(id),{method:'DELETE',token:await adminToken(),headers:{Prefer:'return=representation'}});
  if(!result?.length)throw Error('הגרסה לא נמחקה');
}
window.SCIENCE_API={
  connectPrintSession,
  hasAdminSession:()=>!!printToken||!!session()?.access_token,
  signInForPrint:async(email,password)=>{
    const data=await request('/auth/v1/token?grant_type=password',{body:{email,password}});
    store({...data,expires_at:data.expires_at||Math.floor(Date.now()/1000)+data.expires_in});
    try{if(await rpc('science_tech_is_admin',{},data.access_token)!==true)throw Error('המשתמש אינו מנהל קטלוג מורשה');}catch(e){sessionStorage.removeItem(SESSION);throw e;}
  },
  syllabusVersions,saveSyllabusVersion,deleteSyllabusVersion,
  publicData,
  resolveShortShare,
  marketingContact,
  createShortShare,
  imageUrl,
  clearImageCache:()=>signed.clear()
};
})();
