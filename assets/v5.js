'use strict';
const one=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const toggle=one('#toggle'),nav=one('#menu'),small=matchMedia('(max-width:1190px)');
function menu(open=false){
 toggle.hidden=!small.matches;toggle.setAttribute('aria-expanded',String(open));nav.hidden=small.matches&&!open;
}
menu();small.onchange=()=>menu();toggle.onclick=()=>menu(nav.hidden);
const search=one('.search input'),clean=x=>x.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
if(search)search.oninput=()=>{
 let n=0;
 all('[data-find]').forEach(el=>{el.hidden=all('[data-filter]').some(s=>s.value&&!el.dataset[s.dataset.filter].split('|').includes(s.value))||!clean(el.textContent+' '+el.dataset.find).includes(clean(search.value));if(!el.hidden)n++});
 one('.count').textContent=n?n+' resultado'+(n===1?'':'s'):'Nenhum resultado. Tente outro termo ou limpe a busca.';
};
function route(){
 const id=location.hash.slice(1),target=document.getElementById(id);
 if(one('#catalogo')){
 const detail=target?.classList.contains('ficha');
 one('#catalogo').hidden=!!detail;
 all('.ficha').forEach(el=>el.hidden=el!==target);
 if(detail){target.querySelector('h2').setAttribute('role','heading');target.querySelector('h2').setAttribute('aria-level','1')}
 }
 all('.profile').forEach(el=>{
 const active=el.id===(target?.classList.contains('profile')?id:'industria');
 el.hidden=!active;const a=one('a[href="#'+el.id+'"]');if(active)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');
 });
 if(target?.closest('details')){target.closest('details').open=true;target.scrollIntoView()}
 if(target?.matches('.ficha,#catalogo,.profile')){target.tabIndex=-1;target.focus({preventScroll:true});if(!target.matches('.profile'))scrollTo(0,0)}
}
route();addEventListener('hashchange',route);
all('.stage a').forEach(a=>a.onclick=e=>{
 if(e.ctrlKey||e.metaKey||!window.HTMLDialogElement)return;
 e.preventDefault();
 const d=document.createElement('dialog');d.setAttribute('aria-label','Demonstração ilustrativa ampliada');
 d.innerHTML='<button>Fechar ×</button><div tabindex="0"><img></div>';
 const im=d.querySelector('img');im.src=a.href;im.alt=a.querySelector('img').alt;
 d.querySelector('button').onclick=()=>d.close();d.onclose=()=>{d.remove();a.focus({preventScroll:true})};document.body.append(d);d.showModal();
});
all('[data-film]').forEach(el=>{
 const n=el.dataset.film,b=el.querySelector('button'),status=el.querySelector('p'),cc=['r011','diamante'].includes(n);
 b.hidden=false;status.textContent=cc?'Voz provisória · ':'Animação conceitual sem narração.';
 if(cc){const a=document.createElement('a');a.href='/local/'+n+'.txt';a.textContent='Ler transcrição';status.append(a)}
 b.onclick=()=>{
 const v=document.createElement('video');v.controls=true;v.playsInline=true;v.preload='none';v.src='/local/'+n+'.mp4';v.setAttribute('aria-label',b.textContent);
 if(cc)v.innerHTML='<track default kind="captions" label="Português" srclang="pt-BR" src="/local/'+n+'.vtt">';
 el.querySelector('.film').replaceWith(v);v.focus();v.play().catch(()=>{status.prepend('Não foi possível iniciar a reprodução. ')});
 };
});
if(one('#lead')){
 const form=one('#lead'),f=form.elements,note=one('#retorno'),button=one('#enviar');
 const select=new URLSearchParams(location.search).get('assunto')||(location.hash==='#parceria'?'parceria':'');
 if([...f.interesse.options].some(o=>o.value===select))f.interesse.value=select;
 function update(){
 const t=f.interesse.value,p=f.perfil.selectedIndex,partner=t==='parceria'||(p>=1&&p<=6);
 const rules={clientes:partner,segmento:true,erp:t==='erp'||p!==1,unidades:!partner||['diamante','planos'].includes(t),volume:t!=='outros'};
 for(const [k,show] of Object.entries(rules)){f[k].disabled=!show;f[k].parentElement.hidden=!show}
 }
 form.addEventListener('change',update);update();
 f.unidades.pattern=f.clientes.pattern='[1-9][0-9]{0,7}';
 f.nome.pattern='.*\\S\\s+\\S.*';f.nome.title='Informe nome e sobrenome';
 f.telefone.pattern='[0-9\\+\\(\\) \\-]{10,25}';
 button.disabled=false;
 const errors={nome:'Informe nome e sobrenome.',email:'Confira o endereço corporativo.',telefone:'Confira o número com DDD.',cnpj:'Confira o CNPJ e os dígitos verificadores.',spam:'Retire links e confira os campos.',duplicada:'Este teste já foi aceito nos últimos dez minutos. Não houve novo registro.',limite:'Limite de testes atingido. Aguarde um minuto.',falha:'O transporte de teste não confirmou a solicitação. Tente novamente.'};
 form.onsubmit=async e=>{
  e.preventDefault();if(button.disabled)return;button.disabled=true;note.textContent='Validando no servidor local…';
  try{
   const res=await fetch('/api/contato',{method:'POST',headers:{'Content-Type':'application/json','X-AF-Form':'local'},body:JSON.stringify(Object.fromEntries(new FormData(form))),signal:AbortSignal.timeout(10000)});
   const v=await res.json(),k=v.codigo;
   if(res.status===202&&v.teste===true&&/^TESTE-[0-9A-F]{10}$/.test(k)){
    note.textContent='Teste aceito localmente. Protocolo '+k+'. Nenhum e-mail foi enviado.';form.reset();update();
   }else{
    note.textContent=errors[k]||(res.status===422?'Revise o campo '+k+'.':errors.falha);
    if(f[k]&&k!=='website'){if(f[k].closest('details'))one('#more').open=true;f[k].focus();return}
   }
  }catch{note.textContent='Sem confirmação do servidor local. Confira a conexão e tente novamente.'}
  finally{button.disabled=false}
  note.focus();
 };
}

