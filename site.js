const records=[["Portfolio snapshot · July 20, 2026","/portfolio/archive/2026-07-20/","Historical stock weights and thesis notes"],["Bitcoin has lost some of its shine \u2014 for now", "/articles/bitcoin-thesis-change/", "Edge Investing explains why its near-term Bitcoin thesis has changed, why Strategy's small BTC sale matters symbolically, and where capital may have clearer paths today. BTC Thesis change"], ["Your fantasy football skills can help you pick stocks", "/articles/fantasy-football-stocks/", "A beginner-friendly Edge Investing essay on using fantasy football skills to understand stock picking, risk, sleepers, rankings, and portfolio construction. Essay Investing"], ["Articles", "/articles/", "Edge Investing essays and investor mindset articles for serious retail investors. "], ["Home", "/", "Edge Investing publishes plain-English research for serious retail investors who want to know why they own what they own. "], ["Portfolio snapshot \u00b7 May 14, 2026", "/portfolio/archive/2026-05-14/", "A snapshot of the Edge Investing portfolio: weights, themes and thesis notes. "], ["Portfolio snapshot \u00b7 May 19, 2026", "/portfolio/archive/2026-05-19/", "A dated public snapshot of the Edge Investing portfolio: approximate weights, themes, thesis notes, and portfolio change history. "], ["Portfolio Archive", "/portfolio/archive/", "Archived Edge Investing portfolio snapshots and change history. "], ["Current Portfolio", "/portfolio/", "A dated public snapshot of the Edge Investing portfolio: approximate weights, themes, thesis notes, and portfolio change history. "], ["Edge Portfolio", "/portfolio-os/", "Edge Portfolio is a private portfolio operating system for self-directed investors. Track what you own, why you own it, whether decisions are working, and what to review next. "], ["AI infrastructure dashboard", "/research/ai/dashboard/", "The Edge AI Infrastructure Dashboard tracks the physical and economic bottlenecks behind AI. AI Research board"], ["AI Alpha Leaderboard", "/research/ai/", "The Edge AI Alpha Leaderboard ranks AI-relevant public companies by signal, asymmetry, and durability. AI Research board"], ["AI agents need a control tower", "/research/ai-agent-control-tower/", "An Edge Investing thesis article on why enterprise AI agents may need a central control tower, and how ServiceNow, Microsoft, Salesforce, Okta, Datadog, and cybersecurity platforms could benefit. NOW Research brief"], ["Galaxy Digital", "/research/galaxy/", "The Edge investor primer on Galaxy Digital, GLXY, tokenization, institutional crypto infrastructure, Helios, and AI/data-center infrastructure optionality. GLXY Stock primer"], ["Research library", "/research/", "The Edge research library: stock primers, thesis updates, bull/bear breakdowns, valuation snapshots, and research boards for serious retail investors. "], ["Maple Finance", "/research/maple/", "A plain English Edge Investing primer on Maple Finance, SYRUP, and the high risk bet on capital markets moving on chain. SYRUP Crypto primer"], ["Qualcomm", "/research/qcom/", "A plain-English Edge Investing primer on Qualcomm, QCOM, and the edge AI opportunity. QCOM Stock primer"], ["Investment philosophy", "/research/thesis/", "The Edge investment philosophy: concentration, structural shifts, control points, value capture, and thesis discipline. "]];
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s))
const closeMenus=()=>{
  $$('.drop').forEach(el=>el.open=false)
  $('.hamb').setAttribute('aria-expanded','false')
  $('#mainnav').classList.remove('shown')
}
$('.hamb').onclick=e=>{
 const open=$('#mainnav').classList.toggle('shown')
 e.currentTarget.setAttribute('aria-expanded',open)
}
$$('.drop').forEach(el=>el.addEventListener('toggle',()=>{
 if(el.open) $$('.drop').forEach(o=>{if(o!==el)o.open=false})
}))
document.addEventListener('click',e=>{
 if(!e.target.closest('.mast')||e.target.closest('a'))closeMenus()
})
document.addEventListener('focusin',e=>{if(!e.target.closest('.mast'))closeMenus()})
const modal=$('#finder'),field=modal.querySelector('input'),list=$('.matches')
function renderResults(){
 const q=field.value.trim().toLowerCase()
 list.replaceChildren()
 records.filter(row=>q.split(/\s+/).every(w=>row.join(' ').toLowerCase().includes(w))).sort((a,b)=>Number(b[0].toLowerCase().includes(q))-Number(a[0].toLowerCase().includes(q))).forEach(([name,url])=>{
 const a=document.createElement('a');a.href=url;a.textContent=name;list.append(a)
 })
 if(!list.childElementCount)list.textContent='No matches. Try another topic or ticker.'
}
function search(){closeMenus();field.value='';renderResults();modal.showModal();field.focus();list.scrollTop=0}
$('.search-open').onclick=search
field.oninput=renderResults
$('.query button').onclick=()=>modal.close()
modal.onclick=e=>{if(e.target===modal||e.target.closest('a'))modal.close()}
document.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();modal.open?modal.close():search()}
 if(e.key==='Escape')closeMenus()
 if(e.target===field&&e.key==='Enter')list.querySelector('a')?.click()
})
function filter(){
 let k=location.hash.slice(1)
 if(!$$('[data-filter]').some(b=>b.dataset.filter===k)) k='all'
 $$('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.filter===k))
 $$('[data-groups]').forEach(a=>a.hidden=!(k==='all'||a.dataset.groups.split(' ').includes(k)))
}
if($('.filters')){
 $$('[data-filter]').forEach(b=>b.onclick=()=>{history.pushState(null,'','#'+b.dataset.filter);filter()})
 window.addEventListener('hashchange',filter);filter()
}
