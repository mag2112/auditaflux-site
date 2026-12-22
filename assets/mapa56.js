(()=>{
const get=s=>document.querySelector(s),map=get('.flow56'),dlg=get('#big56');
const answers=[get('.ask56 p').textContent,'Dados empresariais · A comparação entre receitas e custos por produto usa a mesma competência e as mesmas unidades de medida.','Dados empresariais · Compare receitas e despesas das filiais às quais sua equipe tem acesso.','Cérebro Tributário · A consulta considera a fonte oficial, a data da operação e a vigência da regra para revisão profissional.','Dois fluxos · O confronto entre documentos autorizados e regras aplicáveis aponta oportunidades para revisão, sem garantia de recuperação.'];
document.querySelectorAll('[data-route]').forEach((b,i,buttons)=>b.onclick=()=>{
buttons.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
map.dataset.via=b.dataset.route;get('.ask56 p').textContent=answers[i]});
get('#zoom56').onclick=()=>{dlg.append(map);dlg.showModal()};
get('#close56').onclick=()=>dlg.close();
dlg.addEventListener('close',()=>get('#home56').append(map));
map.addEventListener('click',e=>{if(dlg.open&&e.target.closest('a'))dlg.close()});
})();