function closeDrops(except){
 all('.drop button').forEach(b=>{if(b!==except){b.setAttribute('aria-expanded','false');b.nextElementSibling.hidden=true}})
}
all('.drop button').forEach(b=>b.onclick=()=>{closeDrops(b);const open=b.nextElementSibling.hidden;b.setAttribute('aria-expanded',String(open));b.nextElementSibling.hidden=!open});
document.addEventListener('click',e=>{if(!e.target.closest('.drop')||e.target.closest('a'))closeDrops();if(!e.target.closest('header')||e.target.closest('a'))menu()});
document.addEventListener('focusin',e=>{if(!e.target.closest('.drop'))closeDrops()});
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;const b=one('.drop button[aria-expanded=true]');if(b){closeDrops();b.focus()}else if(small.matches&&!nav.hidden){menu();toggle.focus()}});
all('[data-filter]').forEach(s=>s.onchange=()=>search.oninput());
if(one('.clear'))one('.clear').onclick=()=>{search.value='';all('[data-filter]').forEach(s=>s.selectedIndex=0);search.oninput();search.focus()};
all('.panel').forEach(p=>{
 const buttons=[...p.querySelectorAll('.choices button')],views=[...p.querySelectorAll('.pane')];
 const select=i=>{buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));views.forEach((v,j)=>v.hidden=i!==j)};
 buttons.forEach((b,i)=>b.onclick=()=>{select(i);if(innerWidth<960&&p.querySelector('.panes').getBoundingClientRect().top>innerHeight*.65)p.querySelector('.panes').scrollIntoView({block:'center'})});select(0)
});
all('.edition').forEach(s=>s.onchange=()=>s.nextElementSibling?s.nextElementSibling.textContent='':s.parentElement.nextElementSibling.textContent=s.selectedIndex?'Edição B · reavaliar vigência e exceções.':'Edição A · revisar atividade e vínculo.');

