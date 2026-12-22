// Cloudflare Pages Function. Não registrar dados do visitante ou respostas do provedor.
const destino='contato@auditaflux.com.br';
const campos={nome:110,email:180,telefone:25,empresa:150,cnpj:18,cargo:90,perfil:60,interesse:20,mensagem:1200,erp:90,unidades:8,segmento:80,clientes:8,volume:45,website:100,ciencia:3,solucao:120};
const assuntos={apresentacao:'Apresentação comercial',solucoes:'Soluções',parceria:'Parceria',erp:'Integração com ERP',planos:'Planos e licenciamento',diamante:'Camada Diamante',reforma:'Reforma Tributária',outros:'Outros'};
const perfis='Fabricante de ERP|Empresa de tecnologia|Integrador|Distribuidor ou revendedor|Escritório contábil|Consultoria tributária|Indústria|Comércio|Prestadora de serviços|Outros'.split('|');
const volumes='|Até 10.000|10.001 a 50.000|50.001 a 100.000|100.001 a 500.000|500.001 a 1 milhão|Acima de 1 milhão|Não sei informar'.split('|');
function cnpjValido(valor){
 if(!valor)return true;
 if(!/^(?:[A-Z0-9]{12}\d{2}|[A-Z0-9]{2}\.[A-Z0-9]{3}\.[A-Z0-9]{3}\/[A-Z0-9]{4}-\d{2})$/.test(valor))return false;
 const s=valor.replace(/[./-]/g,'');
 if(new Set(s).size===1)return false;
 for(const i of [12,13]){
  const pesos=[6,5,4,3,2,9,8,7,6,5,4,3,2].slice(-i);
  const mod=pesos.reduce((n,w,j)=>n+(s.charCodeAt(j)-48)*w,0)%11;
  if(Number(s[i])!==(mod<2?0:11-mod))return false;
 }
 return true;
}
function validar(raw){
 if(!raw||Array.isArray(raw)||typeof raw!=='object'||Object.keys(raw).some(k=>!Object.hasOwn(campos,k)))return 'dados';
 const d={};
 for(const [key,max] of Object.entries(campos)){
  const v=raw[key]??'';
  if(typeof v!=='string'||v.length>max||(key==='mensagem'?/[\x00-\x08\x0b-\x1f\x7f]/:/[\x00-\x1f\x7f]/).test(v))return key;
  d[key]=v.trim();
 }
 if(d.website||Object.values(d).some(x=>/https?:\/\/|www\./i.test(x)))return 'spam';
 if(d.nome.split(/\s+/).filter(x=>/\p{L}/u.test(x)).length<2)return 'nome';
 if(!/^[^\s@<>]+@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(d.email))return 'email';
 if(d.telefone&&(!/^\+?[\d ()-]+$/.test(d.telefone)||!(/^\d{10,15}$/).test(d.telefone.replace(/\D/g,''))))return 'telefone';
 for(const k of ['empresa','cargo','mensagem'])if(d[k].length<2)return k;
 if(!perfis.includes(d.perfil))return 'perfil';
 if(!Object.hasOwn(assuntos,d.interesse))return 'interesse';
 if(!volumes.includes(d.volume))return 'volume';
 if(!cnpjValido(d.cnpj.toUpperCase()))return 'cnpj';
 for(const k of ['unidades','clientes'])if(d[k]&&!/^[1-9][0-9]{0,7}$/.test(d[k]))return k;
 if(d.ciencia!=='sim')return 'ciencia';
 return d;
}
const reply=(status,codigo)=>Response.json({codigo,aceito:status===202},{status,headers:{'Cache-Control':'no-store'}});
async function hash(s){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));
 return Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
}
// Bloqueio local ao ponto de presença, sem persistir dados pessoais em texto aberto.
const locks=new Map();
async function exclusivo(k,fn){
 const anterior=locks.get(k)||Promise.resolve();
 const atual=anterior.catch(()=>{}).then(fn);
 locks.set(k,atual);
 try{return await atual}finally{if(locks.get(k)===atual)locks.delete(k)}
}
async function reservar(url,key,max,ttl){
 const req=new Request(new URL('/__af_contact_guard/'+key,url));
 return exclusivo(key,async()=>{
  const cache=caches.default;
  const old=await cache.match(req);
  const count=old?Number(await old.text()):0;
  if(count>=max)return false;
  await cache.put(req,new Response(String(count+1),{headers:{'Cache-Control':'public, max-age='+ttl}}));
  return true;
 });
}
let token,vence=0;
async function enviar(d,env){
 if(Date.now()>=vence){
  const auth=await fetch('https://accounts.zoho.com/oauth/v2/token',{
   method:'POST',redirect:'manual',signal:AbortSignal.timeout(6000),
   headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:env.ZOHO_CLIENT_ID,client_secret:env.ZOHO_CLIENT_SECRET,refresh_token:env.ZOHO_REFRESH_TOKEN,grant_type:'refresh_token'}).toString()
  }).catch(()=>null);
  if(!auth)return 'auth_unavailable';
  if(!auth.ok)return 'auth_http_'+auth.status;
  const data=await auth.json();
  if(!data.access_token)return 'auth_failed';
  token=data.access_token;
  vence=Date.now()+Math.max(0,Math.min(3600,Number(data.expires_in)||0)-90)*1000;
 }
 const linhas={Nome:d.nome,Empresa:d.empresa,'E-mail':d.email,Telefone:d.telefone,Cargo:d.cargo,Perfil:d.perfil,Assunto:assuntos[d.interesse],'Plano ou solução':d.solucao,CNPJ:d.cnpj,ERP:d.erp,Unidades:d.unidades,Segmento:d.segmento,Clientes:d.clientes,Volume:d.volume,Mensagem:d.mensagem};
 const content=Object.entries(linhas).filter(([,v])=>v).map(([k,v])=>k+': '+v).join('\n');
 const res=await fetch('https://mail.zoho.com/api/accounts/'+env.ZOHO_ACCOUNT_ID+'/messages',{
  method:'POST',redirect:'manual',signal:AbortSignal.timeout(9000),
  headers:{Authorization:'Zoho-oauthtoken '+token,'Content-Type':'application/json'},
  body:JSON.stringify({fromAddress:destino,toAddress:destino,subject:'AuditaFlux • '+assuntos[d.interesse],mailFormat:'plaintext',content})
 });
 if(res.status===401)vence=0;
 if(!res.ok)return 'mail_http_'+res.status;
 const out=await res.json();
 return Number(out.status?.code)===200&&out.data?.messageId?'ok':'mail_unconfirmed';
}
export async function onRequest({request,env}){
 const h=request.headers,url=new URL(request.url);
 if(request.method!=='POST')return reply(405,'metodo');
 if(!['https://auditaflux.com.br','https://www.auditaflux.com.br','http://127.0.0.1:8556'].includes(url.origin)||h.get('Origin')!==url.origin||h.get('X-AF-Form')!=='comercial')return reply(403,'origem');
 if(h.get('Content-Type')?.split(';')[0]!=='application/json')return reply(415,'formato');
 if(!h.has('Content-Length')||Number(h.get('Content-Length'))>12288)return reply(413,'tamanho');
 let d;
 try{d=validar(await request.json())}catch{return reply(400,'dados')}
 if(typeof d==='string')return reply(422,d);
 const ip=h.get('CF-Connecting-IP');
 if(!ip||!env.ZOHO_CLIENT_ID||!env.ZOHO_CLIENT_SECRET||!env.ZOHO_REFRESH_TOKEN||!/^\d+$/.test(env.ZOHO_ACCOUNT_ID))return reply(503,'falha');
 try{
  const salt=env.ZOHO_CLIENT_SECRET;
  if(!await reservar(url,await hash(salt+'|ip|'+ip),5,60))return reply(429,'limite');
  const key=await hash(salt+'|msg|'+JSON.stringify(d).toLowerCase());
  if(!await reservar(url,key,1,600))return reply(409,'duplicada');
  const result=await enviar(d,env);
  if(result==='ok')return reply(202,'enviada');
  if(result.startsWith('auth_')||/^mail_http_4/.test(result)){
   await caches.default.delete(new Request(new URL('/__af_contact_guard/'+key,url)));
  }
  return reply(502,result);
 }catch{return reply(503,'falha')}
}