all('.drop button').forEach(b=>b.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();b.click()}}));
if(one('#answer')){
 const sel=['company','unit','period','prod','supp','question'].map(s=>one('#'+s));
 const [company,unit,period,prod,supp,q]=sel;
 const fmt=n=>n.toLocaleString('pt-BR',{maximumFractionDigits:2});
 const labels=s=>[...s.options].slice(1).map(o=>o.text);
 const months='Mar Abr Mai Jun Jul Ago Set Out Nov Dez Jan Fev'.split(' ');
 const units=labels(unit), products=labels(prod), vendors=labels(supp);
 const cube=[];
 // Amostra sintética determinística. Nenhum documento do usuário é lido.
 for(let c=0;c<2;c++)for(let u=0;u<3;u++){
  let n=[600,200,100][u]+c*60, alerts=[18,12,9][u]+c*3;
  for(let i=0;i<n;i++){
   let id=(i*37+u*5+c*11)%n;
   let p=(i+Math.floor(i/13)+u)%3,s=(Math.floor(i/3)+u+c)%3,m=(i*5+Math.floor(i/9))%12;
   const flag=id<alerts;
   cube.push({c,u,m,p,s,flag,kind:['Classificação','Leiaute','Parâmetro'][Math.floor(id/3)%3],ref:'F-'+(1000+c*2000+u*700+i),amount:80+10*(i%9),op:p===2?'Devolução':'Compra'});
  }
 }
 const sum=(r,fn)=>r.reduce((n,x)=>n+fn(x),0),count=r=>r.filter(x=>x.flag).length,rate=r=>r.length?100*count(r)/r.length:0;
 const tab=(heads,rows)=>'<div class="scroll" tabindex="0" role="region" aria-label="Tabela da análise"><table><thead><tr>'+heads.map(v=>'<th scope="col">'+v+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map((v,i)=>i?'<td>'+v+'</td>':'<th scope="row">'+v+'</th>').join('')+'</tr>').join('')+'</tbody></table></div>';
 function draw(){
  const start=[0,6,9][period.selectedIndex],k=q.selectedIndex;
  const rows=cube.filter(x=>x.c===company.selectedIndex&&x.m>=start&&[unit,prod,supp].every((s,i)=>!s.selectedIndex||s.selectedIndex-1===x[['u','p','s'][i]]));
  const result=one('#answer');
  all('.topics button').forEach((b,i)=>b.setAttribute('aria-pressed',String(k===i)));
  if(!rows.length){result.innerHTML='<p>Nenhum registro nesta combinação. Limpe os filtros para ampliar a consulta.</p>';return}
  const hits=rows.filter(x=>x.flag),first=hits[0]||rows[0];
  const group=(key,names)=>names.map((label,i)=>[label,rows.filter(x=>x[key]===i)]).filter(x=>x[1].length);
  let heads,body,metric,idea,tip,graph,unitText='',ref=first,caption='Ocorrências';
  const amount=sum(rows,x=>x.amount),review=sum(hits,x=>x.amount);
  const val=n=>fmt(n)+' UM';
  const share=r=>fmt(rate(r))+'%';
  const split=(key,names)=>group(key,names).map(([label,r])=>[label,r.length,count(r),share(r)]);
  const example=(r)=>r.find(x=>x.flag)?.ref||'Sem alerta';
  const ordered=[...hits,...rows.filter(x=>!x.flag)].slice(0,5);
  switch(k){
  case 0:{
   const g=group('p',products).sort((a,b)=>count(b[1])-count(a[1]));
   heads=['Produto','Documentos','Divergências','Classificação','Evidência'];
   body=g.map(([n,r])=>[n,r.length,count(r),r.filter(x=>x.flag&&x.kind==='Classificação').length,example(r)]);
   graph=g.map(([n,r])=>[n,count(r)]);ref=g[0][1].find(x=>x.flag)||first;
   idea=g[0][0]+' reúne '+count(g[0][1])+' alerta(s) no recorte.';tip='Compare a versão do cadastro, o código fiscal e a operação antes de corrigir o item.';break}
  case 1:{
   const g=group('u',units).sort((a,b)=>rate(b[1])-rate(a[1]));
   heads=['Filial','Documentos','Divergências','Taxa relativa','Prioridade'];
   body=g.map(([n,r])=>[n,r.length,count(r),share(r),count(r)?(rate(r)===rate(g[0][1])?'Revisar primeiro':'Acompanhar'):'Sem alerta']);
   graph=g.map(([n,r])=>[n,rate(r)]);unitText='%';caption='Divergências por documento';
   ref=g[0][1].find(x=>x.flag)||first;
   idea=g[0][0]+' · '+share(g[0][1])+' dos documentos com alerta.';tip='A prioridade usa alertas divididos pelos documentos da própria filial. Compare também o tamanho da amostra. A taxa não mede perda financeira.';break}
  case 2:{
   const g=group('s',vendors).sort((a,b)=>count(b[1])-count(a[1]));
   heads=['Fornecedor','Meses com alerta','Ocorrências','Tipos','Documento'];
   body=g.map(([n,r])=>[n,new Set(r.filter(x=>x.flag).map(x=>x.m)).size,count(r),[...new Set(r.filter(x=>x.flag).map(x=>x.kind))].join(', ')||'—',example(r)]);
   graph=g.map(([n,r])=>[n,count(r)]);idea=g[0][0]+' · '+body[0][1]+' mês(es) com ocorrência.';tip='Confira se o mesmo tipo de inconsistência volta a aparecer, separando reenvios de documentos distintos.';ref=g[0][1].find(x=>x.flag)||first;break}
  case 3:{
   heads=['Hipótese','Receita','Custo','Tributos','Margem','Margem relativa'];
   body=[['Antes',100,60,12],['Depois',104,62,15]].map(([n,r,c,t])=>[n,val(r*rows.length),val(c*rows.length),val(t*rows.length),val((r-c-t)*rows.length),fmt(100*(r-c-t)/r)+'%']);
   graph=[['Antes',28*rows.length],['Depois',27*rows.length]];caption='Margem simulada';unitText=' UM';
   idea='A receita sobe, mas a margem unitária cai de 28 para 27 UM.';tip='Cesta hipotética de uma unidade por documento. Margem = receita menos custo e tributos. Os valores são premissas livres, sem alíquotas legais ou previsão de efeito da reforma.';break}
  case 4:{
   heads=['Produto','Destaque nos documentos','Sob conferência','Evidência'];
   body=group('p',products).map(([n,r])=>[n,val(sum(r,x=>x.amount)*.1),val(sum(r,x=>x.flag?x.amount*.1:0)),example(r)]);
   graph=[['Destaque',amount*.1],['Revisar',review*.1]];unitText=' UM';caption='Créditos potenciais';
   idea=val(review*.1)+' exigem conferência dentro de '+val(amount*.1)+' em destaques fictícios.';tip='A parcela em revisão está incluída no total. Validar documento idôneo, operação, regime, vigência e escrituração. Nenhum crédito é considerado recuperado.';break}
  case 5:{
   let g=months.slice(start).map((m,i)=>[m+(i+start<10?'/25':'/26'),rows.filter(x=>x.m===i+start)]);
   heads=['Competência','Documentos','Alertas','Taxa relativa'];body=g.map(([m,r])=>[m,r.length,count(r),r.length?share(r):'Sem base']);
   graph=g.map(([m,r])=>[m,rate(r)]);caption='Evolução mensal';unitText='%';
   const top=g.filter(x=>x[1].length).sort((a,b)=>rate(b[1])-rate(a[1]))[0];
   idea='Maior taxa observada em '+top[0]+' · '+share(top[1])+'.';tip='Observe mudanças no volume e na composição das compras antes de atribuir a variação a risco. Meses sem base não permitem estimar uma taxa.';break}
  case 6:case 8:{
   const mapping=k===8;
   heads=mapping?['Documento','Produto','Operação','Cadastro','Nota','Contexto']:['Documento','Operação','Parâmetro ERP','Regra de conferência','Indício'];
   body=ordered.map(x=>mapping?[x.ref,products[x.p],x.op,'Classe '+(x.p+1),'Classe '+(x.flag&&x.kind==='Classificação'?x.p+2:x.p+1),x.flag?x.kind:'Coerente']:[x.ref,x.op,x.flag?x.kind:'Perfil',x.flag?['Comparar códigos','Conferir edição','Validar vigência'][['Classificação','Leiaute','Parâmetro'].indexOf(x.kind)]:'Conferir cadastro',x.flag?'Revisar':'Sem alerta']);
   graph=['Classificação','Leiaute','Parâmetro'].map(n=>[n,hits.filter(x=>x.kind===n).length]);
   idea=mapping?graph[0][1]+' documento(s) com possível diferença de classe.':hits.length+' registro(s) exigem revisão na origem.';
   tip=mapping?'As classes são simbólicas. Verifique a finalidade do item e a classificação na data da operação.':'Confronte a versão da regra com a vigência do parâmetro e o documento emitido. Nenhuma configuração foi alterada.';break}
  case 7:{
   heads=['Documento','Nota','Escrituração','Lançamento','Pagamento','Diferença'];
   body=ordered.map(x=>[x.ref,val(x.amount),val(x.amount),val(x.amount),val(x.amount-(x.flag?8:0)),val(x.flag?8:0)]);
   graph=[['Notas',amount],['Pagamentos',amount-8*hits.length]];caption='Valores no período';unitText=' UM';
   idea=val(8*hits.length)+' de diferença entre documentos e pagamentos.';tip='Exemplo com uma baixa parcial de 8 UM por alerta. Conferir datas de liquidação, retenções e competência antes de ajustar o saldo.';break}
  case 9:{
   heads=['Cenário','Recebido','Pago','Tributos','Saldo em 30 dias'];
   body=[['Receber em 15 dias',100,60,12],['Parte em 45 dias',80,60,15]].map(([n,r,p,t])=>[n,val(r*rows.length),val(p*rows.length),val(t*rows.length),val((r-p-t)*rows.length)]);
   graph=[['Prazo curto',28*rows.length],['Prazo longo',5*rows.length]];caption='Caixa em 30 dias';unitText=' UM';
   idea='O recebimento parcial e a mudança tributária reduzem o saldo em '+val(23*rows.length)+'.';tip='Saldo inicial zero. Para cada documento, venda de 100 UM e pagamento de 60 UM no mês. No cenário longo, 20 UM entram após o fechamento. Tributos de 12 e 15 UM são hipóteses.';break}
  }
  const max=Math.max(1,...graph.map(r=>r[1]));
  const chart=graph.map(([n,v])=>'<div class="meter"><span>'+n+'</span><meter min="0" max="'+max+'" value="'+v+'" aria-label="'+n+'"></meter><strong>'+fmt(v)+unitText+'</strong></div>').join('');
  result.innerHTML='<div class="scope">'+company.value+' · '+unit.value+' · '+period.value+' até fev/26 · '+prod.value+' · '+supp.value+'</div><div class="numbers">'+[['Documentos',rows.length],['Com divergência',hits.length],['Taxa relativa',share(rows)]].map(([n,v])=>'<div>'+n+'<strong>'+v+'</strong></div>').join('')+'</div><div class="analysis"><div><h3>'+caption+'</h3>'+chart+'</div><aside><small>Leitura do recorte</small><h3>'+idea+'</h3><p>'+tip+'</p></aside></div>'+tab(heads,body)+'<small>'+(k===6||k===7||k===8?'Amostra de até cinco documentos. ':'')+'UM = unidade monetária fictícia. Dados sintéticos do mesmo grupo autorizado.</small><details class="row"><summary>Detalhar evidência · '+ref.ref+'</summary><p>'+company.value+' / '+units[ref.u]+' / '+months[ref.m]+(ref.m<10?'/2025':'/2026')+' · '+products[ref.p]+' · '+vendors[ref.s]+'</p><p>'+ref.op+' · '+(ref.flag?ref.kind+' a revisar':'Sem alerta no exemplo')+'. Confira o documento, seu registro na origem e a regra válida no período com o responsável fiscal. Os cenários financeiros usam hipóteses independentes da nota.</p></details>';
 }
 all('.topics button').forEach((b,i)=>b.onclick=()=>{q.selectedIndex=i;draw()});
 sel.forEach(s=>s.onchange=draw);
 one('#reset').onclick=()=>{sel.slice(0,5).forEach(s=>s.selectedIndex=0);draw()};
 if(location.hash==='#filiais')q.selectedIndex=1;
 draw();
}
