/* Outils du « cahier des finaux » (ton fichier Mes finaux A26), intégrés au QG des Finaux.
   Code repris tel quel ; seuls changent : pas de routeur propre (le QG s'en charge), les points vont aussi au QG,
   la progression est sauvegardée dans ton compte. */
(function(){
const HAS_AI=!!(window.claude&&window.claude.use);
function askGroup(ctx){try{if(window.QGcx&&QGcx.askGroup)QGcx.askGroup(ctx)}catch(e){console.error(e)}}
function voiceTier(v){const n=(v&&v.name)||'';if(/natural|neural/i.test(n))return 0;if(/online|premium|enhanced|améliorée|amelioree|siri/i.test(n))return 1;if(/google/i.test(n))return 1.5;if(/amélie|amelie|thomas|audrey|aurélie|marie/i.test(n))return 1.8;return 3}
function voiceTipHTML(){try{const best=(TTS.webVoices||[])[0];const t=best?voiceTier(best):3;if(t===0)return '<p class="note">Voix naturelle trouvée sur cet appareil : elle est choisie automatiquement.</p>';
  const ua=navigator.userAgent||'';const ios=/iPhone|iPad|Macintosh/.test(ua)&&!/Windows/.test(ua);const android=/Android/.test(ua);
  return '<p class="note voice-tip"><b>Pour une voix vraiment naturelle :</b> '+(ios?'Réglages › Accessibilité › Contenu énoncé › Voix › Français : télécharge « Amélie (améliorée) » ou « Thomas (améliorée) », puis recharge le site.':android?'installe ou mets à jour « Services de reconnaissance et de synthèse vocales de Google » et télécharge la voix française haute qualité.':'ouvre le site dans <b>Microsoft Edge</b> : il propose gratuitement des voix naturelles (Denise, Henri, Vivienne, Remy…), choisies automatiquement ici.')+'</p>'}catch(e){return ''}}
function cxHost(){let h=document.getElementById('cxhost');if(!h){h=document.createElement('div');h.className='cx';h.id='cxhost';document.body.appendChild(h)}return h}
/* ===== Noyau : utilitaires, stockage, capacités Claude, rendu Markdown + KaTeX, synthèse vocale ===== */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const pad=n=>String(n).padStart(2,'0');
/* toast(message, durée, [libellé, action]) : un bouton optionnel (ex. « Annuler ») */
function toast(msg,ms=2600,act){const t=$('#toast');t.textContent=msg;if(act){const b=document.createElement('button');b.type='button';b.textContent=act[0];b.onclick=()=>{t.classList.remove('show');act[1]()};t.append(b);ms=Math.max(ms,6000)}t.classList.add('show');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('show'),ms)}
function modal(html,wide){const m=$('#modal');const mc=$('.modal-card',m);if(mc)mc.classList.toggle('wide',!!wide);$('#modalBody').innerHTML=html;m.hidden=false;m.onclick=e=>{if(e.target===m||e.target.closest('[data-close]'))m.hidden=true};const f=$('#modalBody [autofocus]')||$('#modalBody input,#modalBody select,#modalBody button');if(f)setTimeout(()=>f.focus(),30);return $('#modalBody')}
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function todayISO(d=new Date()){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
function parseISO(s){const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)}
const JOURS=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
const MOIS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
function frDate(d,long=true){return (long?JOURS[d.getDay()]+' ':'')+d.getDate()+' '+MOIS[d.getMonth()]}

/* ---------- matières (lignes) ---------- */
const UES=[
 {id:'mt1d',code:'MT1D',name:'Mathématiques — Algèbre et analyse',who:'Cours d’A. Flesch et K. Mauffrey',content:true,
  exam:{date:'2027-01-11',start:'14:00',end:'16:00',room:'A103 (I102 si tu es inscrit en MT1A)',label:'Examen final (2 h)'},
  links:[['Calendrier de l’Avent MT1 : une énigme par jour','https://cours.alexisfles.ch/calendrier/mt1/'],['Site du cours MT1 (annales, visualisations)','https://cours.alexisfles.ch/mt1/'],['Automatismes en ligne (kutsum)','https://app.kutsum.org']]},
 {id:'ps1b',code:'PS1B',name:'Initiation à l’électricité',who:'Diaporamas PS1A & PS1B',content:true,
  exam:{date:'2027-01-12',start:'08:00',end:'09:30',room:'A101 + A201-202-203 + A219 + I102',label:'Examen final (1 h 30)'}},
 {id:'pm1b',code:'PM1B',name:'Outils mathématiques de base pour l’ingénieur (application en physique)',who:'Polycopiés de G. Bertrand',content:true,
  exam:{date:'2027-01-04',start:'',end:'',room:'',label:'CC4-EV2 en présentiel (60 min)'},
  extra:[{date:'2026-12-16',label:'CC4-EV1 sur Moodle (60 min)',prep:{sub:'60 min sur Moodle, tous documents autorisés · AAp10 (erreurs, incertitudes) et AAp11 (mécanique)',links:[['#pm1b-p10b','Station 10b : incertitudes'],['#pm1b-p11','Station 11 : mécanique'],['#pm1b-p10a','Station 10a : dimensions et chiffres significatifs']],pdf:[['pm1-cc',94,'CC4 2022 corrigé'],['pm1-cc',98,'CC4 2024 corrigé'],['pm1-poly2',29,'Formulaire d’incertitudes']]}}],planOrder:['p10b','p11','p10a','a1','a3','a4','a5','a6','p7','p8'],planFirst:3,
  links:[['Moodle PM1','https://moodle.utbm.fr/course/view.php?id=2319']]},
 {id:'ge00',code:'GE00',name:'Cours non fourni',who:'Ajoute ton support pour remplir cette ligne',content:false,
  exam:{date:'2027-01-12',start:'13:00',end:'13:45',room:'A103 + A201-202-203 + A219 + I102',label:'Examen final (45 min)'}},
 {id:'cm1b',code:'CM1B',name:'Cours non fourni',who:'Ajoute ton support pour remplir cette ligne',content:false,
  exam:{date:'2027-01-13',start:'10:30',end:'12:00',room:'A103 + A201-202-203',label:'Examen final (1 h 30)'}},
 {id:'if1b',code:'IF1B',name:'Informatique : Excel et VBA',who:'Partiel B sur machine · vendredi 8 janvier (horaire à confirmer)',content:true,
  exam:{date:'2027-01-08',start:'',end:'',room:'',label:'Partiel B (vendredi 8 janvier, horaire à confirmer)'}}
];
const UE=id=>UES.find(u=>u.id===id);
const TABS=[['rappels','Rappels'],['cours','Cours'],['audio','Audio'],['video','Vidéo'],['flash','Flashcards'],['quiz','Quiz'],['exos','Exercices'],['annales','Annales & CC']];
const CH_TABS=[...TABS,['poly','Polycopié']];
function chTabs(u){return u&&u.id==='if1b'?[...TABS.slice(0,2),['atelier','Atelier'],...TABS.slice(2),['poly','Polycopié']]:CH_TABS}

/* ---------- stockage local + synchronisation db ---------- */
const KEY='finaux-a26-v1';
const Store={
  s:{t:0,prog:{},exo:{},quiz:{},flash:{},timer:{},tts:{},plan:{},exams:{},chat:[]},
  load(){try{const r=localStorage.getItem(KEY);if(r)Object.assign(this.s,JSON.parse(r))}catch(e){}},
  save(sync=true){this.s.t=Date.now();try{localStorage.setItem(KEY,JSON.stringify(this.s))}catch(e){}if(sync)this.queue();try{if(window.QGcx&&QGcx.onSave)QGcx.onSave(this.s)}catch(e){}},
  get(k,d){return this.s[k]??d},
  set(k,v){this.s[k]=v;this.save()},
  mark(path,val=true){this.s.prog[path]=val;this.save()},
  is(path){return !!this.s.prog[path]},
  _h:0,doc:null,ready:false,busy:false,again:false,
  queue(){if(!this.doc||!this.ready)return;clearTimeout(this._h);this._h=setTimeout(()=>this.push(),3500)},
  async push(){
    if(!this.doc||!this.ready)return;
    if(this.busy){this.again=true;return}
    this.busy=true;
    try{const copy={...this.s,chat:[]};await this.doc.set({json:JSON.stringify(copy),t:this.s.t||0})}catch(e){}
    this.busy=false;if(this.again){this.again=false;this.queue()}
  },
  async connect(){
    try{
      const db=await cap('db'),user=await cap('user');
      if(!db||!user)return;
      const id=await user.id();if(!id)return;
      const doc=db.collection('data/users/'+id).doc('state');
      let tm;const timeout=new Promise(res=>{tm=setTimeout(()=>res('timeout'),10000)});
      const snap=await Promise.race([doc.get(),timeout]);clearTimeout(tm);
      // pas de réponse fiable (délai, cache) : on n’écrit rien, la progression reste dans ce navigateur
      if(!snap||snap==='timeout'||(snap.metadata&&snap.metadata.fromCache))return;
      this.doc=doc;
      const d=snap.exists?snap.data():null;
      if(d&&typeof d.json==='string'&&(d.t||0)>(this.s.t||0)){
        const chat=this.s.chat;Object.assign(this.s,JSON.parse(d.json));this.s.chat=chat;
        try{localStorage.setItem(KEY,JSON.stringify(this.s))}catch(e){}
        this.ready=true;route(true);toast('Progression synchronisée');
      }else{
        this.ready=true;
        if((this.s.t||0)>((d&&d.t)||0))this.queue();
      }
    }catch(e){}
  }
};
Store.load();

/* ---------- capacités de la page (Claude) ---------- */
const CAP={};
async function cap(name){
  if(name in CAP)return CAP[name];
  try{CAP[name]=(window.claude&&window.claude.use)?await window.claude.use(name):null}catch(e){CAP[name]=null}
  return CAP[name];
}

/* ---------- KaTeX + Markdown ---------- */
const MACROS={'\\R':'\\mathbb{R}','\\C':'\\mathbb{C}','\\N':'\\mathbb{N}','\\Z':'\\mathbb{Z}','\\Q':'\\mathbb{Q}','\\K':'\\mathbb{K}','\\U':'\\mathbb{U}','\\dd':'\\mathrm{d}','\\llb':'\\llbracket','\\rrb':'\\rrbracket','\\vv':'\\overrightarrow{#1}','\\ssi':'\\Longleftrightarrow','\\impl':'\\Longrightarrow'};
/* Consigne : une division s’écrit avec un trait de fraction (terme au-dessus, terme en dessous), jamais avec une barre oblique.
   On convertit a/b en \frac{a}{b} dans les formules, sauf les unités écrites en texte (m/s), le symbole « parallèle » R_1/\!/R_2,
   les indices du type F_{A/B} et les ensembles quotients. */
const FRAC_CMD='(?:alpha|beta|gamma|delta|epsilon|varepsilon|zeta|eta|theta|vartheta|iota|kappa|lambda|mu|nu|xi|pi|rho|sigma|tau|upsilon|phi|varphi|chi|psi|omega|Gamma|Delta|Theta|Lambda|Xi|Pi|Sigma|Phi|Psi|Omega|ell|hbar|partial|sqrt|vec|overrightarrow|overline|bar|dot|ddot|hat|tilde|infty)(?![a-zA-Z])';
const FRAC_F='(?:\\\\'+FRAC_CMD+'(?:\\[[^\\]]*\\])?(?:\\{[^{}]*\\})* ?|\\d+(?:\\.\\d+)?|[a-zA-Z]|\\([^()]*\\))(?:_\\{[^{}]*\\}|_[a-zA-Z0-9])?(?:\\^\\{[^{}]*\\}|\\^[a-zA-Z0-9])?';
let FRAC_RE=null;try{FRAC_RE=new RegExp('(^|[^\\\\a-zA-Z])((?:'+FRAC_F+')+)/((?:'+FRAC_F+')+)','g')}catch(e){}
function fracify(s){
  if(!FRAC_RE||s.indexOf('/')<0)return s;
  const s0=s;
  try{
    const keep=[];const hold=m=>{keep.push(m);return '\u0003'+(keep.length-1)+'\u0003'};
    s=s.replace(/\\(?:text|textrm|mathrm|operatorname|textbf|mbox)\s*\{[^{}]*\}/g,hold).replace(/\/\s*\\!\s*\/|\/\//g,hold).replace(/_\{[^{}]*\/[^{}]*\}/g,hold);
    const un=x=>x.trim().replace(/^\(([^()]*)\)$/,'$1');
    s=s.replace(FRAC_RE,(m,p,a,b)=>p+'\\frac{'+un(a)+'}{'+un(b)+'}');
    return s.replace(/\u0003(\d+)\u0003/g,(m,i)=>keep[+i]);
  }catch(e){return s0}
}
function tex(s,display){
  if(!window.katex)return '<code>'+esc(s)+'</code>';
  s=fracify(String(s));
  try{return katex.renderToString(s,{displayMode:display,throwOnError:false,strict:'ignore',macros:{...MACROS}})}catch(e){return '<code>'+esc(s)+'</code>'}
}
const LABELS={def:'Définition',thm:'Théorème',prop:'Proposition',cor:'Corollaire',rem:'Remarque',ex:'Exemple',method:'Méthode',warn:'Attention',tip:'À retenir',fiche:'Fiche',demo:'Démonstration',law:'Loi',form:'Formule'};
function inline(s){
  s=s.replace(/<(?![a-zA-Z\/!])/g,'&lt;');
  s=s.replace(/`([^`]+)`/g,(m,c)=>'<code>'+c+'</code>');
  s=s.replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>');
  s=s.replace(/(^|[^\w*])\*([^*\s][^*]*?)\*(?!\w)/g,'$1<i>$2</i>');
  s=s.replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>');
  s=s.replace(/\[([^\]]+)\]\((#[\w-]+)\)/g,'<a href="$2">$1</a>');
  s=s.replace(/ {2}$/,'<br>');
  return s;
}
function mdList(lines,i){
  const items=[];
  while(i<lines.length){
    const m=lines[i].match(/^(\s*)([-*]|\d+[.)])\s+(.*)$/);
    if(m){items.push({ind:m[1].length,ord:/\d/.test(m[2]),num:parseInt(m[2],10)||1,txt:m[3]});i++;continue}
    if(items.length&&/^\s{2,}\S/.test(lines[i])){items[items.length-1].txt+=' '+lines[i].trim();i++;continue}
    break;
  }
  const base=items[0].ind;let html='',stack=[];
  for(const it of items){
    let lvl=it.ind-base>=4?2:it.ind-base>=2?1:0;
    lvl=Math.min(lvl,stack.length);
    while(stack.length>lvl+1)html+='</li></'+stack.pop()+'>';
    if(stack.length<lvl+1){const t=it.ord?'ol':'ul';html+='<'+t+(it.ord&&it.num>1?' start="'+it.num+'"':'')+'><li>'+inline(it.txt);stack.push(t)}
    else html+='</li><li>'+inline(it.txt);
  }
  while(stack.length)html+='</li></'+stack.pop()+'>';
  return [html,i];
}
function mdBlocks(lines){
  let out='',i=0,para=[];
  const flush=()=>{if(para.length){out+='<p>'+inline(para.join(' ').replace(/\s+<br>/g,'<br>'))+'</p>';para=[]}};
  while(i<lines.length){
    const L=lines[i],T=L.trim();
    if(T.startsWith('```')){flush();const lang=T.slice(3).trim();const buf=[];i++;while(i<lines.length&&!lines[i].trim().startsWith('```')){buf.push(lines[i]);i++}i++;
      if(lang==='circuit')out+=drawCircuit(buf.join('\n'));else if(lang==='plot')out+=drawPlot(buf.join('\n'));else if(lang==='svg')out+='<div class="fig">'+buf.join('\n')+'</div>';else out+='<pre class="code"><button class="cpy" type="button" aria-label="Copier le code" title="Copier">'+ic('copy')+'</button><code>'+esc(buf.join('\n'))+'</code></pre>';continue}
    let m=T.match(/^:::(\w+)\s*(.*)$/);
    if(m&&m[1]){flush();const type=m[1],title=m[2];let depth=1;const buf=[];i++;
      while(i<lines.length){const t=lines[i].trim();if(/^:::\w+/.test(t))depth++;else if(t===':::'){depth--;if(depth===0)break}buf.push(lines[i]);i++}i++;
      if(type==='demo')out+='<details class="demo"><summary>'+(title?inline(title):'Démonstration')+'</summary>'+mdBlocks(buf)+'</details>';
      else out+='<div class="blk '+type+'" data-blk><div class="bt"><span class="k">'+(LABELS[type]||type)+'</span>'+(title?'<span>'+inline(title)+'</span>':'')+'</div>'+mdBlocks(buf)+'</div>';
      continue}
    if((m=T.match(/^!\[([^\]]*)\]\((img\/[\w\-\/]+\.(?:webp|png|jpe?g|svg))\)$/))){flush();const alt=m[1].replace(/\u0001\d+\u0001/g,'…');out+='<figure class="mfig"><button class="mfig-b" type="button" data-zoom="'+esc(m[2])+'" aria-label="Agrandir la figure"><img src="'+esc(m[2])+'" alt="'+esc(alt)+'" loading="lazy" decoding="async"></button>'+(m[1]?'<figcaption>'+inline(m[1])+'</figcaption>':'')+'</figure>';i++;continue}
    if((m=T.match(/^(#{1,4})\s+(.*)$/))){flush();const n=Math.min(4,m[1].length+1);out+='<h'+n+'>'+inline(m[2])+'</h'+n+'>';i++;continue}
    if(T.startsWith('|')){flush();const rows=[];while(i<lines.length&&lines[i].trim().startsWith('|')){rows.push(lines[i].trim());i++}
      const cells=rows.map(r=>r.replace(/^\||\|$/g,'').split('|').map(c=>c.trim())).filter(r=>!r.every(c=>/^:?-{2,}:?$/.test(c)));
      out+='<div class="tw"><table><thead><tr>'+cells[0].map(c=>'<th>'+inline(c)+'</th>').join('')+'</tr></thead><tbody>'+cells.slice(1).map(r=>'<tr>'+r.map(c=>'<td>'+inline(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';continue}
    if(/^(\s*)([-*]|\d+[.)])\s+/.test(L)&&!/^\s*-{3,}\s*$/.test(L)){flush();const [h,j]=mdList(lines,i);out+=h;i=j;continue}
    if(T.startsWith('> ')){flush();const buf=[];while(i<lines.length&&lines[i].trim().startsWith('>')){buf.push(lines[i].trim().replace(/^>\s?/,''));i++}out+='<blockquote>'+mdBlocks(buf)+'</blockquote>';continue}
    if(/^-{3,}$/.test(T)){flush();out+='<hr>';i++;continue}
    if(!T){flush();i++;continue}
    para.push(L.replace(/^\s+/,'').replace(/\s+$/,m2=>m2.length>=2?'  ':''));i++;
    if(/ {2}$/.test(L)){para[para.length-1]=para[para.length-1].replace(/\s+$/,'')+'<br>'}
  }
  flush();return out;
}
function md(src){
  if(!src)return '';
  const M=[];
  let s=String(src).replace(/\\\$/g,'\u0002');
  s=s.replace(/\$\$([\s\S]+?)\$\$/g,(m,t)=>{M.push([t,true]);return '\u0001'+(M.length-1)+'\u0001'});
  s=s.replace(/\$([^$\n]+?)\$/g,(m,t)=>{M.push([t,false]);return '\u0001'+(M.length-1)+'\u0001'});
  let html=mdBlocks(s.split('\n'));
  html=html.replace(/\u0001(\d+)\u0001/g,(m,i)=>tex(M[i][0],M[i][1])).replace(/\u0002/g,'$');
  return html;
}

/* ---------- LaTeX → français parlé ---------- */
const GREEK={alpha:'alpha',beta:'bêta',gamma:'gamma',delta:'delta',Delta:'delta',epsilon:'epsilon',varepsilon:'epsilon',theta:'thêta',lambda:'lambda',mu:'mu',pi:'pi',rho:'rhô',sigma:'sigma',tau:'tau',varphi:'phi',phi:'phi',Phi:'phi',omega:'oméga',Omega:'ohms',psi:'psi',xi:'xi',eta:'êta',chi:'khi',nu:'nu',kappa:'kappa',zeta:'dzêta'};
const CMD={forall:'pour tout',exists:'il existe',in:'appartient à',notin:'n’appartient pas à',subset:'est inclus dans',subseteq:'est inclus dans',cup:'union',cap:'inter',emptyset:'l’ensemble vide',varnothing:'l’ensemble vide',
 Rightarrow:'implique',Longrightarrow:'implique',implies:'implique',impl:'implique',Leftrightarrow:'équivaut à',Longleftrightarrow:'équivaut à',iff:'équivaut à',ssi:'équivaut à',Leftarrow:'est impliqué par',
 leq:'inférieur ou égal à',le:'inférieur ou égal à',leqslant:'inférieur ou égal à',geq:'supérieur ou égal à',ge:'supérieur ou égal à',geqslant:'supérieur ou égal à',neq:'différent de',ne:'différent de',approx:'environ égal à',simeq:'environ égal à',sim:'équivalent à',equiv:'congru à',ll:'très petit devant',gg:'très grand devant',
 times:'fois',cdot:'fois',pm:'plus ou moins',mp:'moins ou plus',div:'divisé par',infty:'l’infini',to:'tend vers',mapsto:'qui à associe',longmapsto:'qui à associe',circ:'rond',ldots:'…',dots:'…',cdots:'…',quad:',',qquad:',',
 sin:'sinus',cos:'cosinus',tan:'tangente',ln:'logarithme népérien de',log:'logarithme de',exp:'exponentielle de',arcsin:'arc sinus',arccos:'arc cosinus',arctan:'arc tangente',lim:'limite',max:'maximum',min:'minimum',deg:'degré de',arg:'argument de',
 R:'R',C:'C',N:'N',Z:'Z',Q:'Q',K:'K',U:'U',partial:'d rond',nabla:'nabla',perp:'orthogonal à',parallel:'parallèle à',wedge:'vectoriel',land:'et',lor:'ou',neg:'non',prime:'prime',degree:'degrés',star:'étoile',ast:'étoile',vert:'',mid:'divise',
 Re:'partie réelle de',Im:'partie imaginaire de',llbracket:'',rrbracket:'',llb:'',rrb:'',lfloor:'partie entière de',rfloor:'',langle:'',rangle:'',dd:'d'};
function texToFr(s){
  let i=0;
  const peek=()=>s[i];
  function group(){ // lit un argument {…} ou un symbole
    while(s[i]===' ')i++;
    if(s[i]==='{'){let d=1,j=i+1;while(j<s.length&&d){if(s[j]==='{')d++;else if(s[j]==='}')d--;j++}const inner=s.slice(i+1,j-1);i=j;return inner}
    if(s[i]==='\\'){let j=i+1;while(j<s.length&&/[a-zA-Z]/.test(s[j]))j++;if(j===i+1)j++;const c=s.slice(i,j);i=j;return c}
    const c=s[i];i++;return c??'';
  }
  const conv=t=>texToFr(t);
  let out=[];
  while(i<s.length){
    const c=s[i];
    if(c==='\\'){
      let j=i+1;while(j<s.length&&/[a-zA-Z]/.test(s[j]))j++;
      const name=s.slice(i+1,j)||s[i+1];i=j===i+1?i+2:j;
      if(name==='frac'||name==='dfrac'||name==='tfrac'){const a=group(),b=group();const A=conv(a),B=conv(b);out.push((a.length>3?'le quotient de '+A+' par '+B:A+' sur '+B));continue}
      if(name==='sqrt'){let n='';if(s[i]==='['){const k=s.indexOf(']',i);n=s.slice(i+1,k);i=k+1}const a=group();out.push(n?('racine '+(n==='3'?'cubique':n+'-ième')+' de '+conv(a)):'racine carrée de '+conv(a));continue}
      if(name==='binom'){const a=group(),b=group();out.push(conv(b)+' parmi '+conv(a));continue}
      if(['text','mathrm','textrm','mathit','operatorname','textbf','mathbf','boldsymbol'].includes(name)){out.push(conv(group()).replace(/\s+/g,' '));continue}
      if(name==='mathbb'){out.push(group());continue}
      if(name==='overline'||name==='bar'){out.push(conv(group())+' barre');continue}
      if(name==='vec'||name==='overrightarrow'||name==='vv'){out.push('vecteur '+conv(group()).replace(/(\w)(?=\w)/g,'$1 '));continue}
      if(name==='hat'||name==='widehat'){out.push('angle '+conv(group()));continue}
      if(['left','right','big','Big','bigg','Bigg','bigl','bigr','Bigl','Bigr','displaystyle','limits','nolimits','mathcal','underbrace','overbrace','boxed','color'].includes(name)){if(name==='mathcal'||name==='underbrace'||name==='overbrace'||name==='boxed')out.push(conv(group()));if(name==='color')group();continue}
      if(name==='sum'||name==='prod'){let lo='',hi='';for(let k=0;k<2;k++){while(s[i]===' ')i++;if(s[i]==='_'){i++;lo=group()}else if(s[i]==='^'){i++;hi=group()}}
        out.push((name==='sum'?'la somme':'le produit')+(lo?' pour '+conv(lo).replace(' égal ',' allant de ').replace(/^(\w+) égal/,'$1 allant de'):'')+(hi?' à '+conv(hi):'')+' de');continue}
      if(name==='int'){let lo='',hi='';for(let k=0;k<2;k++){while(s[i]===' ')i++;if(s[i]==='_'){i++;lo=group()}else if(s[i]==='^'){i++;hi=group()}}out.push('l’intégrale'+(lo?' de '+conv(lo):'')+(hi?' à '+conv(hi):'')+' de');continue}
      if(name==='lim'){while(s[i]===' ')i++;let lo='';if(s[i]==='_'){i++;lo=group()}out.push('la limite'+(lo?' quand '+conv(lo):'')+' de');continue}
      if(name==='begin'||name==='end'){group();continue}
      if(name===','||name===';'||name==='!'||name===':'){out.push(' ');continue}
      if(name==='{'||name==='}'){continue}
      if(name==='\\'){out.push(', puis');continue}
      if(name==='%'){out.push('pour cent');continue}
      if(GREEK[name]){out.push(GREEK[name]);continue}
      if(name in CMD){out.push(CMD[name]);continue}
      out.push(name);continue;
    }
    if(c==='^'){i++;const g=group();const G=g.trim();
      if(G==='2')out.push('au carré');else if(G==='3')out.push('au cube');else if(G==='\\prime'||G==="'")out.push('prime');else if(G==='*'||G==='\\star'||G==='\\ast'||G==='⋆')out.push('étoile');else if(G==='-1')out.push('puissance moins un');else if(G==='\\circ')out.push('degrés');else out.push('puissance '+conv(g));continue}
    if(c==='_'){i++;const g=group();out.push(conv(g));continue}
    if(c==='{'||c==='}'){i++;continue}
    if(c==='&'){i++;continue}
    if(c==='~'){i++;out.push(' ');continue}
    if(c==="'"){let n=0;while(s[i]==="'"){n++;i++}out.push(n===1?'prime':n===2?'seconde':'tierce');continue}
    if(c==='|'){i++;out.push('barre');continue}
    if(c==='='){i++;out.push('égal');continue}
    if(c==='<'){i++;out.push('inférieur à');continue}
    if(c==='>'){i++;out.push('supérieur à');continue}
    if(c==='+'){i++;out.push('plus');continue}
    if(c==='-'){i++;out.push('moins');continue}
    if(c==='/'){i++;out.push('sur');continue}
    if(c===','){i++;out.push(',');continue}
    if(c===';'){i++;out.push(';');continue}
    if(c==='('||c===')'){i++;out.push(' ');continue}
    if(c==='['){const k=s.indexOf(']',i);const inside=k>0?s.slice(i+1,k):'';if(/^\s*2\\pi\s*$/.test(inside)){out.push('modulo deux pi');i=k+1;continue}i++;out.push(' ');continue}
    if(c===']'){i++;out.push(' ');continue}
    out.push(c);i++;
  }
  return out.join(' ').replace(/\s+/g,' ').replace(/ ,/g,',').replace(/barre (.+?) barre/g,'valeur absolue de $1').trim();
}
const UNITS={'mA':'milliampères','µA':'microampères','kA':'kiloampères','A':'ampères','mV':'millivolts','kV':'kilovolts','V':'volts','kΩ':'kilo-ohms','MΩ':'mégohms','Ω':'ohms','µF':'microfarads','nF':'nanofarads','pF':'picofarads','mF':'millifarads','F':'farads','mH':'millihenrys','µH':'microhenrys','H':'henrys','ms':'millisecondes','µs':'microsecondes','s':'secondes','kHz':'kilohertz','Hz':'hertz','kW':'kilowatts','W':'watts','kJ':'kilojoules','J':'joules','C':'coulombs','Ah':'ampères-heures','km/h':'kilomètres par heure','m/s':'mètres par seconde','N':'newtons','kg':'kilogrammes','g':'grammes','cm':'centimètres','mm':'millimètres','km':'kilomètres','m':'mètres','rad':'radians'};
function speakable(mdSrc){
  let s=String(mdSrc||'');
  s=s.replace(/```[\s\S]*?```/g,' ');
  s=s.replace(/^:::(\w+)\s*(.*)$/gm,(m,t,ti)=>t===''?'':((LABELS[t]||'')+(ti?' : '+ti:'')+'.'));
  s=s.replace(/^:::\s*$/gm,'');
  s=s.replace(/\$\$([\s\S]+?)\$\$/g,(m,t)=>' '+texToFr(t.replace(/\\\\/g,' , puis ').replace(/&/g,''))+'. ');
  s=s.replace(/\$([^$\n]+?)\$/g,(m,t)=>' '+texToFr(t)+' ');
  s=s.replace(/\[([^\]]+)\]\([^)]*\)/g,'$1').replace(/[*`#>]/g,'').replace(/^\s*[-•]\s+/gm,'').replace(/^\s*\d+[.)]\s+/gm,'');
  s=s.replace(/\|/g,', ').replace(/(\d)\s?(km\/h|m\/s|mA|µA|kA|mV|kV|kΩ|MΩ|Ω|µF|nF|pF|mF|mH|µH|ms|µs|kHz|Hz|kW|kJ|Ah|kg|cm|mm|km|rad|A|V|F|H|s|W|J|C|N|g|m)(?![\wÀ-ÿ])/g,(m,d,u)=>d+' '+(UNITS[u]||u));
  s=s.replace(/\bi\.e\./g,'c’est-à-dire').replace(/\bssi\b/g,'si et seulement si').replace(/\bcf\b\.?/g,'voir').replace(/→/g,' donne ').replace(/⇒/g,' donc ').replace(/≈/g,' environ ').replace(/×/g,' fois ').replace(/⩽|≤/g,' inférieur ou égal à ').replace(/⩾|≥/g,' supérieur ou égal à ');
  return s.replace(/[ \t]+/g,' ').replace(/\n{2,}/g,'\n').trim();
}
function toSentences(txt,max=230){
  const parts=txt.split(/\n+/).flatMap(p=>p.match(/[^.!?;:]+[.!?;:]*/g)||[p]).map(x=>x.trim()).filter(x=>x.length>1);
  const out=[];let cur='';
  for(const p of parts){if((cur+' '+p).length>max&&cur){out.push(cur);cur=p}else cur=cur?cur+' '+p:p}
  if(cur)out.push(cur);return out;
}

/* ---------- voix : Claude (naturelles) ou appareil ---------- */
const CL_VOICES=[['buttery','Velours'],['airy','Aérienne'],['glassy','Cristalline'],['rounded','Ronde']];
const TTS={
  cl:null,ready:false,busy:false,cur:null,webVoices:[],paused:false,
  cfg(){return Object.assign({engine:'claude',clVoice:'rounded',webVoice:'',rate:1,pitch:1,volume:1},Store.get('tts',{}))},
  async init(){
    this.cl=await cap('tts');
    if(this.cl){try{this.cl.onLine(({id})=>{this.cur&&this.cur.onLine&&this.cur.onLine(id)});this.cl.onState(({state,reason})=>{if(state==='idle'&&this.cur&&this.cur.engine==='claude'){const c=this.cur;this.cur=null;this.busy=false;c.onEnd&&c.onEnd(reason)}})}catch(e){}}
    const load=()=>{try{const v=speechSynthesis.getVoices();const fr=v.filter(x=>/^fr/i.test(x.lang));const score=x=>voiceTier(x)+(/fr-FR/i.test(x.lang)?0:0.4)+(x.localService===false?-0.1:0);this.webVoices=fr.sort((a,b)=>score(a)-score(b))}catch(e){}};
    try{load();speechSynthesis.onvoiceschanged=()=>{load();document.dispatchEvent(new Event('voices'))}}catch(e){}
    this.ready=true;document.dispatchEvent(new Event('voices'));
  },
  engine(){const c=this.cfg();return (c.engine==='claude'&&this.cl)?'claude':(('speechSynthesis' in window)?'web':'none')},
  /* lines : [{text,id}] */
  async play(lines,{onLine,onEnd}={}){
    this.stop();const eng=this.engine();const c=this.cfg();
    if(eng==='none'){toast('La synthèse vocale n’est pas disponible ici');onEnd&&onEnd('none');return}
    this.cur={engine:eng,onLine,onEnd,lines,idx:0};this.busy=true;this.paused=false;
    if(eng==='claude'){
      const L=lines.map(l=>({text:l.text.slice(0,1900),voice:c.clVoice,language:'fr',id:String(l.id)}));
      try{await this.cl.speak(L,{rate:clamp(c.rate,0.7,1.5)})}catch(e){if(this.cur&&this.cur.engine==='claude'){const k=this.cur;this.cur=null;this.busy=false;if(e&&e.code==='not_granted'){this.cl=null;toast('Voix Claude refusée : passage aux voix de l’appareil')}k.onEnd&&k.onEnd(e&&e.code||'error')}}
      return;
    }
    const v=this.webVoices.find(x=>x.name===c.webVoice)||this.webVoices[0];
    const run=k=>{
      if(!this.cur||this.cur.engine!=='web')return;
      if(k>=lines.length){const x=this.cur;this.cur=null;this.busy=false;x.onEnd&&x.onEnd('completed');return}
      this.cur.idx=k;const chunks=toSentences(lines[k].text,200);let j=0;
      onLine&&onLine(lines[k].id);
      const say=()=>{if(!this.cur||this.cur.engine!=='web')return;if(j>=chunks.length){run(k+1);return}
        const u=new SpeechSynthesisUtterance(chunks[j]);if(v)u.voice=v;u.lang=v?v.lang:'fr-FR';u.rate=clamp(c.rate,0.5,2);u.pitch=clamp(c.pitch,0,2);u.volume=clamp(c.volume,0,1);
        u.onend=()=>{j++;setTimeout(say,140)};u.onerror=()=>{j++;say()};speechSynthesis.speak(u)};
      say();
    };
    try{speechSynthesis.cancel()}catch(e){}
    run(0);
  },
  pause(){if(!this.cur)return;this.paused=true;if(this.cur.engine==='claude'){try{this.cl.pause()}catch(e){}}else try{speechSynthesis.pause()}catch(e){}},
  resume(){if(!this.cur)return;this.paused=false;if(this.cur.engine==='claude'){try{this.cl.resume()}catch(e){}}else try{speechSynthesis.resume()}catch(e){}},
  stop(){const c=this.cur;this.cur=null;this.busy=false;this.paused=false;try{if(this.cl)this.cl.stop()}catch(e){}try{speechSynthesis.cancel()}catch(e){}if(c&&c.onEnd)c.onEnd('stopped')},
  setRate(r){const c=Store.get('tts',{});c.rate=r;Store.set('tts',c);if(this.cur&&this.cur.engine==='claude'){try{this.cl.setRate(clamp(r,0.7,1.5))}catch(e){}}}
};
function voicePanel(){
  const c=TTS.cfg();const cl=!!TTS.cl;
  const wv=TTS.webVoices.map(v=>'<option value="'+esc(v.name)+'"'+(v.name===c.webVoice?' selected':'')+'>'+(voiceTier(v)===0?'★ ':'')+esc(v.name.replace(/^Microsoft /,'').replace(/ - French.*$/,''))+' ('+esc(v.lang)+')'+(voiceTier(v)===0?' · naturelle':voiceTier(v)<=1?' · de bonne qualité':'')+'</option>').join('');
  return '<div class="voiceset" id="voiceSet">'+
   '<label class="f">Moteur<select data-v="engine">'+(cl?'<option value="claude"'+(c.engine==='claude'?' selected':'')+'>Voix Claude (naturelles)</option>':'')+'<option value="web"'+(c.engine==='web'||!cl?' selected':'')+'>Voix de l’appareil (tonalité et volume réglables)</option></select></label>'+
   (cl&&c.engine==='claude'?'<label class="f">Voix<select data-v="clVoice">'+CL_VOICES.map(([k,n])=>'<option value="'+k+'"'+(k===c.clVoice?' selected':'')+'>'+n+'</option>').join('')+'</select></label>':
    '<label class="f">Voix<select data-v="webVoice">'+(wv||'<option value="">Voix française par défaut</option>')+'</select></label>')+
   '<label class="f">Vitesse <span class="muted" data-o="rate">'+c.rate.toFixed(2)+'</span><input type="range" min="0.7" max="1.5" step="0.05" value="'+c.rate+'" data-v="rate"></label>'+
   (c.engine==='claude'&&cl?'<p class="note">Tonalité et volume : les voix Claude suivent le volume de ton appareil ; choisis « Voix de l’appareil » pour régler la tonalité (plus grave ou plus aiguë) et le volume ici.</p>':
   '<label class="f">Tonalité (grave ↔ aiguë) <span class="muted" data-o="pitch">'+c.pitch.toFixed(2)+'</span><input type="range" min="0.5" max="1.6" step="0.05" value="'+c.pitch+'" data-v="pitch"></label>'+
   '<label class="f">Volume <span class="muted" data-o="volume">'+Math.round(c.volume*100)+' %</span><input type="range" min="0" max="1" step="0.05" value="'+c.volume+'" data-v="volume"></label>')+
   voiceTipHTML()+'<div class="row"><button class="btn small" type="button" data-v-test>Tester la voix</button></div></div>';
}
function bindVoicePanel(root,rerender){
  root.addEventListener('input',e=>{const k=e.target.dataset.v;if(!k)return;const c=Store.get('tts',{});let v=e.target.value;if(['rate','pitch','volume'].includes(k))v=parseFloat(v);c[k]=v;Store.set('tts',c);
    const o=root.querySelector('[data-o="'+k+'"]');if(o)o.textContent=k==='volume'?Math.round(v*100)+' %':v.toFixed(2);if(k==='rate')TTS.setRate(v);if(k==='engine'&&rerender)rerender()});
  root.addEventListener('click',e=>{if(e.target.closest('[data-v-test]'))TTS.play([{text:'Bonjour ! On révise ensemble : un nombre complexe s’écrit z égal a plus i b, avec a et b réels.',id:'t'}])});
}

/* ---------- appel à Claude (questions en direct) ---------- */
const TUTOR='Tu es un tuteur bienveillant et rigoureux pour un étudiant de première année d’école d’ingénieurs (UTBM, tronc commun). Réponds en français, de façon claire et progressive. '+
 'Utilise EXACTEMENT les notations du cours fourni (mêmes symboles, mêmes noms : par exemple arg(z) ≡ θ [2π], ⩽, ⟦0, n−1⟧, Re(z), u_n, convention récepteur…). '+
 'Écris toutes les formules en LaTeX entre $…$ (ou $$…$$ pour une formule centrée) ; écris toujours une division avec \\frac{numérateur}{dénominateur}, jamais avec une barre oblique. '+
 'Si on te demande un indice, donne seulement un coup de pouce qui fait avancer sans donner la réponse. Si l’étudiant se trompe, explique où et pourquoi. Sois bref quand la question est simple.';
async function askClaude(prompt,{onText,images,history,system}={}){
  const sample=await cap('sample');
  if(!sample)throw {code:'unavailable'};
  const msgs=[];
  const sys=(system||TUTOR);
  if(history&&history.length){history.forEach((m,k)=>msgs.push({role:m.role,content:(k===0?sys+'\n\n':'')+m.content}));msgs.push({role:'user',content:prompt})}
  else msgs.push({role:'user',content:sys+'\n\n'+prompt});
  const opts={cache:false,modelTier:'default'};
  if(onText)opts.onText=({text})=>onText(text);
  if(images&&images.length){try{const lim=await sample.limits();if(lim&&lim.images)opts.images=images}catch(e){}}
  const r=await sample(msgs,opts);
  return r.text;
}
// ---- app2-views.js
/* ===== Vues : routeur, accueil (plan de métro), matière, chapitre et ses onglets ===== */
const DATA={};
async function loadUE(id){
  if(DATA[id])return DATA[id];
  const u=UE(id);if(!u||!u.content)return null;
  const r=await fetch('data/'+id+'.json?v='+(window.QG_DATA_V||1));if(!r.ok)throw new Error('data');
  DATA[id]=await r.json();if(DATA[id].aaps){DATA[id].all=DATA[id].chapters.slice();applyAap(DATA[id])}return DATA[id];
}
const RAW={};
async function loadRaw(id){if(RAW[id]!==undefined)return RAW[id];try{const r=await fetch('data/'+id+'_raw.json');RAW[id]=r.ok?await r.json():{}}catch(e){RAW[id]={}}return RAW[id]}
function examOf(u){const o=(Store.get('exams',{})[u.id])||{};return {...u.exam,...o}}
function examDate(u){const e=examOf(u);if(!e.date)return null;const d=parseISO(e.date);if(e.start){const [h,m]=e.start.split(':').map(Number);d.setHours(h,m)}else d.setHours(8,0);return d}
function daysTo(d){if(!d)return null;const t=new Date();t.setHours(0,0,0,0);const x=new Date(d);x.setHours(0,0,0,0);return Math.round((x-t)/864e5)}
function cdTxt(d){const n=daysTo(d);if(n===null)return 'date à compléter';if(n<0)return 'passé';if(n===0)return 'aujourd’hui';if(n===1)return 'demain';return 'J−'+n}

/* progression d'un chapitre : 0..1 */
function chapKeys(uid,ch){return ['rappels','cours','audio','video','flash','quiz','exos','annales'].map(t=>uid+'/'+ch.id+'/'+t)}
function chapProgress(uid,ch){const k=chapKeys(uid,ch);return k.filter(x=>Store.is(x)).length/k.length}
function ueProgress(u){const d=DATA[u.id];if(!d)return Store.get('prog',{})[u.id+'/self']||0;const c=d.chapters;if(!c.length)return 0;return c.reduce((a,ch)=>a+chapProgress(u.id,ch),0)/c.length}

let CTX={ue:null,ch:null};
async function route(force){
  const h=decodeURIComponent(location.hash.replace(/^#/,''))||'accueil';
  const nk=h.startsWith('polys')?'polys':h;$$('.topnav a').forEach(a=>a.classList.toggle('on',a.dataset.nav===nk));
  const v=$('#view');
  TTS.stop();Video.stop&&Video.stop();Mock.stop();
  document.body.dataset.view=h.split('-')[0];
  try{
    if(h==='accueil')await viewHome(v);
    else if(h==='planning')await viewPlanning(v);
    else if(h==='revision')await viewReview(v);
    else if(h==='progres')await viewProgress(v);
    else if(h==='minuteur')viewTimer(v);
    else if(h==='coder')viewCoder(v);
    else if(h==='labo')viewLabo(v);
    else if(h==='polys'||h.startsWith('polys-'))await viewPolys(v,h.slice(6));
    else if(h==='if1b-lab'||h.startsWith('if1b-lab-'))Lab.view(v,h.slice(9));
    else{
      const [uid,cid,tab]=h.split('-');
      const u=UE(uid);
      if(!u){location.hash='accueil';return}
      if(!cid)await viewUE(v,u);else if(cid==='blanc')await viewMock(v,u);else await viewChapter(v,u,cid,tab||null);
    }
  }catch(e){console.error(e);v.innerHTML='<section class="band"><div class="wrap"><h2>Oups, cette page n’a pas pu se charger.</h2><p class="muted">'+esc(e.message||e)+'</p><a class="btn" href="#accueil">Revenir au plan</a></div></section>'}
  if(!force){window.scrollTo(0,0)}
  setChatCtx();
}


/* ---------- PAGE CHAPITRE ---------- */
async function viewChapter(v,u,cid,tab){
  const d=await loadUE(u.id);if(!d){location.hash=u.id;return}
  const ch=d.chapters.find(c=>c.id===cid)||(d.all||[]).find(c=>c.id===cid);if(!ch){location.hash=u.id;return}
  CTX={ue:u,ch};
  tab=tab||(Store.get('lastTab',{})[u.id+'/'+cid])||'rappels';
  const i=d.chapters.indexOf(ch),prev=d.chapters[i-1],next=d.chapters[i+1];
  v.innerHTML=`<section class="band chhead c-${u.id}" style="padding-bottom:18px"><div class="wrap">
    <div class="crumb"><a href="#accueil">Plan</a>›<a href="#${u.id}">${u.code}</a>›<span>Station ${esc(ch.num)}</span></div>
    <div class="row" style="margin:10px 0 8px;gap:14px"><span class="badge lg">${esc(ch.num)}</span><h1 style="margin:0;font-size:clamp(28px,4.4vw,44px)">${esc(ch.title)}</h1></div>
    ${ch.objectifs&&ch.objectifs.length?`<details><summary class="muted" style="cursor:pointer;font-weight:700">Objectifs du chapitre (${ch.objectifs.length})</summary><ul>${ch.objectifs.map(o=>'<li>'+md(o).replace(/^<p>|<\/p>$/g,'')+'</li>').join('')}</ul></details>`:''}
    <div class="tabs" role="tablist">${chTabs(u).map(([k,n])=>`<button class="tab" role="tab" data-tab="${k}" aria-selected="${k===tab}">${n}${Store.is(u.id+'/'+ch.id+'/'+k)?'<span class="ck">✓</span>':''}</button>`).join('')}</div>
  </div></section>
  <section class="band c-${u.id}" style="padding-top:6px"><div class="wrap"><div id="panel" class="panel"></div>
   <div class="row" style="margin-top:30px;border-top:1px solid var(--line);padding-top:16px">${prev?`<a class="btn" href="#${u.id}-${prev.id}">← ${esc(prev.short||prev.title)}</a>`:''}<span class="spacer"></span>${next?`<a class="btn" href="#${u.id}-${next.id}">${esc(next.short||next.title)} →</a>`:''}</div></div></section>`;
  const show=t=>{const lt=Store.get('lastTab',{});lt[u.id+'/'+cid]=t;Store.s.lastTab=lt;Store.save(false);TTS.stop();Video.stop();
    $$('.tab',v).forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===t));
    const old=$('#panel');const np=old.cloneNode(false);old.replaceWith(np);renderTab(np,u,ch,t)};
  $$('.tab',v).forEach(b=>b.onclick=()=>show(b.dataset.tab));
  show(tab);
}
function doneButton(u,ch,t,label='J’ai terminé cet onglet'){const k=u.id+'/'+ch.id+'/'+t;const on=Store.is(k);return `<button class="${on?'btn done-on':'primary'}" data-done="${k}">${on?ic('check')+' Terminé (annuler)':label}</button>`}
/* XP une seule fois par onglet, même si on décoche puis recoche */
function awardTab(k){const aw=Store.get('tabXp',{});if(aw[k])return false;aw[k]=1;Store.s.tabXp=aw;Gam.award(20,'Onglet terminé');return true}
function refreshTab(k){const t=k.split('/')[2];const tb=$('.tab[data-tab="'+t+'"]');if(tb)tb.innerHTML=esc(tb.textContent.replace('✓','').trim())+(Store.is(k)?'<span class="ck">✓</span>':'')}
function markTab(k){if(!Store.is(k))Store.mark(k);awardTab(k);refreshTab(k)}
function bindDone(root){root.addEventListener('click',e=>{const b=e.target.closest('[data-done]');if(!b)return;const k=b.dataset.done;const on=!Store.is(k);Store.mark(k,on);if(on&&!awardTab(k))toast('Station mise à jour ✓');b.outerHTML=on?`<button class="btn done-on" data-done="${k}">${ic('check')} Terminé (annuler)</button>`:`<button class="primary" data-done="${k}">J’ai terminé cet onglet</button>`;refreshTab(k)})}

function renderTab(p,u,ch,t){CTX={ue:u,ch};
  p.innerHTML='';p.onclick=null;
  const head=(title,sub)=>`<div class="row" style="margin-bottom:14px"><div><h2 style="margin:0">${title}</h2>${sub?`<p class="muted" style="margin:4px 0 0">${sub}</p>`:''}</div><span class="spacer"></span>${doneButton(u,ch,t)}</div>`;
  if(t==='rappels'){
    p.innerHTML=head('Rappels','Tout ce qu’il faut savoir avant d’attaquer le chapitre, même les bases du collège.')+`<div class="read md">${md(ch.rappels)||'<p class="muted">Pas de rappel spécifique.</p>'}</div>
      <h2 style="margin-top:28px">S’entraîner sur les rappels</h2><p class="muted">Indices progressifs qui ne donnent pas la réponse, puis correction détaillée.</p><div class="read" id="exr"></div><div class="read" id="gens"></div>`;
    linkRefs($('.read.md',p),u.id);
    $('#exr',p).innerHTML=ch.exorappels.map(e=>exoHTML(u,ch,e,'r')).join('');
    bindExos(p,u,ch);
    renderGenerators($('#gens',p),ch.gen||[]);
    addSayButtons(p);
  }else if(t==='cours'){
    p.innerHTML=head('Le cours','Mêmes notations et même numérotation que ton polycopié. Les pastilles « p. » donnent la page du poly ; sur chaque encadré, ▶ le lit à voix haute et « ? » '+(HAS_AI?'donne une autre explication.':'demande de l’aide au groupe.')+'')+blankHTML(u,ch)+`<div class="read md" id="coursmd">${md(ch.cours)}</div>`;
    bindBlank(p,u,ch);addSayButtons(p);const cm=$('#coursmd',p);headChips(cm,u,ch);linkRefs(cm,u.id);
  }else if(t==='audio'){renderAudio(p,u,ch,head)}
  else if(t==='video'){renderVideo(p,u,ch,head)}
  else if(t==='flash'){renderFlash(p,u,ch,head)}
  else if(t==='quiz'){renderQuiz(p,u,ch,head)}
  else if(t==='exos'||t==='annales'){
    const list=t==='exos'?ch.exos:ch.annales;
    p.innerHTML=head(t==='exos'?'Exercices corrigés':'Annales & contrôles',t==='exos'?'Commence seul, demande un indice, puis compare avec la correction détaillée.':'Énoncés d’examens et de contrôles sans les réponses ; indices puis correction détaillée.')+
      (t==='annales'&&ch.annalesNote?`<div class="read md annote">${md(ch.annalesNote)}</div>`:'')+`<div class="read">${list.map(e=>exoHTML(u,ch,e,t[0])).join('')||'<p class="empty">Pas encore d’exercice ici.</p>'}</div>`+aiListHTML(u,ch,t);
    bindExos(p,u,ch);bindAiList(p,u,ch,t);
  }else if(t==='atelier'){
    if(ch.id==='x1')renderXlAtelier(p,u,ch);else renderVbaAtelier(p,u,ch);
  }else if(t==='poly'){
    p.innerHTML=`<div class="row" style="margin-bottom:14px"><div><h2 style="margin:0">Ton polycopié</h2><p class="muted" style="margin:4px 0 0">Les pages de tes PDF qui correspondent à cette station, ouvertes directement au bon endroit.</p></div><span class="spacer"></span><a class="btn small" href="#polys-${u.id}">${ic('book')} Tous les polycopiés</a></div><div class="read">${polyTabHTML(u,ch)}</div>`;
  }
  bindDone(p);
}
function addSayButtons(root){
  $$('[data-blk]',root).forEach(b=>{if(b.querySelector('.say'))return;
    const s=document.createElement('button');s.className='say';s.type='button';s.title='Écouter';s.setAttribute('aria-label','Écouter cet encadré');s.innerHTML=ic('play');
    s.onclick=()=>{$$('.blk.speaking').forEach(x=>x.classList.remove('speaking'));b.classList.add('speaking');
      TTS.play([{text:speakableFromEl(b),id:0}],{onEnd:()=>b.classList.remove('speaking')})};
    const w=document.createElement('button');w.className='say why';w.type='button';w.title=HAS_AI?'Me l’expliquer autrement':'Demander au groupe de m’expliquer';w.setAttribute('aria-label',w.title);w.textContent='?';
    w.onclick=()=>!HAS_AI?askGroup('je ne comprends pas cet encadré : '+[...((b.querySelector('.bt')||b).childNodes)].map(n=>n.textContent.trim()).filter(Boolean).join(' · ').slice(0,140)+(CTX.ue&&CTX.ch?' ('+CTX.ue.code+', ch. '+CTX.ch.num+')':'')):openChat('Explique-moi autrement, avec un exemple simple et les mêmes notations que le cours, cet encadré :\n« '+blkSource(b).slice(0,1500)+' »',true);
    b.append(s,w)});
}
function speakableFromEl(el){
  const c=el.cloneNode(true);$$('.say,.hp,.cpy,.pref sup,.pdfchips',c).forEach(x=>x.remove());
  $$('.katex',c).forEach(k=>{const a=k.querySelector('annotation');k.replaceWith(document.createTextNode(' '+(a?texToFr(a.textContent):k.textContent)+' '))});
  $$('.katex-display',c).forEach(k=>k.append('. '));
  return speakable(c.innerText);
}

/* ---------- exercices ---------- */
function exoKey(u,ch,e,kind){return u.id+'/'+ch.id+'/'+kind+'/'+e.id}
/* titre avec formules : rendu KaTeX au lieu du code brut */
function titleHTML(s){s=String(s||'');return s.includes('$')?md(s).replace(/^<p>|<\/p>$/g,''):esc(s)}
function exoHTML(u,ch,e,kind){
  const key=exoKey(u,ch,e,kind);const st=(Store.get('exo',{})[key])||'';
  return `<article class="exo" data-exo="${esc(key)}" data-kind="${kind}" data-id="${esc(e.id)}">
   <div class="eh"><h3>${titleHTML(e.title||'Exercice')}</h3><span class="lvl" title="niveau ${e.level}">${[1,2,3,4].map(n=>`<i class="${n<=e.level?'f':''}"></i>`).join('')}</span>${e.src?`<span class="src" style="flex-basis:100%">${esc(e.src)}</span>`:''}</div>
   ${pdfChipsHTML(e.pdf,false)}
   <div class="md">${md(e.stmt)}</div>
   ${e.eca&&e.eca.length?e.eca.map((q,k)=>ecaHTML(q,key+'#'+k)).join(''):''}
   <div class="hz"></div>
   <div class="row" style="margin-top:10px">
     ${e.hints.length?`<button class="btn small" data-hint>Un indice (0/${e.hints.length})</button>`:''}
     ${e.sol?`<button class="btn small" data-sol>Voir la correction détaillée</button>`:''}
     ${HAS_AI?`<button class="ghost small" data-ai="hint">Indice de Claude</button>
     <button class="ghost small" data-ai="check">Faire vérifier ma réponse</button>
     ${e.sol?'':'<button class="ghost small" data-ai="solve">Correction par Claude</button>'}`:'<button class="ghost small" type="button" data-askgroup>Demander au groupe</button>'}
   </div>
   <div class="solbox" hidden><div class="sol"><b class="st">Correction détaillée</b><div class="md">${md(e.sol)}</div>${pdfChipsHTML(e.pdf,true)}</div></div>
   <div class="aibox"></div>
   <div class="status" style="margin-top:12px">${[['','À faire'],['go','En cours'],['ok','Réussi seul'],['re','À refaire']].map(([k,n])=>`<button data-st="${k}" class="${st===k?'on':''}">${n}</button>`).join('')}</div>
  </article>`;
}
function findExo(ch,kind,id){const list=kind==='r'?ch.exorappels:kind==='e'?ch.exos:ch.annales;return list.find(x=>x.id===id)}
function bindExos(root,u,ch){
  bindEca(root);
  root.addEventListener('click',async e=>{
    const art=e.target.closest('.exo');if(!art)return;
    const ex=findExo(ch,art.dataset.kind,art.dataset.id);if(!ex)return;
    if(e.target.closest('[data-hint]')){const b=e.target.closest('[data-hint]');const hz=$('.hz',art);const n=hz.children.length;if(n<ex.hints.length){const dv=document.createElement('div');dv.className='hint';dv.innerHTML='<b>Indice '+(n+1)+'</b>'+md(ex.hints[n]);hz.appendChild(dv);b.textContent=n+1<ex.hints.length?'Un autre indice ('+(n+1)+'/'+ex.hints.length+')':'Plus d’indice : regarde la correction';if(n+1>=ex.hints.length)b.disabled=true}}
    if(e.target.closest('[data-sol]')){const box=$('.solbox',art);box.hidden=!box.hidden;e.target.closest('[data-sol]').textContent=box.hidden?'Voir la correction détaillée':'Masquer la correction'}
    const st=e.target.closest('[data-st]');if(st){const m=Store.get('exo',{});m[art.dataset.exo]=st.dataset.st;Store.set('exo',m);$$('[data-st]',art).forEach(b=>b.classList.toggle('on',b===st));
      if(st.dataset.st==='ok'){const x=Store.get('exoXp',{});if(!x[art.dataset.exo]){x[art.dataset.exo]=1;Store.s.exoXp=x;Gam.award(15,'Exercice réussi seul')}}}
    const ai=e.target.closest('[data-ai]');if(ai)aiExo(art,u,ch,ex,ai.dataset.ai);
    if(e.target.closest('[data-askgroup]'))askGroup(u.code+' · ch. '+ch.num+' « '+ch.title+' » · exercice « '+(ex.title||ex.src||'')+' »'+(ex.src&&ex.title?' ('+ex.src+')':''));
  });
}
async function aiExo(art,u,ch,ex,mode){
  const box=$('.aibox',art);
  const ctx=`Matière : ${u.code} — ${u.name}. Chapitre ${ch.num} : ${ch.title}.\nRésumé du cours (notations à respecter) :\n${(ch.cours||'').slice(0,6000)}\n\nÉnoncé de l’exercice (${ex.src||ex.title}) :\n${ex.stmt}\n`+(ex.sol?`\nCorrection de référence (NE PAS la recopier ; sers-t’en pour vérifier) :\n${ex.sol}\n`:'');
  if(mode==='check'){
    box.innerHTML=`<div class="ai"><div class="who">Ta réponse (texte ou photo de ta copie)</div><textarea rows="4" placeholder="Écris ta démarche et ton résultat…"></textarea><div class="row"><label class="ghost small">Photo<input type="file" accept="image/*" hidden></label><span class="small muted" data-fn></span><span class="spacer"></span><button class="primary small" data-go>Vérifier</button></div><div class="out md"></div></div>`;
    let file=null;$('input[type=file]',box).onchange=ev=>{file=ev.target.files[0]||null;$('[data-fn]',box).textContent=file?file.name:''};
    $('[data-go]',box).onclick=()=>runAI(box,ctx+`\nVoici la réponse de l’étudiant :\n${$('textarea',box).value||'(voir photo)'}\n\nVérifie sa démarche et son résultat. Dis ce qui est juste, ce qui est faux et pourquoi. Ne donne pas toute la correction : donne seulement ce qu’il faut pour qu’il corrige lui-même, puis une note sur 5.`,file?[file]:null);
    return;
  }
  const shown=$$('.hint',art).length;
  const q=mode==='hint'?ctx+`\nL’étudiant a déjà vu ${shown} indice(s). Donne UN nouvel indice court qui l’aide à avancer sans donner la réponse ni le résultat.`:
    ctx+`\nRédige une correction détaillée, étape par étape, comme dans le cours, avec toutes les justifications. Termine par « À retenir » (une ou deux phrases).`;
  box.innerHTML='<div class="ai"><div class="who">Claude</div><div class="out md"><span class="muted">Réflexion…</span></div></div>';
  runAI(box,q,null);
}
async function runAI(box,prompt,images){
  let out=$('.out',box);if(!out){box.innerHTML='<div class="ai"><div class="who">Claude</div><div class="out md"></div></div>';out=$('.out',box)}
  out.innerHTML='<span class="muted">Réflexion…</span>';
  try{await askClaude(prompt,{images,onText:t=>{out.innerHTML=md(t)}})}
  catch(err){out.innerHTML=err&&err.code==='unavailable'?'<p class="muted">Les réponses de Claude ne sont disponibles que lorsque cette page est ouverte dans Claude. Utilise les indices et la correction écrits ici.</p>':'<p class="muted">Claude n’a pas pu répondre ('+esc(err&&(err.code||err.message)||'erreur')+'). Réessaie dans un instant.</p>'}
}
/* liste « tous les exercices » (TD / annales) : page du poly + indice ou correction par Claude à partir du texte brut */
function parseListLine(l){let m=l.match(/^(.*?) \| (.*) \| ([\w-]+) \| ([a-z0-9-]+):(\d+)$/);if(m)return {n:m[1],label:m[2],key:m[3],doc:m[4],page:+m[5]};
  m=l.match(/^(.*?) \| (.*) \| ([\w-]+)$/);if(m)return {n:m[1],label:m[2],key:m[3]};
  const p=l.split('|').map(x=>x.trim());return {n:p[0]||'',label:p.length>2?p.slice(1,-1).join(' | '):(p[1]||''),key:p.length>2?p[p.length-1]:''}}
function annKeyPages(key){if(!Polys.data)return null;const s=Polys.doc('mt1d-sujets'),c=Polys.doc('mt1d-corriges');const a=s&&s.toc.find(t=>t[2]===key),b=c&&c.toc.find(t=>t[2]===key);return a?{s:a[1],c:b?b[1]:0}:null}
function aiListHTML(u,ch,t){
  const spec=t==='exos'?ch.td:ch.annalesRaw;
  if(!spec)return '';
  const items=String(spec).split('\n').map(l=>l.trim()).filter(Boolean).map(parseListLine);
  return `<h2 style="margin-top:30px">${t==='exos'?'Tous les autres exercices du TD':'Toutes les autres annales du chapitre'}</h2><p class="muted read">${t==='exos'?'La pastille « p. » ouvre l’énoncé dans ton polycopié.':'« Sujet » ouvre l’énoncé d’origine ; garde « Corrigé » (le corrigé officiel) pour la fin.'} Claude peut aussi te donner un indice sans la réponse ou rédiger une correction détaillée avec les notations du cours.</p>
   <div class="tdlist read">${items.map(x=>{const ak=t==='annales'&&u.id==='mt1d'?annKeyPages(x.key):null;const dd=x.doc&&Polys.doc(x.doc);
     return `<div class="tdi" data-raw="${esc(x.key||'')}" data-n="${esc(x.n)}" data-l="${esc(x.label||'')}"><span class="n">${esc(x.n)}</span><span>${esc(x.label||'')}</span><span class="acts">${x.doc?`<button type="button" class="pchip" data-pdf="${esc(x.doc)}" data-page="${x.page}" title="Ouvrir l’énoncé : ${esc(dd?dd.title:'polycopié')}, page ${x.page}">${ic('book')}<span class="pg">p. ${x.page}</span></button>`:''}${ak?`<button type="button" class="pchip" data-pdf="mt1d-sujets" data-page="${ak.s}" title="Sujet d’origine, page ${ak.s}">${ic('book')}<span>Sujet</span></button>${ak.c?`<button type="button" class="pchip ans" data-pdf="mt1d-corriges" data-page="${ak.c}" title="Corrigé officiel, page ${ak.c}">${ic('check')}<span>Corrigé</span></button>`:''}`:''}${HAS_AI?'<button class="ghost small" data-rai="hint">Indice</button><button class="ghost small" data-rai="solve">Correction</button>':'<button class="ghost small" type="button" data-askgroup>Demander au groupe</button>'}</span><div class="aibox" style="grid-column:1/-1"></div></div>`}).join('')}</div>`;
}
function rawSlice(src,n,label){if(src.length<=14000)return src;const low=src.toLowerCase();const num=String(n||'').replace(/^Ex\.\s*/,'').replace(/\s*\(.*\)\s*$/,'').trim();
  const cands=[num,num.replace('.','-'),num.replace('-','.')].map(x=>x.toLowerCase()).filter(x=>x.length>2);
  let k=-1;for(const c of cands){const i=low.indexOf(c);if(i>=0){k=i;break}}
  if(k<0){const w=String(label||'').split(/[^A-Za-zÀ-ÿ]+/).filter(x=>x.length>=6).sort((a,b)=>b.length-a.length)[0];if(w)k=low.indexOf(w.toLowerCase())}
  const a=Math.max(0,(k<0?0:k)-1500);return src.slice(a,a+14000)}
function bindAiList(root,u,ch,t){
  root.addEventListener('click',e=>{const g=e.target.closest('.tdi [data-askgroup]');if(!g)return;const it=g.closest('.tdi');askGroup(u.code+' · ch. '+ch.num+' « '+ch.title+' » · '+(t==='exos'?'TD':'annales')+' '+it.dataset.n+(it.dataset.l?' : '+it.dataset.l:''))});
  root.addEventListener('click',async e=>{const b=e.target.closest('[data-rai]');if(!b)return;const it=b.closest('.tdi');const raw=await loadRaw(u.id);const src=rawSlice(raw[it.dataset.raw]||'',it.dataset.n,it.dataset.l);
    const box=$('.aibox',it);
    const q=`Matière : ${u.code}. Chapitre ${ch.num} : ${ch.title}.\nRésumé du cours (notations à respecter) :\n${(ch.cours||'').slice(0,5000)}\n\nVoici le texte brut extrait du polycopié (la mise en page des formules peut être abîmée : reconstitue-les avec bon sens) :\n"""${src.slice(0,14000)}"""\n\nOccupe-toi de l’exercice « ${it.dataset.n} »${it.dataset.l?' (« '+it.dataset.l+' »)':''} de ce texte. Recopie d’abord son énoncé en entier, proprement, en LaTeX (sans donner de réponse). Puis `+(b.dataset.rai==='hint'?'donne UN indice qui fait avancer sans donner la réponse.':'rédige une correction détaillée, étape par étape, avec les justifications attendues à l’examen, puis « À retenir ».');
    runAI(box,q,null)});
}

/* ---------- quiz ---------- */
function renderQuiz(p,u,ch,head){
  const key=u.id+'/'+ch.id;const qs=ch.quiz;
  if(!qs.length){p.innerHTML=head('Quiz')+'<p class="empty">Pas de quiz pour ce chapitre.</p>';return}
  let order=shuffle(qs.map((q,i)=>i)),k=0,score=0,wrong=[],picked=new Set(),locked=false;
  const best=(Store.get('quiz',{})[key]||{}).best;
  const finish=()=>{const q=qs[order[k]];locked=true;const good=q.ok.length===picked.size&&q.ok.every(i=>picked.has(i));if(good){score++;Gam.hit(key,order[k])}else{wrong.push(order[k]);Gam.miss(key,order[k])}
    $$('.opt',p).forEach(b=>{b.classList.remove('picked');const i=+b.dataset.o;if(q.ok.includes(i))b.classList.add('right');else if(picked.has(i))b.classList.add('wrong')});
    const v=$('[data-q="val"]',p);if(v)v.remove();
    $('#qexp',p).innerHTML=`<div class="${good?'sol':'hint'}" style="margin-top:6px"><b>${good?'Bonne réponse':'Pas tout à fait'}</b>${q.exp?md(q.exp):''}</div><button class="primary" style="margin-top:10px" data-q="next">${k+1<order.length?'Question suivante':'Voir mon score'}</button>`};
  const draw=()=>{picked=new Set();locked=false;
    if(k>=order.length){const m=Store.get('quiz',{});const prev=m[key]||{};m[key]={best:Math.max(prev.best||0,score),total:order.length,last:score};Store.set('quiz',m);Gam.award(score*2+(score/order.length>=0.7?10:0)+(score===order.length?15:0),'Quiz terminé');if(score/order.length>=0.7)markTab(key+'/quiz');
      $('#qz',p).innerHTML=`<div class="card" style="text-align:center"><h2>${score} / ${order.length}</h2><p class="muted">${score===order.length?'Sans faute : station validée.':score/order.length>=0.7?'Très bien ! Repasse les questions ratées pour consolider.':'Relis le cours puis retente : l’objectif est 70 %.'}</p><div class="row" style="justify-content:center">${wrong.length?'<button class="primary" data-q="wrong">Refaire mes erreurs ('+wrong.length+')</button>':''}<button class="btn" data-q="all">Recommencer</button></div></div>`;return}
    const q=qs[order[k]];const opts=shuffle(q.opts.map((o,i)=>i));
    $('#qz',p).innerHTML=`<div class="qz"><div class="row"><span class="pill">Question ${k+1} / ${order.length}</span><span class="pill">Score ${score}</span>${best!=null?`<span class="pill">Record ${best}</span>`:''}</div><div class="qprog"><i style="width:${k/order.length*100}%"></i></div>
      <div class="md" style="font-size:19px;font-weight:600">${md(q.q)}</div>${q.ok.length>1?'<p class="muted small">Plusieurs réponses possibles : coche-les toutes puis valide.</p>':''}
      ${opts.map((i,n)=>`<button class="opt" data-o="${i}"><span class="l">${'ABCDEF'[n]}</span><span class="md">${md(q.opts[i]).replace(/^<p>|<\/p>$/g,'')}</span></button>`).join('')}
      ${q.ok.length>1?'<button class="primary" data-q="val">Valider</button>':''}<div id="qexp"></div></div>`;
  };
  p.innerHTML=head('Quiz','Réponds de tête, puis lis l’explication. 70 % de bonnes réponses valident la station.')+'<div class="read" id="qz"></div>';
  p.onclick=e=>{
    const o=e.target.closest('.opt');
    if(o&&!locked){const q=qs[order[k]];const i=+o.dataset.o;if(q.ok.length>1){picked.has(i)?picked.delete(i):picked.add(i);o.classList.toggle('picked',picked.has(i))}else{picked=new Set([i]);finish()}return}
    const b=e.target.closest('[data-q]');if(!b)return;const a=b.dataset.q;
    if(a==='next'){k++;draw()}else if(a==='val'){if(!locked)finish()}
    else if(a==='wrong'){order=shuffle(wrong);wrong=[];k=0;score=0;draw()}else if(a==='all'){order=shuffle(qs.map((q,i)=>i));wrong=[];k=0;score=0;draw()}};
  draw();
}

/* ---------- flashcards (boîtes de Leitner) ---------- */
function renderFlash(p,u,ch,head){
  const cards=ch.flash;const key=u.id+'/'+ch.id;
  if(!cards.length){p.innerHTML=head('Flashcards')+'<p class="empty">Pas de flashcards ici.</p>';return}
  const F=Store.get('flash',{});const boxOf=i=>(F[key+'/'+i]??0);
  let deck=[],k=0,flipped=false;
  const build=all=>{deck=shuffle(cards.map((c,i)=>i).filter(i=>all||boxOf(i)<3));if(!deck.length)deck=shuffle(cards.map((c,i)=>i));k=0;flipped=false};
  const counts=()=>{const c=[0,0,0,0];cards.forEach((x,i)=>c[boxOf(i)]++);return c};
  const draw=()=>{
    const c=counts();
    if(k>=deck.length){$('#fc',p).innerHTML=`<div class="card" style="text-align:center"><h2>Paquet terminé</h2><p class="muted">${c[3]} carte${c[3]>1?'s':''} acquise${c[3]>1?'s':''} sur ${cards.length}.</p><div class="row" style="justify-content:center"><button class="primary" data-f="again">Revoir les cartes non acquises</button><button class="btn" data-f="all">Tout revoir</button></div></div>`;if(c[3]===cards.length)markTab(key+'/flash');return}
    const i=deck[k];const [q,a]=cards[i];
    $('#fc',p).innerHTML=`<div class="boxes"><span>Nouvelles ${c[0]}</span><span>· À revoir ${c[1]}</span><span>· Presque ${c[2]}</span><span>· Acquises ${c[3]}</span></div>
     <div class="fc-stage"><div class="fc${flipped?' flip':''}" data-f="flip" tabindex="0" role="button" aria-label="Retourner la carte"><span class="side">${flipped?'Réponse':'Question'} · ${k+1}/${deck.length}</span><div class="md ${flipped?'ans':''}">${md(flipped?a:q)}</div></div></div>
     <div class="row" style="justify-content:center">${flipped?`<button class="btn" data-f="g1">Je ne savais pas <span class="kbd">1</span></button><button class="btn" data-f="g2">Presque <span class="kbd">2</span></button><button class="primary" data-f="g3">Je savais <span class="kbd">3</span></button>`:`<button class="primary" data-f="flip">Retourner <span class="kbd">Espace</span></button>`}<button class="ghost" data-f="say">Écouter</button></div>`;
  };
  p.innerHTML=head('Flashcards','Retourne la carte, sois honnête : les cartes ratées reviennent plus souvent.')+'<div id="fc" class="read"></div>';
  const grade=g=>{const i=deck[k];const F2=Store.get('flash',{});const b=F2[key+'/'+i]??0;F2[key+'/'+i]=g===3?Math.min(3,b+1+(b===0?1:0)):g===2?Math.max(1,Math.min(2,b)):1;Gam.due(key+'/'+i,F2[key+'/'+i]);Store.set('flash',F2);Gam.award(g===1?1:2,'',true);if(g<3)deck.push(i);k++;flipped=false;draw()};
  p.onclick=e=>{const b=e.target.closest('[data-f]');if(!b)return;const a=b.dataset.f;
    if(a==='flip'){flipped=!flipped;draw()}else if(a[0]==='g')grade(+a[1]);else if(a==='again'){build(false);draw()}else if(a==='all'){build(true);draw()}
    else if(a==='say'){const [q,an]=cards[deck[k]];TTS.play([{text:speakable(flipped?an:q),id:0}])}};
  const kb=e=>{if(!document.body.contains(p)||!$('#fc',p)){document.removeEventListener('keydown',kb);return}if(e.target.closest('input,textarea,select'))return;if(e.key===' '){e.preventDefault();flipped=!flipped;draw()}else if(flipped&&['1','2','3'].includes(e.key))grade(+e.key)};
  document.addEventListener('keydown',kb);
  build(false);draw();
}

/* ---------- cours audio ---------- */
function audioLines(ch){
  const wrap=document.createElement('div');wrap.innerHTML=md(ch.cours);
  const lines=[];let buf='';let title='';
  const pushBuf=()=>{if(buf.trim()){lines.push({text:buf.trim(),title});buf=''}};
  [...wrap.children].forEach(el=>{
    if(/^H[2-4]$/.test(el.tagName)){pushBuf();title=el.textContent;lines.push({text:el.textContent+'.',title,h:true});return}
    const t=speakableFromEl(el);if(!t)return;
    if(el.classList.contains('blk')||el.tagName==='DETAILS'){pushBuf();lines.push({text:t,title});return}
    buf+=(buf?' ':'')+t;if(buf.length>650)pushBuf();
  });
  pushBuf();
  return [{text:`Chapitre ${ch.num} : ${ch.title}. On y va.`,title:ch.title,h:true}].concat(lines).map((l,i)=>({...l,id:i}));
}
function renderAudio(p,u,ch,head){
  const lines=audioLines(ch);let cur=0,playing=false;
  p.innerHTML=head('Cours audio','Tout le cours lu à voix haute, avec le texte qui défile. Clique sur un paragraphe pour reprendre à cet endroit.')+
   `<div class="player"><div class="card">${voicePanel()}</div>
    <div class="ctrl"><button class="round" data-a="play" aria-label="Lecture">▶</button><button class="btn" data-a="prev">⏮ Précédent</button><button class="btn" data-a="next">Suivant ⏭</button><button class="btn" data-a="stop">■ Arrêter</button><span class="pill" id="apos">1 / ${lines.length}</span></div>
    <div class="transcript" id="tr">${lines.map(l=>`<p data-i="${l.id}"${l.h?' style="font-weight:800"':''}>${esc(l.text)}</p>`).join('')}</div></div>`;
  const setNow=i=>{cur=i;$$('#tr p',p).forEach(x=>x.classList.toggle('now',+x.dataset.i===i));const el=$('#tr p[data-i="'+i+'"]',p);if(el){const tr=$('#tr',p);tr.scrollTop=el.offsetTop-tr.offsetTop-60}$('#apos',p).textContent=(i+1)+' / '+lines.length};
  const btn=()=>$('[data-a="play"]',p);
  const start=i=>{playing=true;btn().textContent='❚❚';TTS.play(lines.slice(i),{onLine:id=>setNow(+id),onEnd:r=>{playing=false;const b=btn();if(b)b.textContent='▶';if(r==='completed'&&!Store.is(u.id+'/'+ch.id+'/audio')){markTab(u.id+'/'+ch.id+'/audio')}}});setNow(i)};
  p.onclick=e=>{const a=e.target.closest('[data-a]');const para=e.target.closest('#tr p');
    if(para){start(+para.dataset.i);return}
    if(!a)return;const k=a.dataset.a;
    if(k==='play'){if(playing&&!TTS.paused){TTS.pause();a.textContent='▶'}else if(playing&&TTS.paused){TTS.resume();a.textContent='❚❚'}else start(cur)}
    else if(k==='next')start(Math.min(lines.length-1,cur+1));else if(k==='prev')start(Math.max(0,cur-1));else if(k==='stop'){TTS.stop();playing=false;btn().textContent='▶'}};
  bindVoicePanel($('#voiceSet',p).parentElement,()=>renderAudio(p,u,ch,head));
  setNow(0);
}
// ---- app3-media.js
/* ===== Vidéo-cours animée, minuteur (travail / pause + mélodies), planning ===== */
const Video={playing:false,timer:null,scenes:[],i:0,muted:false,
  stop(){this.playing=false;clearTimeout(this.timer);if(TTS.busy)TTS.stop()}};
function buildScenes(u,ch){
  const wrap=document.createElement('div');wrap.innerHTML=md(ch.cours);
  const scenes=[{kicker:u.code+' · station '+ch.num,title:ch.title,parts:[{html:(ch.objectifs||[]).length?'<ul>'+ch.objectifs.slice(0,5).map(o=>'<li>'+md(o).replace(/^<p>|<\/p>$/g,'')+'</li>').join('')+'</ul>':'<p>C’est parti pour ce chapitre.</p>',say:`Bienvenue dans la vidéo du chapitre ${ch.num} : ${ch.title}. `+((ch.objectifs||[]).length?'À la fin, tu sauras : '+ch.objectifs.slice(0,5).map(o=>speakable(o)).join(' ; ')+'.':'')}]}];
  let part='Le cours';let buf=[];
  const flush=()=>{if(!buf.length)return;scenes.push({kicker:part,title:'',parts:buf.map(el=>({html:el.outerHTML,say:speakableFromEl(el)})).filter(x=>x.say)});buf=[]};
  [...wrap.children].forEach(el=>{
    if(/^H[2-4]$/.test(el.tagName)){flush();part=el.textContent;scenes.push({kicker:'Partie',title:el.textContent,parts:[{html:'',say:el.textContent+'.'}]});return}
    if(el.classList.contains('blk')||el.tagName==='DETAILS'||el.tagName==='TABLE'||el.classList.contains('tw')||el.classList.contains('fig')){flush();scenes.push({kicker:part,title:'',parts:[{html:el.outerHTML,say:speakableFromEl(el)}]});return}
    buf.push(el);if(buf.map(x=>x.textContent).join(' ').length>420)flush();
  });
  flush();
  const ex=(ch.exos||[]).find(e=>e.sol)||(ch.annales||[]).find(e=>e.sol);
  if(ex){
    const sw=document.createElement('div');sw.innerHTML=md(ex.sol);
    const steps=[...sw.children].slice(0,9);
    scenes.push({kicker:'On s’entraîne',title:ex.title,parts:[{html:md(ex.stmt),say:'Passons à un exercice. '+speakable(ex.stmt)+' Prends quelques secondes pour réfléchir.'}]});
    scenes.push({kicker:'Correction pas à pas',title:ex.title,parts:steps.map(el=>({html:el.outerHTML,say:speakableFromEl(el)})).filter(x=>x.say)});
  }
  scenes.push({kicker:'À toi de jouer',title:'Fin de la vidéo',parts:[{html:'<p>Enchaîne avec les flashcards puis le quiz pour vérifier que tout est en place.</p>',say:'Fin de la vidéo. Enchaîne avec les flashcards puis le quiz pour vérifier que tout est en place. Bon courage !'}]});
  return scenes.filter(s=>s.parts.length);
}
function renderVideo(p,u,ch,head){
  const scenes=buildScenes(u,ch);Video.scenes=scenes;Video.i=0;
  const vids=(ch.videos||[]);const liens=(ch.liens||[]);
  p.innerHTML=head('Vidéo-cours','Une vidéo animée générée à partir de ton cours : le texte apparaît au rythme de la voix, puis un exercice corrigé pas à pas.')+
   `<div class="player"><div class="stage" id="stage"><div class="line" style="width:0"></div></div>
    <div class="scrub" id="scrub">${scenes.map((s,i)=>`<button aria-label="Scène ${i+1}" data-s="${i}"></button>`).join('')}</div>
    <div class="ctrl"><button class="round" data-v="play" aria-label="Lecture">▶</button><button class="btn" data-v="prev">⏮</button><button class="btn" data-v="next">⏭</button><label class="chk"><input type="checkbox" data-v="mute"${Video.muted?' checked':''}> Sans le son (sous-titres)</label><button class="btn" data-v="fs">Plein écran</button><button class="ghost" data-v="voice">Réglages de la voix</button><span class="pill" id="vpos"></span></div>
    <div id="vset" hidden class="card"></div></div>
    <h2 style="margin-top:30px">Vidéos en français sélectionnées</h2><p class="muted read">Choisies pour coller à ton programme et à tes notations ; elles s’ouvrent dans un nouvel onglet.</p>
    <div class="vlist read">${vids.map(([t,who,url,dur,why])=>`<a class="vl" href="${esc(url)}" target="_blank" rel="noopener"><span class="play">▶</span><span><b>${esc(t)}</b><span class="muted small">${esc(who||'')}${dur?' · '+esc(dur):''}</span>${why?`<span class="small" style="display:block;margin-top:4px">${esc(why)}</span>`:''}</span></a>`).join('')||'<p class="muted">Pas de vidéo externe pour ce chapitre.</p>'}</div>
    ${liens.length?`<h3 style="margin-top:22px">Pour manipuler</h3><div class="vlist read">${liens.map(([t,url])=>`<a class="vl" href="${esc(url)}" target="_blank" rel="noopener"><span class="play" style="background:var(--c)">↗</span><span><b>${esc(t)}</b><span class="muted small">${esc(url.replace('https://',''))}</span></span></a>`).join('')}</div>`:''}`;
  const stage=$('#stage',p);
  const show=i=>{Video.i=i;const s=scenes[i];
    stage.innerHTML=`<div class="line" style="width:${(i+1)/scenes.length*100}%"></div><span class="chapline badge" style="font-size:13px">${u.code}</span><div class="scene"><span class="kicker">${esc(s.kicker||'')}</span>${s.title?`<h3>${esc(s.title)}</h3>`:''}<div class="md">${s.parts.map((pt,k)=>`<div class="reveal${k===0?' in':''}" data-k="${k}">${pt.html}</div>`).join('')}</div></div><div class="cap" id="cap"></div>`;
    $$('#scrub button',p).forEach((b,k)=>b.classList.toggle('on',k<=i));$('#vpos',p).textContent='Scène '+(i+1)+' / '+scenes.length};
  const reveal=k=>{$$('.reveal',stage).forEach(x=>{if(+x.dataset.k<=k)x.classList.add('in')});const s=scenes[Video.i];const cap=$('#cap',stage);if(cap&&s.parts[k])cap.textContent=s.parts[k].say.slice(0,220)};
  const btn=()=>$('[data-v="play"]',p);
  const next=()=>{if(!Video.playing)return;if(Video.i+1>=scenes.length){Video.playing=false;btn().textContent='▶';if(!Store.is(u.id+'/'+ch.id+'/video')){markTab(u.id+'/'+ch.id+'/video')}return}show(Video.i+1);playScene()};
  const playScene=()=>{const s=scenes[Video.i];
    if(Video.muted||TTS.engine()==='none'){let k=0;const step=()=>{if(!Video.playing)return;reveal(k);const words=(s.parts[k].say||'').split(/\s+/).length;Video.timer=setTimeout(()=>{k++;if(k<s.parts.length)step();else next()},Math.max(2500,words*380))};step();return}
    TTS.play(s.parts.map((pt,k)=>({text:pt.say,id:k})),{onLine:id=>reveal(+id),onEnd:r=>{if(r==='completed'&&Video.playing)Video.timer=setTimeout(next,650)}})};
  p.onclick=e=>{const b=e.target.closest('[data-v],[data-s]');if(!b)return;
    if(b.dataset.s!=null){Video.stop();btn().textContent='▶';show(+b.dataset.s);return}
    const a=b.dataset.v;
    if(a==='play'){if(Video.playing){Video.stop();b.textContent='▶'}else{Video.playing=true;b.textContent='❚❚';playScene()}}
    else if(a==='next'){Video.stop();btn().textContent='▶';show(Math.min(scenes.length-1,Video.i+1))}
    else if(a==='prev'){Video.stop();btn().textContent='▶';show(Math.max(0,Video.i-1))}
    else if(a==='fs'){const el=stage;try{(el.requestFullscreen||el.webkitRequestFullscreen).call(el).catch(()=>toast('Plein écran indisponible ici'))}catch(err){toast('Plein écran indisponible ici')}}
    else if(a==='voice'){const vs=$('#vset',p);vs.hidden=!vs.hidden;if(!vs.hidden){vs.innerHTML=voicePanel();bindVoicePanel(vs,()=>{vs.innerHTML=voicePanel()})}}};
  p.onchange=e=>{if(e.target.dataset.v==='mute'){Video.muted=e.target.checked;if(Video.playing){Video.stop();Video.playing=true;playScene()}}};
  show(0);
}

/* ---------- MINUTEUR ---------- */
const Timer={
  st:{phase:'work',left:null,running:false,cycle:1,end:0,label:''},iv:null,ac:null,amb:null,
  cfg(){return Object.assign({work:25,brk:5,long:15,every:4,cycles:4,sound:'carillon',vol:0.7,voice:true,auto:true,ambient:'none'},Store.get('timer',{}))},
  dur(ph){const c=this.cfg();return (ph==='work'?c.work:ph==='long'?c.long:c.brk)*60},
  init(){const s=Store.get('timerState',null);if(s&&s.running&&s.end>Date.now()){Object.assign(this.st,s);this.run()}else{this.st.left=this.dur('work');this.st.phase='work'}this.paint()},
  ctx(){if(!this.ac){try{this.ac=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}}if(this.ac&&this.ac.state==='suspended')this.ac.resume();return this.ac},
  start(label,link){this.ctx();if(label){this.st.label=label;this.st.link=link||null}if(this.st.left==null)this.st.left=this.dur(this.st.phase);this.st.end=Date.now()+this.st.left*1000;this.st.running=true;this.run();this.ambient(true);this.save()},
  run(){clearInterval(this.iv);this.iv=setInterval(()=>this.tick(),250);this.tick()},
  pause(){if(!this.st.running)return;this.st.left=Math.max(0,Math.round((this.st.end-Date.now())/1000));this.st.running=false;clearInterval(this.iv);this.ambient(false);this.save();this.paint()},
  reset(){clearInterval(this.iv);this.ambient(false);this.st={phase:'work',left:this.dur('work'),running:false,cycle:1,end:0,label:this.st.label,link:this.st.link||null};this.save();this.paint()},
  skip(){this.ended(true)},
  save(){Store.s.timerState={...this.st};Store.save(false)},
  tick(){if(!this.st.running)return;const left=Math.round((this.st.end-Date.now())/1000);this.st.left=Math.max(0,left);this.paint();if(left<=0)this.ended(false)},
  ended(skipped){
    const c=this.cfg();const was=this.st.phase;
    if(!skipped){this.melody(was==='work'?c.sound:(c.sound==='carillon'?'marimba':'carillon'));}
    if(was==='work'){const long=this.st.cycle%c.every===0;this.st.phase=long?'long':'brk';
      if(!skipped&&c.voice)setTimeout(()=>TTS.play([{text:long?'Bravo, grande pause bien méritée ! Lève-toi, bois de l’eau et aère-toi.':'C’est l’heure de la pause. Lève les yeux de l’écran et étire-toi.',id:0}]),2600);
      const mins=skipped?Math.max(0,Math.round((this.dur('work')-(this.st.left||0))/60)):c.work;
      if(mins>0){const tm=Store.get('stats',{});const day=todayISO();tm[day]=(tm[day]||0)+mins;Store.s.stats=tm;Store.save();Gam.focus(mins,this.st,skipped)}
    }else{if(this.st.cycle>=c.cycles){this.st.running=false;clearInterval(this.iv);this.ambient(false);this.st.phase='work';this.st.cycle=1;this.st.left=this.dur('work');this.save();this.paint();if(!skipped&&c.voice)setTimeout(()=>TTS.play([{text:'Séance terminée, excellent travail !',id:0}]),2600);toast('Séance terminée : bravo !',4000);if(!skipped)Notify.phase('end');return}
      this.st.cycle++;this.st.phase='work';if(!skipped&&c.voice)setTimeout(()=>TTS.play([{text:'Fin de la pause, on reprend !',id:0}]),2600)}
    this.st.left=this.dur(this.st.phase);
    if(c.auto||skipped){if(this.st.running||skipped){this.st.end=Date.now()+this.st.left*1000;this.st.running=true;this.run();this.ambient(this.st.phase==='work')}}
    else{this.st.running=false;clearInterval(this.iv);this.ambient(false)}
    toast(this.st.phase==='work'?'Au travail : session '+this.st.cycle:'Pause !',3000);if(!skipped)Notify.phase(this.st.phase);this.save();this.paint();
  },
  paint(){
    const s=this.st;const m=Math.floor((s.left??0)/60),sec=(s.left??0)%60;const txt=pad(m)+':'+pad(sec);
    const mini=$('#miniTimer');if(mini){mini.hidden=!s.running&&(s.left===this.dur('work')&&s.phase==='work');$('#miniTxt').textContent=txt;mini.classList.toggle('brk',s.phase!=='work')}
    document.title=s.running?txt+' · '+(s.phase==='work'?'Travail':'Pause')+' — Finaux A26':'Mes finaux A26';
    const ring=$('#ringArc');if(ring){const tot=this.dur(s.phase);const f=1-(s.left??tot)/tot;ring.style.strokeDashoffset=String(1000*(1-f));$('#ringTxt').textContent=txt;$('#ringPh').textContent=s.phase==='work'?'Travail':s.phase==='long'?'Grande pause':'Pause';
      $('#ringPh').style.color=s.phase==='work'?'var(--mt)':'var(--pm)';ring.style.stroke=s.phase==='work'?'var(--mt)':'var(--pm)';
      const c=this.cfg();$('#cyc').innerHTML=Array.from({length:c.cycles},(x,k)=>`<i class="${k<s.cycle-(s.phase==='work'?1:0)?'f':''}"></i>`).join('');
      $('#tGo').textContent=s.running?'Pause':'Démarrer';$('#tLab').textContent=s.label?'En cours : '+s.label:''}
  },
  note(freq,t,dur,type='sine',gain=.3,decay=1.2){const ac=this.ac;if(!ac)return;const c=this.cfg();const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain*c.vol,t+0.015);g.gain.exponentialRampToValueAtTime(0.0008,t+dur*decay);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+dur*decay+0.05)},
  bell(f,t,d){this.note(f,t,d,'sine',.28,1.6);this.note(f*2.01,t,d*.6,'sine',.08,1.2);this.note(f*3.0,t,d*.4,'sine',.04,1)},
  melody(name){const ac=this.ctx();if(!ac)return;const t=ac.currentTime+0.05;const N=n=>440*Math.pow(2,(n-69)/12);
    if(name==='carillon'){[[76,0],[72,.5],[74,1],[67,1.5],[67,2.3],[74,2.8],[76,3.3],[72,3.8]].forEach(([n,d])=>this.bell(N(n),t+d,1.1))}
    else if(name==='marimba'){[[72,0],[76,.14],[79,.28],[84,.42],[79,.7],[84,.84],[88,1.05]].forEach(([n,d])=>{this.note(N(n),t+d,.5,'triangle',.35,.9);this.note(N(n)*4,t+d,.12,'sine',.05,.6)})}
    else if(name==='piano'){[[60,0],[64,.25],[67,.5],[72,.75],[71,1.25],[67,1.5],[69,1.9],[72,2.4]].forEach(([n,d])=>{this.note(N(n),t+d,1.4,'triangle',.22,1.3);this.note(N(n)*2,t+d,.8,'sine',.06,1)});[48,55,60].forEach(n=>this.note(N(n),t+2.4,2,'sine',.12,1.5))}
    else{[0,.35,.7,1.4,1.75,2.1].forEach(d=>this.note(880,t+d,.22,'square',.12,1))}
  },
  ambient(on){const c=this.cfg();if(this.amb){try{this.amb.stop()}catch(e){}this.amb=null}
    if(!on||c.ambient==='none'||this.st.phase!=='work')return;const ac=this.ctx();if(!ac)return;
    const len=ac.sampleRate*4,buf=ac.createBuffer(1,len,ac.sampleRate),d=buf.getChannelData(0);let last=0;
    for(let i=0;i<len;i++){const w=Math.random()*2-1;if(c.ambient==='brown'){last=(last+0.02*w)/1.02;d[i]=last*3.2}else{d[i]=w*0.4}}
    const src=ac.createBufferSource();src.buffer=buf;src.loop=true;const g=ac.createGain();g.gain.value=0.25*c.vol;
    if(c.ambient==='rain'){const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=1400;src.connect(f).connect(g)}else src.connect(g);
    g.connect(ac.destination);src.start();this.amb=src}
};
function viewTimer(v){
  const c=Timer.cfg();
  v.innerHTML=`<section class="band"><div class="wrap"><h1>Minuteur travail / pause</h1><p class="big read">Règle tes temps de travail et de pause : une mélodie t’annonce chaque fin de phase, et le minuteur continue en haut de l’écran pendant que tu révises.</p>
  <div class="timer"><div class="card" style="display:grid;gap:16px;justify-items:center;padding:26px">
    <div class="ring"><svg viewBox="0 0 340 340"><circle cx="170" cy="170" r="150" fill="none" stroke="var(--soft)" stroke-width="22"/><circle id="ringArc" cx="170" cy="170" r="150" fill="none" stroke="var(--mt)" stroke-width="22" stroke-linecap="round" pathLength="1000" stroke-dasharray="1000" stroke-dashoffset="1000" style="transition:stroke-dashoffset .3s"/></svg>
      <div class="center"><div><div class="ph" id="ringPh">Travail</div><div class="tt" id="ringTxt">25:00</div><div class="cycles" id="cyc" style="--c:var(--mt);margin-top:10px"></div></div></div></div>
    <div class="muted" id="tLab"></div>
    <div class="row" style="justify-content:center"><button class="primary go" id="tGo">Démarrer</button><button class="btn" id="tSkip">Passer la phase</button><button class="btn" id="tReset">Réinitialiser</button></div>
  </div>
  <div class="card grid" style="gap:14px"><h3 style="margin:0">Réglages</h3>
    <div class="row">${[[25,5,15,'25 / 5'],[50,10,20,'50 / 10'],[45,15,30,'45 / 15'],[90,20,30,'90 / 20']].map(([w,b,l,n])=>`<button class="btn small" data-pre="${w},${b},${l}">${n}</button>`).join('')}</div>
    <div class="grid g2" style="gap:12px">
      <label class="f">Travail (min)<input type="number" min="1" max="180" data-t="work" value="${c.work}"></label>
      <label class="f">Pause (min)<input type="number" min="1" max="60" data-t="brk" value="${c.brk}"></label>
      <label class="f">Grande pause (min)<input type="number" min="1" max="90" data-t="long" value="${c.long}"></label>
      <label class="f">Grande pause toutes les … sessions<input type="number" min="1" max="10" data-t="every" value="${c.every}"></label>
      <label class="f">Nombre de sessions<input type="number" min="1" max="12" data-t="cycles" value="${c.cycles}"></label>
      <label class="f">Mélodie de fin<select data-t="sound">${[['carillon','Carillon'],['marimba','Marimba'],['piano','Piano doux'],['reveil','Réveil']].map(([k,n])=>`<option value="${k}"${c.sound===k?' selected':''}>${n}</option>`).join('')}</select></label>
      <label class="f">Volume <input type="range" min="0" max="1" step="0.05" data-t="vol" value="${c.vol}"></label>
      <label class="f">Ambiance pendant le travail<select data-t="ambient">${[['none','Silence'],['brown','Bruit brun (concentration)'],['rain','Souffle doux']].map(([k,n])=>`<option value="${k}"${c.ambient===k?' selected':''}>${n}</option>`).join('')}</select></label>
    </div>
    <label class="chk"><input type="checkbox" data-t="auto"${c.auto?' checked':''}> Enchaîner automatiquement travail et pauses</label>
    <label class="chk"><input type="checkbox" data-t="voice"${c.voice?' checked':''}> Annonce vocale à chaque changement</label>
    <div class="row"><button class="btn small" id="tTest">Écouter la mélodie</button></div>
    <p class="note">Total travaillé aujourd’hui : <b id="tStat">${(Store.get('stats',{})[todayISO()]||0)} min</b>.</p>
  </div></div></div></section>`;
  const save=()=>{const n={...Timer.cfg()};$$('[data-t]',v).forEach(i=>{const k=i.dataset.t;n[k]=i.type==='checkbox'?i.checked:i.type==='number'||i.type==='range'?parseFloat(i.value):i.value});Store.set('timer',n);if(!Timer.st.running){Timer.st.left=Timer.dur(Timer.st.phase)}Timer.paint()};
  v.addEventListener('change',e=>{if(e.target.dataset.t)save()});
  v.addEventListener('click',e=>{const b=e.target.closest('[data-pre]');if(b){const [w,br,l]=b.dataset.pre.split(',').map(Number);$('[data-t="work"]',v).value=w;$('[data-t="brk"]',v).value=br;$('[data-t="long"]',v).value=l;save()}});
  $('#tGo').onclick=()=>Timer.st.running?Timer.pause():Timer.start();$('#tSkip').onclick=()=>Timer.skip();$('#tReset').onclick=()=>Timer.reset();
  $('#tTest').onclick=()=>{Timer.ctx();Timer.melody(Timer.cfg().sound)};
  Timer.paint();
}
// ---- app5-planning.js
/* ===== Planning modifiable : génération, édition bloc par bloc, glisser-déposer, report, annulation, agenda avec alarmes ===== */
const ACTS=[['rappels','Rappels + cours (lecture active)'],['cours','Cours'],['exos','Exercices corrigés'],['flash','Flashcards + quiz'],['quiz','Quiz'],['video','Vidéo ou audio du cours'],['audio','Cours audio'],['annales','Annales du chapitre'],['express','Révision express'],['libre','Tâche libre']];
const TABKEYS=['rappels','cours','audio','video','flash','quiz','exos','annales'];
function planCfg(){
  const d={start:todayISO(),end:'2027-01-12',hours:5,startHour:'09:00',block:50,pause:10,off:['2026-12-24','2026-12-25','2026-12-31','2027-01-01'],w:{mt1d:5,ps1b:4,pm1b:4,ge00:2,cm1b:3,if1b:3},inc:{mt1d:true,ps1b:true,pm1b:true,ge00:true,cm1b:true,if1b:true}};
  const s=Store.get('plan',{}).cfg||{};return {...d,...s,w:{...d.w,...(s.w||{})},inc:{...d.inc,...(s.inc||{})}};
}
const newId=()=>'b'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
function tmin(s){const m=String(s||'').match(/(\d{1,2})\s*[h:]\s*(\d{0,2})/);return m?(+m[1])*60+(+(m[2]||0)):0}
function tfmt(n){n=clamp(Math.round(n),0,23*60+59);return pad(Math.floor(n/60))+'h'+pad(n%60)}
function tval(s){const n=tmin(s);return pad(Math.floor(n/60))+':'+pad(n%60)}
function addDays(iso,n){const d=parseISO(iso);d.setDate(d.getDate()+n);return todayISO(d)}
function fmtMin(m){m=Math.round(m);const h=Math.floor(m/60),r=m%60;return h?h+' h'+(r?' '+pad(r):''):r+' min'}
function actName(a){const x=ACTS.find(z=>z[0]===a);return x?x[1]:''}
function chOf(it){const d=it&&it.ue&&DATA[it.ue];return d&&it.ch?d.chapters.find(c=>c.id===it.ch)||null:null}
function itemHref(it){if(!it.ue)return '#planning';const tab=TABKEYS.includes(it.act)?it.act:'';return '#'+it.ue+(it.ch?'-'+it.ch+(tab?'-'+tab:''):'')}
function itemTitle(it){if(it.t)return it.t;const c=chOf(it);if(c)return c.num+' · '+(c.short||c.title);if(!it.ue)return 'Tâche libre';const code=UE(it.ue).code;return it.act==='express'?'Révision express '+code:it.act==='annales'?'Annales de '+code:'Révision de '+code}
function itemSub(it){return it.s?it.s:actName(it.act)}
function itemLabel(it){return (it.ue?UE(it.ue).code+' — ':'')+itemTitle(it)}
function byTime(a,b){return tmin(a.time)-tmin(b.time)}
function examsOn(iso){const out=[];UES.forEach(u=>{const e=examOf(u);if(e.date===iso)out.push({id:u.id,code:u.code,label:e.label,start:e.start,end:e.end,room:e.room});(u.extra||[]).forEach(x=>{if(x.date===iso)out.push({id:u.id,code:u.code,label:x.label,start:'',end:'',room:''})})});return out.sort((a,b)=>tmin(a.start||'00:00')-tmin(b.start||'00:00'))}

/* ancien format {cfg, plan:[{iso,off,items:[{time,ue,t,s,h}],exams}], done:{'iso|k':true}} → {v:2, cfg, days:[{iso,off,items:[{id,time,dur,ue,ch,act,t,s,h,done}]}]} */
function planGet(){
  const st=Store.get('plan',{});
  if(st&&st.v===2)return st;
  if(!st||!Array.isArray(st.plan))return st||{};
  const dn=st.done||{};const blk=+(st.cfg&&st.cfg.block)||50;
  const days=st.plan.map(p=>({iso:p.iso,off:!!p.off,items:(p.items||[]).map((it,k)=>{
    const [uid,cid,tab]=String(it.h||'').replace(/^#/,'').split('-');const known=!!UE(uid);
    const act=it.free?'libre':(tab&&TABKEYS.includes(tab)?tab:(/^Révision express/.test(it.t||'')?'express':'libre'));
    return {id:newId(),time:it.time||'09h00',dur:blk,ue:it.free?null:(it.ue||(known?uid:null)),ch:it.free||!known?'':(cid||''),act,t:it.t||'',s:it.s||'',h:it.h||'',free:!!it.free,done:!!dn[p.iso+'|'+k]};
  })}));
  const n={v:2,cfg:st.cfg||planCfg(),days};Store.s.plan=n;Store.save(false);return n;
}
function settle(day,from,cfg){const its=day.items;for(let i=Math.max(1,from);i<its.length;i++){const p=its[i-1];const end=tmin(p.time)+(+p.dur||cfg.block)+(+cfg.pause||0);if(tmin(its[i].time)<end)its[i].time=tfmt(end)}}
function placeAt(day,it,idx,cfg){
  day.items.sort(byTime);idx=clamp(idx,0,day.items.length);
  const prev=day.items[idx-1],next=day.items[idx];let t;
  if(prev)t=tmin(prev.time)+(+prev.dur||cfg.block)+(+cfg.pause||0);
  else if(next)t=Math.max(6*60,tmin(next.time)-(+it.dur||cfg.block)-(+cfg.pause||0));
  else t=tmin(cfg.startHour);
  it.time=tfmt(t);day.items.splice(idx,0,it);settle(day,idx+1,cfg);
}
/* place des blocs non faits sur les prochains jours de travail, avant l’épreuve de leur matière ; renvoie ceux qui n’ont pas trouvé de place */
function redistribute(st,items,afterIso,cfg){
  const slots=Math.max(1,Math.floor(cfg.hours*60/(cfg.block+cfg.pause)+0.2));const today=todayISO();const left=[];
  items.forEach(it=>{
    const lim=(it.ue&&examOf(UE(it.ue)).date)||'9999-12-31';
    const tgt=st.days.find(d=>d.iso>afterIso&&d.iso>=today&&!d.off&&d.iso<lim&&(d.items.some(x=>x.free&&!x.done)||d.items.filter(x=>!x.free).length<slots+1));
    if(!tgt){left.push(it);return}
    const n={...it,done:false,moved:it.from||afterIso};delete n.from;
    const k=tgt.items.findIndex(x=>x.free&&!x.done);
    if(k>=0){n.time=tgt.items[k].time;tgt.items.splice(k,1);tgt.items.push(n);tgt.items.sort(byTime);settle(tgt,0,cfg)}
    else placeAt(tgt,n,tgt.items.length,cfg);
  });
  return left;
}
const Plan={
  undo:[],
  day(st,iso){return (st.days||[]).find(d=>d.iso===iso)},
  find(st,iso,id){const d=this.day(st,iso);return d?{d,it:d.items.find(x=>x.id===id)}:{}},
  ensureDay(st,iso){st.days=st.days||[];let d=this.day(st,iso);if(!d){d={iso,off:false,items:[]};st.days.push(d);st.days.sort((a,b)=>a.iso.localeCompare(b.iso))}return d},
  doneCount(){const st=planGet();return (st.days||[]).reduce((a,d)=>a+d.items.filter(i=>i.done&&!i.free).length,0)},
  /* toute modification passe ici : copie, changement, sauvegarde, annulation possible */
  edit(fn,msg){
    const cur=planGet();const st=JSON.parse(JSON.stringify(cur||{}));
    if(fn(st)===false)return false;
    this.undo.push(JSON.stringify(cur||{}));if(this.undo.length>40)this.undo.shift();
    st.v=2;Store.set('plan',st);Gam.check();Notify.soon();
    if(msg)toast(msg,4000,['Annuler',()=>{this.back();planRefresh()}]);
    return true;
  },
  back(){const s=this.undo.pop();if(!s){toast('Rien à annuler');return false}Store.set('plan',JSON.parse(s));toast('Modification annulée');return true},
  setDone(iso,id,on){this.edit(st=>{const {it}=this.find(st,iso,id);if(!it)return false;it.done=on;if(on&&!it.xp){it.xp=1;setTimeout(()=>Gam.award(10,'Bloc terminé'),0)}});planRefresh()},
  move(fromIso,id,toIso,idx){const cfg=planCfg();this.edit(st=>{const src=this.day(st,fromIso);if(!src)return false;const k=src.items.findIndex(x=>x.id===id);if(k<0)return false;const it=src.items.splice(k,1)[0];const dst=this.ensureDay(st,toIso);dst.off=false;placeAt(dst,it,idx,cfg)},fromIso===toIso?'Bloc déplacé':'Bloc déplacé au '+frDate(parseISO(toIso)));planRefresh()},
  later(iso){const cfg=planCfg();let n=0,k=0;const ok=this.edit(st=>{const d=this.day(st,iso);if(!d)return false;const mv=d.items.filter(i=>!i.done&&!i.free);if(!mv.length)return false;d.items=d.items.filter(i=>i.done||i.free);const left=redistribute(st,mv.map(i=>({...i,from:iso})),iso,cfg);left.forEach(i=>{delete i.from;d.items.push(i)});d.items.sort(byTime);n=mv.length-left.length;k=left.length});
    if(ok){toast((n?n+' bloc'+(n>1?'s':'')+' reporté'+(n>1?'s':''):'Aucun bloc reporté')+(k?' · '+k+' sans place avant l’épreuve':''),5000,['Annuler',()=>{this.back();planRefresh()}])}planRefresh()},
  toggleOff(iso){const cfg=planCfg();let n=0;this.edit(st=>{const d=this.ensureDay(st,iso);st.cfg=st.cfg||cfg;const offs=new Set(st.cfg.off||[]);if(d.off){d.off=false;offs.delete(iso);st.cfg.off=[...offs].sort();return}offs.add(iso);st.cfg.off=[...offs].sort();const mv=d.items.filter(i=>!i.done&&!i.free);d.items=d.items.filter(i=>i.done);const left=redistribute(st,mv.map(i=>({...i,from:iso})),iso,cfg);left.forEach(i=>{delete i.from;d.items.push(i)});n=mv.length-left.length;d.off=true},'');
    const d=this.day(planGet(),iso);toast(d&&d.off?'Jour de repos'+(n?' : '+n+' bloc'+(n>1?'s':'')+' replacé'+(n>1?'s':'')+' sur les jours suivants':''):'Redevenu un jour de travail',4500,['Annuler',()=>{this.back();planRefresh()}]);planRefresh()},
  catchUp(){const cfg=planCfg();const today=todayISO();const cur=planGet();const late=(cur.days||[]).filter(d=>d.iso<today).reduce((a,d)=>a+d.items.filter(i=>!i.done&&!i.free).length,0);
    if(!late){toast('Aucun bloc en retard : tu es à jour !');return}
    let left=0;this.edit(st=>{const mv=[];st.days.forEach(d=>{if(d.iso>=today)return;const keep=[];d.items.forEach(it=>{if(!it.done&&!it.free)mv.push({...it,from:d.iso});else keep.push(it)});d.items=keep});const l=redistribute(st,mv,addDays(today,-1),cfg);left=l.length;l.forEach(it=>{const d=this.day(st,it.from);delete it.from;if(d)d.items.push(it)})});
    toast((late-left)+' bloc'+(late-left>1?'s':'')+' en retard replacé'+(late-left>1?'s':'')+(left?' · '+left+' sans place avant leur épreuve':''),5000,['Annuler',()=>{this.back();planRefresh()}]);planRefresh()}
};

/* ---------- génération ---------- */
function tasksFor(u,n,data,skip){
  const T=[];if(n<=0)return T;
  if(!data){for(let k=0;k<n;k++)T.push({ue:u.id,ch:'',act:k===n-1?'express':'libre',t:k===n-1?'Révision express : fiches et points clés':k%3===2?'Exercices et annales de '+u.code:'Relecture active du cours de '+u.code,s:'Support à ajouter dans le site'});return T}
  let ch=u.planOrder?[...data.chapters].sort((a,b)=>u.planOrder.indexOf(a.id)-u.planOrder.indexOf(b.id)):[...data.chapters];
  const acq=c=>chapProgress(u.id,c)>=0.75;
  const todo=ch.filter(c=>!acq(c)).length?ch.filter(c=>!acq(c)):ch;
  const nExpress=n>=6?1:0;const nAnn=Math.max(0,Math.round((n-nExpress)*0.28));const nCh=n-nExpress-nAnn;
  const per={};const base=Math.floor(nCh/todo.length);let rest=nCh-base*todo.length;todo.forEach(c=>{per[c.id]=base+(rest>0?1:0);rest--});
  const acts=[['rappels','Rappels + cours (lecture active)'],['exos','Exercices corrigés'],['flash','Flashcards + quiz'],['video','Vidéo ou audio du cours'],['annales','Annales du chapitre']];
  const sk={...(skip||{})};
  todo.forEach(c=>{let k=0,made=0;while(made<per[c.id]&&k<14){const a=acts[Math.min(k,acts.length-1)];k++;const sig=u.id+'|'+c.id+'|'+a[0];if(sk[sig]>0){sk[sig]--;continue}T.push({ue:u.id,ch:c.id,act:a[0],t:c.num+' · '+(c.short||c.title),s:a[1]});made++}});
  const ann=ch.filter(c=>c.annales.length);
  for(let k=0;k<nAnn;k++){const c=ann.length?ann[k%ann.length]:ch[k%ch.length];T.push({ue:u.id,ch:c.id,act:'annales',t:'Annales : '+(c.short||c.title),s:'Sujet en conditions réelles, puis correction'})}
  for(let k=0;k<nExpress;k++)T.push({ue:u.id,ch:'',act:'express',t:'Révision express '+u.code,s:'Flashcards de tous les chapitres + points faibles'});
  return T;
}
function makePlan(cfg,skip){
  const days=[];const s=parseISO(cfg.start),e=parseISO(cfg.end);
  for(let d=new Date(s);d<=e;d.setDate(d.getDate()+1))days.push(new Date(d));
  const slotsPerDay=Math.max(1,Math.floor(cfg.hours*60/(cfg.block+cfg.pause)+0.2));
  const ues=UES.filter(u=>cfg.inc[u.id]);
  const lim={};ues.forEach(u=>{const ed=examDate(u);const dd=ed?new Date(ed):parseISO('2027-01-15');dd.setHours(0,0,0,0);lim[u.id]=dd});
  const plan=days.map(d=>({d,iso:todayISO(d),off:cfg.off.includes(todayISO(d)),slots:[]}));
  const avail=u=>plan.filter(p=>!p.off&&p.d<lim[u.id]).length*slotsPerDay;
  const total=plan.filter(p=>!p.off).length*slotsPerDay;const W=ues.reduce((a,u)=>a+(+cfg.w[u.id]||0),0)||1;
  const target={};ues.forEach(u=>{target[u.id]=Math.min(Math.round(total*(+cfg.w[u.id]||0)/W),Math.round(avail(u)*0.75))});
  const done={};ues.forEach(u=>done[u.id]=0);
  const sub={};ues.forEach(u=>{const x=(u.extra||[]).map(o=>parseISO(o.date)).filter(d=>d>=s).sort((a,b)=>a-b)[0];if(x&&u.planFirst)sub[u.id]={d:x,n:Math.min(target[u.id],u.planFirst*4)}});
  /* alternance : au-delà de 3 blocs d’une même matière dans la journée, on laisse la place aux autres (pratique entrelacée) */
  plan.forEach((p,di)=>{if(p.off)return;let prev=null;const used=new Set();const dayCnt={};
    for(let k=0;k<slotsPerDay;k++){
      let best=null,bs=-1;
      ues.forEach(u=>{if(!(p.d<lim[u.id]))return;const left=target[u.id]-done[u.id];if(left<=0)return;
        const remDays=plan.slice(di).filter(q=>!q.off&&q.d<lim[u.id]).length;const rem=Math.max(1,remDays*slotsPerDay-k);
        let sc=left/rem;const sb=sub[u.id];if(sb&&p.d<sb.d&&done[u.id]<sb.n){const r2=Math.max(1,plan.slice(di).filter(q=>!q.off&&q.d<sb.d).length*slotsPerDay-k);sc=Math.max(sc,(sb.n-done[u.id])/r2)}if(u.id===prev)sc*=1.25;if(!used.has(u.id)&&used.size>=3)sc*=0.2;
        const dd=Math.round((lim[u.id]-p.d)/864e5);if(dd===1)sc*=3;
        if((dayCnt[u.id]||0)>=3)sc*=0.3;
        if(sc>bs){bs=sc;best=u}});
      if(!best){p.slots.push(null);continue}
      p.slots.push(best.id);done[best.id]++;used.add(best.id);prev=best.id;dayCnt[best.id]=(dayCnt[best.id]||0)+1;
    }});
  const queues={};ues.forEach(u=>{queues[u.id]=tasksFor(u,done[u.id],DATA[u.id],skip);queues[u.id].i=0});
  const h0=tmin(cfg.startHour||'09:00');
  return plan.map(p=>{
    const busy=examsOn(p.iso).filter(x=>x.start).map(x=>[tmin(x.start)-45,(x.end?tmin(x.end):tmin(x.start)+120)+30]);
    let t=h0,lunch=false;const items=[];
    p.slots.forEach(id=>{
      if(!lunch&&t>=12*60&&t<14*60&&cfg.hours>4){t+=60;lunch=true}
      busy.forEach(([a,b])=>{if(t<b&&t+cfg.block>a){t=b;if(t>=12*60)lunch=true}});
      if(t+cfg.block>22*60)return;
      const base={id:newId(),time:tfmt(t),dur:cfg.block,done:false};t+=cfg.block+cfg.pause;
      if(!id){items.push({...base,free:true,ue:null,ch:'',act:'libre',t:'Créneau libre : rattrapage ou repos',s:''});return}
      const q=queues[id];const task=q[q.i++]||{ue:id,ch:'',act:'libre',t:'Annales et points faibles',s:''};items.push({...base,...task});
    });
    items.forEach(it=>{it.h=it.free?'#minuteur':itemHref(it)});
    return {iso:p.iso,off:p.off,items};
  });
}
/* refaire : « future » garde les jours passés (et aujourd’hui s’il y a déjà des blocs cochés) et ne replanifie pas ce qui est fait */
function regenerate(cfg,mode){
  const today=todayISO();
  return Plan.edit(st=>{
    st.cfg=cfg;
    if(mode==='all'||!Array.isArray(st.days)||!st.days.length){st.days=makePlan(cfg);return}
    const td=st.days.find(d=>d.iso===today);const cut=td&&td.items.some(i=>i.done)?addDays(today,1):today;
    const keep=st.days.filter(d=>d.iso<cut);
    const skip={};keep.forEach(d=>d.items.forEach(it=>{if(it.done&&it.ue&&it.ch){const k=it.ue+'|'+it.ch+'|'+it.act;skip[k]=(skip[k]||0)+1}}));
    const start=cfg.start>cut?cfg.start:cut;
    st.days=keep.concat(start<=cfg.end?makePlan({...cfg,start},skip):[]);
  });
}

/* ---------- prochain bloc, démarrage ---------- */
function nextBlock(){const st=planGet();if(!Array.isArray(st.days))return null;const now=new Date();const iso=todayISO(now);const mins=now.getHours()*60+now.getMinutes();
  for(const d of st.days){if(d.iso<iso||d.off)continue;const its=d.items.filter(i=>!i.free&&!i.done).sort(byTime);
    const c=d.iso===iso?its.find(i=>tmin(i.time)+(+i.dur||50)>mins):its[0];if(c)return {iso:d.iso,it:c,today:d.iso===iso}}return null}
function startBlock(iso,id){const st=planGet();const {it}=Plan.find(st,iso,id);if(!it)return;if(window.QGcx&&QGcx.startPomo){QGcx.startPomo(itemTitle(it),{iso,id,ue:it.ue||null},+it.dur||0);return}
  Timer.reset();Timer.start(itemLabel(it),{iso,id,ue:it.ue||null});toast('Minuteur lancé : '+itemTitle(it));
  const h=it.free?'':(it.h||itemHref(it));if(h&&h!=='#planning'&&h.slice(1)!==location.hash.slice(1))location.hash=h.slice(1)}

/* ---------- affichage ---------- */
function rowHTML(iso,it,ctx={}){
  const u=it.ue&&UE(it.ue);const nx=ctx.next&&ctx.next.id===it.id;
  const href=it.free?'#minuteur':(it.h||itemHref(it));
  return `<div class="blkp${it.done?' done':''}${it.free?' free':''}${nx?' next':''}${u?' c-'+u.id:''}" draggable="${ctx.nodrag?'false':'true'}" data-id="${esc(it.id)}" data-iso="${esc(iso)}">
   ${ctx.nodrag?'':`<span class="grip" title="Glisser pour déplacer">${ic('grip')}</span>`}
   <span class="h">${esc(it.time)}<small>${+it.dur||''} min</small></span>
   ${u?`<span class="badge">${esc(u.code)}</span>`:'<span class="badge nob" aria-hidden="true"></span>'}
   <a class="t" href="${esc(href)}" draggable="false" title="${esc(chOf(it)?chOf(it).num+' · '+chOf(it).title:itemTitle(it))}"><b>${nx?'<span class="nowtag">'+(ctx.next.live?'En cours':'Prochain')+'</span>':''}${u?'<span class="mcode">'+esc(u.code)+'</span>':''}${esc(itemTitle(it))}</b><small>${esc(itemSub(it))}${it.moved?' · reporté du '+esc(frDate(parseISO(it.moved),false)):''}${it.note?' · '+esc(it.note):''}</small></a>
   <span class="acts">${it.done?'':`<button class="ib" type="button" data-b="go" title="Démarrer avec le minuteur" aria-label="Démarrer ce bloc">${ic('play')}</button>`}<button class="ib" type="button" data-b="edit" title="Modifier, déplacer ou supprimer" aria-label="Modifier ce bloc">${ic('edit')}</button><button class="tick" type="button" data-b="done" aria-pressed="${it.done?'true':'false'}" title="${it.done?'Marquer comme non fait':'Marquer comme fait'}" aria-label="Fait">${ic('check')}</button></span>
  </div>`;
}
function dayHTML(d,ctx){
  const dt=parseISO(d.iso);const today=todayISO();const isT=d.iso===today;const past=d.iso<today;
  const ex=examsOn(d.iso);const its=[...d.items].sort(byTime);const real=its.filter(i=>!i.free);const dn=real.filter(i=>i.done).length;const mins=real.reduce((a,i)=>a+(+i.dur||0),0);
  return `<article class="pday${isT?' today':''}${past?' past':''}${d.off?' off':''}" id="d${d.iso}" data-iso="${d.iso}">
   <header class="pdh"><div class="pdate"><b>${dt.getDate()}</b><span>${isT?'Aujourd’hui':JOURS[dt.getDay()]}<small>${isT?esc(frDate(dt)):MOIS[dt.getMonth()]}</small></span></div>
    <div class="pdmeta">${d.off?'<span class="pill">Repos</span>':real.length?`<span class="pill${dn===real.length?' ok':''}">${dn}/${real.length} bloc${real.length>1?'s':''}</span><span class="muted small">${fmtMin(mins)}</span>`:'<span class="muted small">Aucun bloc</span>'}${past&&!d.off&&dn<real.length?'<span class="pill late">'+(real.length-dn)+' en retard</span>':''}</div>
    <div class="pdact"><button class="ib" type="button" data-d="add" title="Ajouter un bloc ce jour" aria-label="Ajouter un bloc le ${frDate(dt)}">${ic('plus')}</button>${!d.off&&real.some(i=>!i.done)?`<button class="ib" type="button" data-d="later" title="Reporter les blocs non faits sur les jours suivants" aria-label="Reporter les blocs non faits">${ic('arrow')}</button>`:''}<button class="ib${d.off?' on':''}" type="button" data-d="off" title="${d.off?'Repasser en jour de travail':'Passer en jour de repos'}" aria-pressed="${d.off?'true':'false'}" aria-label="Jour de repos">${ic('moon')}</button></div>
   </header>
   ${ex.map(x=>`<div class="exam-mark c-${x.id}"><span class="badge">${esc(x.code)}</span><b>${esc(x.label)}</b><span>${x.start?esc(x.start.replace(':','h'))+(x.end?'–'+esc(x.end.replace(':','h')):''):''}${x.room?' · salle '+esc(x.room):''}</span></div>`).join('')}
   ${d.off?'<p class="pd-off">Jour de repos : profites-en vraiment, tu reviendras plus efficace.</p>':''}
   <div class="plist" data-iso="${d.iso}">${d.off?'':(its.map(it=>rowHTML(d.iso,it,ctx)).join('')||'<p class="pempty">Glisse un bloc ici ou ajoute-en un.</p>')}</div>
  </article>`;
}
function planKpis(st){
  const days=st.days||[];const today=todayISO();const items=days.flatMap(d=>d.off?[]:d.items.filter(i=>!i.free));const dn=items.filter(i=>i.done).length;
  const late=days.filter(d=>d.iso<today&&!d.off).reduce((a,d)=>a+d.items.filter(i=>!i.free&&!i.done).length,0);const work=days.filter(d=>!d.off&&d.items.some(i=>!i.free)).length;
  const pct=items.length?Math.round(dn/items.length*100):0;
  return `<div class="kpi"><b>${work}</b><span>jours de travail</span></div><div class="kpi"><b>${dn}<small> / ${items.length}</small></b><span>blocs faits · ${pct} %</span><i class="kbar"><i style="width:${pct}%"></i></i></div><div class="kpi${late?' warn':''}"><b>${late}</b><span>${late?'en retard':'aucun retard'}</span></div>`;
}
function stripHTML(st){const today=todayISO();return (st.days||[]).map(d=>{const dt=parseISO(d.iso);const real=d.items.filter(i=>!i.free);const dn=real.filter(i=>i.done).length;const ex=examsOn(d.iso);
  return `<button type="button" class="sd${d.iso===today?' today':''}${d.off?' off':''}${d.iso<today?' past':''}" data-jump="${d.iso}" title="${esc(frDate(dt))}${ex.length?' · épreuve '+esc(ex.map(x=>x.code).join(', ')):''}"><span class="sw">${JOURS[dt.getDay()].slice(0,3)}</span><b>${dt.getDate()}</b><span class="sbar"><i style="width:${real.length?Math.round(dn/real.length*100):0}%"></i></span>${ex.length?`<span class="sx">${ex.map(x=>`<i class="c-${x.id}"></i>`).join('')}</span>`:''}</button>`}).join('')}
function renderPlanAll(){
  const st=planGet();const out=$('#pout');if(!out)return;const has=Array.isArray(st.days)&&st.days.length>0;
  const nx=nextBlock();const ctx={next:nx&&nx.today?{id:nx.it.id,live:tmin(nx.it.time)<=new Date().getHours()*60+new Date().getMinutes()}:null};
  const k=$('#pkpi');if(k)k.innerHTML=has?planKpis(st):'';
  const s=$('#pstrip');if(s)s.innerHTML=has?stripHTML(st):'';
  const g=$('.pl-grid');if(g)g.classList.toggle('noplan',!has);
  const tools=$('#ptools');if(tools)tools.hidden=!has;const u=$('#pUndo');if(u)u.disabled=!Plan.undo.length;
  out.innerHTML=has?st.days.map(d=>dayHTML(d,ctx)).join(''):`<div class="empty big-empty">${ic('cal')}<h3>Ton planning apparaîtra ici</h3><p>Règle tes jours et tes heures dans « Créer mon planning », puis génère-le. Tu pourras ensuite tout modifier bloc par bloc.</p></div>`;
}
function renderToday(box){
  const st=planGet();
  if(!Array.isArray(st.days)||!st.days.length){box.innerHTML=`<div class="empty">Génère ton planning pour voir ici les blocs du jour.<br><a class="primary" style="margin-top:12px" href="#planning">Créer mon planning</a></div>`;return}
  const d=st.days.find(x=>x.iso===todayISO());const nx=nextBlock();
  if(!d||d.off||!d.items.length){box.innerHTML=`<div class="empty">${d&&d.off?'Jour de repos aujourd’hui.':'Aucun bloc prévu aujourd’hui.'}${nx?'<br>Prochain bloc : '+esc(frDate(parseISO(nx.iso)))+' à '+esc(nx.it.time)+'.':''}</div>`;return}
  const ctx={nodrag:true,next:nx&&nx.today?{id:nx.it.id,live:tmin(nx.it.time)<=new Date().getHours()*60+new Date().getMinutes()}:null};
  box.innerHTML=`<div class="plist today-list" data-iso="${d.iso}">${[...d.items].sort(byTime).map(it=>rowHTML(d.iso,it,ctx)).join('')}</div>`;
  box.onclick=e=>{const b=e.target.closest('[data-b]');if(b)rowAction(b)};
}
function planRefresh(){if($('#pout'))renderPlanAll();const tb=$('#todayBox');if(tb)renderToday(tb);const u=$('#pUndo');if(u)u.disabled=!Plan.undo.length;Notify.soon()}
function rowAction(b){const r=b.closest('.blkp');if(!r)return;const iso=r.dataset.iso,id=r.dataset.id,a=b.dataset.b;
  if(a==='done')Plan.setDone(iso,id,b.getAttribute('aria-pressed')!=='true');else if(a==='edit')editBlock(iso,id);else if(a==='go')startBlock(iso,id)}

/* ---------- fenêtre d’édition d’un bloc ---------- */
function editBlock(iso,id){
  const st=planGet();const cfg=planCfg();const ex=id?Plan.find(st,iso,id).it:null;if(id&&!ex)return;
  const day=Plan.day(st,iso);const last=day?[...day.items].sort(byTime).pop():null;
  const firstUe=(UES.find(u=>cfg.inc[u.id]&&u.content)||UES[0]).id;
  const it=ex?{...ex}:{id:newId(),time:last?tfmt(tmin(last.time)+(+last.dur||cfg.block)+cfg.pause):tfmt(tmin(cfg.startHour)),dur:cfg.block,ue:firstUe,ch:nextChapter(firstUe),act:'rappels',t:'',s:'',done:false};
  const body=modal(`<form id="bf" class="bform"><div class="row"><h2 style="margin:0">${ex?'Modifier le bloc':'Nouveau bloc'}</h2><span class="spacer"></span><button class="icon" type="button" data-close aria-label="Fermer">${ic('x')}</button></div>
   <label class="f">Matière<select name="ue" id="bf-ue"><option value="">Aucune (tâche libre)</option>${UES.map(u=>`<option value="${u.id}"${u.id===it.ue?' selected':''}>${esc(u.code)} · ${esc(u.name)}</option>`).join('')}</select></label>
   <label class="f">Chapitre<select name="ch" id="bf-ch"></select></label>
   <label class="f">Activité<select name="act" id="bf-act">${ACTS.map(([k,n])=>`<option value="${k}"${k===(it.free?'libre':it.act)?' selected':''}>${esc(n)}</option>`).join('')}</select></label>
   <label class="f">Intitulé <span class="muted small">laisse vide pour le titre automatique</span><input type="text" name="t" id="bf-t" value="${esc(it.custom?it.t:'')}"></label>
   <div class="g3f"><label class="f">Jour<input type="date" name="iso" id="bf-iso" value="${esc(iso)}"></label><label class="f">Heure<input type="time" name="time" id="bf-time" value="${tval(it.time)}"></label><label class="f">Durée (min)<input type="number" name="dur" id="bf-dur" min="5" max="240" step="5" value="${+it.dur||cfg.block}"></label></div>
   <label class="f">Note <span class="muted small">facultatif</span><input type="text" name="note" id="bf-note" value="${esc(it.note||'')}" placeholder="Ex. : refaire l’exercice 3 du TD"></label>
   <label class="chk"><input type="checkbox" name="done" id="bf-done"${it.done?' checked':''}> Bloc terminé</label>
   <div class="row"><button class="primary" type="submit">${ic('check')} Enregistrer</button>${ex?`<button class="btn" type="button" data-bf="dup">${ic('copy')} Dupliquer</button><button class="btn danger" type="button" data-bf="del">${ic('trash')} Supprimer</button>`:''}<span class="spacer"></span><button class="ghost" type="button" data-close>Annuler</button></div>
  </form>`);
  const f=$('#bf',body);
  const updPh=()=>{f.t.placeholder=itemTitle({ue:f.ue.value||null,ch:f.ch.value,act:f.act.value,t:''})};
  const fillCh=()=>{const u=f.ue.value;const d=u&&DATA[u];f.ch.innerHTML=d?'<option value="">Toute la matière</option>'+d.chapters.map(c=>`<option value="${esc(c.id)}"${c.id===it.ch?' selected':''}>${esc(c.num)} · ${esc(c.title)}</option>`).join(''):'<option value="">—</option>';f.ch.disabled=!d;updPh()};
  f.ue.onchange=()=>{it.ch=f.ue.value?nextChapter(f.ue.value):'';fillCh()};f.ch.onchange=updPh;f.act.onchange=updPh;fillCh();
  const close=()=>{$('#modal').hidden=true};
  f.onsubmit=e=>{e.preventDefault();const tt=f.t.value.trim();
    const n={...it,ue:f.ue.value||null,ch:f.ue.value?f.ch.value:'',act:f.act.value,dur:clamp(+f.dur.value||cfg.block,5,480),note:f.note.value.trim(),done:f.done.checked,free:false,custom:!!tt,t:tt,s:'',time:tfmt(tmin(f.time.value||'09:00'))};n.h=itemHref(n);delete n.moved;
    const niso=f.iso.value||iso;
    Plan.edit(s=>{if(ex){const d0=Plan.day(s,iso);if(d0)d0.items=d0.items.filter(x=>x.id!==it.id)}const d1=Plan.ensureDay(s,niso);d1.off=false;d1.items.push(n);d1.items.sort(byTime);if(n.done&&!n.xp){n.xp=1;setTimeout(()=>Gam.award(10,'Bloc terminé'),0)}},ex?(niso!==iso?'Bloc déplacé au '+frDate(parseISO(niso)):'Bloc modifié'):'Bloc ajouté');
    close();planRefresh()};
  body.onclick=e=>{const b=e.target.closest('[data-bf]');if(!b)return;
    if(b.dataset.bf==='del'){Plan.edit(s=>{const d0=Plan.day(s,iso);if(!d0)return false;d0.items=d0.items.filter(x=>x.id!==it.id)},'Bloc supprimé');close();planRefresh()}
    else if(b.dataset.bf==='dup'){Plan.edit(s=>{const d0=Plan.day(s,iso);if(!d0)return false;placeAt(d0,{...ex,id:newId(),done:false,xp:0},d0.items.length,cfg)},'Bloc dupliqué');close();planRefresh()}};
}
function nextChapter(uid){const d=DATA[uid];if(!d)return '';const u=UE(uid);const ch=u.planOrder?[...d.chapters].sort((a,b)=>u.planOrder.indexOf(a.id)-u.planOrder.indexOf(b.id)):d.chapters;const c=ch.find(x=>chapProgress(uid,x)<0.75)||ch[0];return c?c.id:''}

/* ---------- page planning ---------- */
function planForm(cfg,has){return `<form id="pf" class="pform">
  <div class="g2f"><label class="f">Premier jour<input type="date" name="start" id="pf-start" value="${esc(cfg.start)}"></label><label class="f">Dernier jour<input type="date" name="end" id="pf-end" value="${esc(cfg.end)}"></label>
  <label class="f">Heures par jour<input type="number" name="hours" id="pf-hours" min="1" max="12" step="0.5" value="${+cfg.hours}"></label><label class="f">Je commence à<input type="time" name="startHour" id="pf-sh" value="${esc(cfg.startHour)}"></label>
  <label class="f">Bloc (min)<input type="number" name="block" id="pf-block" min="20" max="120" step="5" value="${+cfg.block}"></label><label class="f">Pause (min)<input type="number" name="pause" id="pf-pause" min="0" max="40" step="5" value="${+cfg.pause}"></label></div>
  <label class="f">Jours de repos <span class="muted small">dates séparées par des virgules</span><input type="text" name="off" id="pf-off" value="${esc(cfg.off.join(', '))}"></label>
  <div class="pf-ues"><b>Matières, priorité et épreuve</b><p class="muted small" style="margin:2px 0 6px">Priorité de 1 (léger) à 5 (beaucoup de travail). Corrige une date si elle a changé.</p>
   ${UES.map(u=>{const e=examOf(u);return `<div class="pf-ue c-${u.id}"><label class="chk"><input type="checkbox" name="inc_${u.id}" id="pf-inc-${u.id}"${cfg.inc[u.id]?' checked':''}><span class="badge">${esc(u.code)}</span></label><label class="f pf-w">Priorité <b data-wv="${u.id}">${+cfg.w[u.id]}</b><input type="range" min="1" max="5" step="1" name="w_${u.id}" id="pf-w-${u.id}" value="${+cfg.w[u.id]}"></label><label class="f">Épreuve<input type="date" name="d_${u.id}" id="pf-d-${u.id}" value="${esc(e.date||'')}"></label><label class="f">Heure<input type="time" name="h_${u.id}" id="pf-h-${u.id}" value="${esc(e.start||'')}"></label></div>`}).join('')}</div>
  ${has?`<fieldset class="pf-mode"><legend>Et ce qui est déjà planifié ?</legend><label class="chk"><input type="radio" name="mode" value="future" checked> Refaire à partir d’aujourd’hui : je garde les jours passés et tout ce qui est coché</label><label class="chk"><input type="radio" name="mode" value="all"> Tout recommencer depuis le premier jour</label></fieldset>`:''}
  <button class="primary wide" type="submit">${ic('cal')} ${has?'Refaire mon planning':'Générer mon planning'}</button>
 </form>`}
async function viewPlanning(v){
  await Promise.all(UES.filter(u=>u.content).map(u=>loadUE(u.id).catch(()=>null)));
  CTX={ue:null,ch:null};
  const st=planGet();const cfg=planCfg();const has=Array.isArray(st.days)&&st.days.length>0;
  v.innerHTML=`<section class="band pl-head"><div class="wrap">
    <div class="pl-title"><div><h1>Planning de révision</h1><p class="lede">${has?'Ton emploi du temps jusqu’aux finaux. Déplace, modifie, ajoute ou coche chaque bloc : tout est enregistré, et « Annuler » rattrape une fausse manip.':'Indique tes jours et ton temps de travail : je répartis les chapitres de chaque matière avant son épreuve, je garde des annales pour la fin et une révision express la veille.'}</p></div><div class="pl-kpis" id="pkpi"></div></div>
    <div class="pl-tools" id="ptools">
     <button class="primary" type="button" data-p="add">${ic('plus')} Ajouter un bloc</button>
     <button class="btn" type="button" data-p="catch">${ic('refresh')} Rattraper les retards</button>
     <button class="btn" type="button" data-p="redo">${ic('cal')} Refaire le planning</button>
     <button class="btn" type="button" data-p="undo" id="pUndo">${ic('undo')} Annuler</button>
     <span class="spacer"></span>
     <button class="ghost" type="button" data-p="copy">${ic('copy')} Copier</button>
     <button class="ghost" type="button" data-p="ics">${ic('download')} Agenda (.ics)</button>
    </div>
    <div class="strip" id="pstrip" aria-label="Jours du planning"></div>
  </div></section>
  <section class="band pl-body"><div class="wrap pl-grid${has?'':' noplan'}">
    <div id="pout" class="pout"></div>
    <aside class="pl-side">
      <details class="card pl-cfg" id="pcfg"${has?'':' open'}><summary><span><b>${has?'Refaire le planning':'Créer mon planning'}</b><span class="muted small">jours, heures, matières, dates d’épreuve</span></span>${ic('down')}</summary>${planForm(cfg,has)}</details>
      <div class="card notif" id="notifCard"></div>
      <p class="note">Glisse un bloc par sa poignée pour le déplacer, même vers un autre jour, ou ouvre-le avec le crayon pour tout changer. Ctrl + Z annule la dernière modification.</p>
    </aside>
  </div></section>`;
  const f=$('#pf',v);
  f.addEventListener('input',e=>{const m=e.target.name&&e.target.name.match(/^w_(\w+)$/);if(m)$('[data-wv="'+m[1]+'"]',f).textContent=e.target.value});
  f.onsubmit=e=>{e.preventDefault();const fd=new FormData(f);
    const c={start:fd.get('start'),end:fd.get('end'),hours:clamp(+fd.get('hours')||5,0.5,14),startHour:fd.get('startHour')||'09:00',block:clamp(+fd.get('block')||50,10,180),pause:clamp(+fd.get('pause')||0,0,60),off:String(fd.get('off')||'').split(/[,;\s]+/).filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x)),w:{},inc:{}};
    const exo={...Store.get('exams',{})};
    UES.forEach(u=>{c.w[u.id]=+fd.get('w_'+u.id)||3;c.inc[u.id]=!!fd.get('inc_'+u.id);const dd=fd.get('d_'+u.id)||'',hh=fd.get('h_'+u.id)||'';if(dd!==(u.exam.date||'')||hh!==(u.exam.start||''))exo[u.id]={date:dd,start:hh};else delete exo[u.id]});
    if(!c.start||!c.end||parseISO(c.end)<parseISO(c.start)){toast('Vérifie les dates de début et de fin');return}
    if(!UES.some(u=>c.inc[u.id])){toast('Coche au moins une matière');return}
    Store.s.exams=exo;regenerate(c,fd.get('mode')||'all');
    const n=(planGet().days||[]).filter(x=>!x.off&&x.items.some(i=>!i.free)).length;
    viewPlanning(v).then(()=>toast('Planning prêt : '+n+' jours de travail',4500,['Annuler',()=>{Plan.back();viewPlanning(v)}]));};
  $('#ptools',v).onclick=async e=>{const b=e.target.closest('[data-p]');if(!b||b.disabled)return;const a=b.dataset.p;const s=planGet();
    if(a==='add'){const nx=nextBlock();editBlock(nx?nx.iso:todayISO(),null)}
    else if(a==='catch')Plan.catchUp();
    else if(a==='redo'){const d=$('#pcfg',v);d.open=true;d.scrollIntoView({behavior:'smooth',block:'start'})}
    else if(a==='undo'){if(Plan.back())planRefresh()}
    else if(a==='copy'){try{await navigator.clipboard.writeText(planText(s));toast('Planning copié')}catch(err){toast('Copie refusée par le navigateur')}}
    else if(a==='ics')exportICS()};
  $('#pstrip',v).onclick=e=>{const b=e.target.closest('[data-jump]');if(!b)return;const t=$('#d'+b.dataset.jump);if(t)t.scrollIntoView({behavior:'smooth',block:'start'})};
  bindPlanList($('#pout',v));
  renderPlanAll();paintNotifPanels();
  if(has){const i=st.days.findIndex(d=>d.iso===todayISO());if(i>0){const t=$('#d'+todayISO());if(t)setTimeout(()=>t.scrollIntoView({block:'start',behavior:'smooth'}),250)}const sc=$('#pstrip .today');if(sc)sc.scrollIntoView({inline:'center',block:'nearest'})}
}
function bindPlanList(box){
  box.addEventListener('click',e=>{const b=e.target.closest('[data-b]');if(b){rowAction(b);return}
    const d=e.target.closest('[data-d]');if(!d)return;const iso=d.closest('.pday').dataset.iso;const a=d.dataset.d;
    if(a==='add')editBlock(iso,null);else if(a==='later')Plan.later(iso);else if(a==='off')Plan.toggleOff(iso)});
  let drag=null;
  const clear=()=>$$('.drop-before,.drop-after,.drop-in',box).forEach(x=>x.classList.remove('drop-before','drop-after','drop-in'));
  const spot=(list,y)=>{const rows=$$('.blkp',list).filter(r=>!(drag&&r.dataset.id===drag.id));let i=rows.findIndex(r=>{const q=r.getBoundingClientRect();return y<q.top+q.height/2});if(i<0)i=rows.length;return {rows,i}};
  box.addEventListener('dragstart',e=>{const r=e.target.closest('.blkp');if(!r||r.getAttribute('draggable')!=='true')return;drag={iso:r.dataset.iso,id:r.dataset.id};r.classList.add('dragging');try{e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',drag.id)}catch(err){}});
  box.addEventListener('dragend',()=>{drag=null;$$('.dragging',box).forEach(x=>x.classList.remove('dragging'));clear()});
  box.addEventListener('dragover',e=>{if(!drag)return;const list=e.target.closest('.plist');if(!list||list.closest('.off'))return;e.preventDefault();try{e.dataTransfer.dropEffect='move'}catch(err){}clear();const {rows,i}=spot(list,e.clientY);if(rows[i])rows[i].classList.add('drop-before');else if(rows.length)rows[rows.length-1].classList.add('drop-after');else list.classList.add('drop-in')});
  box.addEventListener('drop',e=>{if(!drag)return;const list=e.target.closest('.plist');if(!list||list.closest('.off'))return;e.preventDefault();const {i}=spot(list,e.clientY);const from=drag;drag=null;clear();Plan.move(from.iso,from.id,list.dataset.iso,i)});
}
function planText(st){return (st.days||[]).map(d=>{const ex=examsOn(d.iso);return frDate(parseISO(d.iso))+(d.off?' — repos':'')+'\n'+ex.map(x=>'  ★ ÉPREUVE '+x.code+' '+(x.start||'')+' '+x.label).join('\n')+(ex.length?'\n':'')+(d.off?'':[...d.items].sort(byTime).map(it=>'  '+it.time+'  '+(it.done?'[x] ':'[ ] ')+itemLabel(it)+(itemSub(it)?' ('+itemSub(it)+')':'')).join('\n'))}).join('\n\n')}

/* ---------- agenda .ics avec alarmes (le téléphone sonne même site fermé) ---------- */
function makeICS(st){
  const cfg=planCfg();const lead=+Notify.cfg().lead||0;
  const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Finaux A26//Planning//FR','CALSCALE:GREGORIAN','METHOD:PUBLISH','X-WR-CALNAME:Révisions finaux A26'];
  const now=new Date();const stamp=now.getUTCFullYear()+pad(now.getUTCMonth()+1)+pad(now.getUTCDate())+'T'+pad(now.getUTCHours())+pad(now.getUTCMinutes())+pad(now.getUTCSeconds())+'Z';
  const tx=s=>String(s||'').replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n');
  const dt=(iso,m)=>iso.replace(/-/g,'')+'T'+pad(Math.floor(m/60))+pad(m%60)+'00';
  const alarm=(txt,trig)=>['BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+tx(txt),'TRIGGER:'+trig,'END:VALARM'];
  (st.days||[]).forEach(d=>{if(d.off)return;const its=[...d.items].filter(i=>!i.free).sort(byTime);its.forEach((it,k)=>{const a=tmin(it.time),b=a+(+it.dur||cfg.block);const sum=itemLabel(it);
    L.push('BEGIN:VEVENT','UID:'+it.id+'@finaux-a26','DTSTAMP:'+stamp,'DTSTART:'+dt(d.iso,a),'DTEND:'+dt(d.iso,Math.min(b,23*60+59)),'SUMMARY:'+tx(sum),'DESCRIPTION:'+tx(itemSub(it)+(it.note?' — '+it.note:'')),...alarm('C’est l’heure : '+sum,lead?'-PT'+lead+'M':'PT0S'));
    if(k===0)L.push(...alarm('Il faut commencer à travailler : '+its.length+' bloc'+(its.length>1?'s':'')+' aujourd’hui','-PT'+(lead+15)+'M'));
    L.push('END:VEVENT')})});
  UES.forEach(u=>{const e=examOf(u);if(!e.date)return;const a=e.start?tmin(e.start):8*60,b=e.end?tmin(e.end):a+120;
    L.push('BEGIN:VEVENT','UID:exam-'+u.id+'@finaux-a26','DTSTAMP:'+stamp,'DTSTART:'+dt(e.date,a),'DTEND:'+dt(e.date,b),'SUMMARY:'+tx('ÉPREUVE '+u.code+' – '+e.label),'LOCATION:'+tx(e.room||''),...alarm('Demain : épreuve de '+u.code,'-P1D'),...alarm('Épreuve de '+u.code+' dans 2 h','-PT2H'),'END:VEVENT')});
  L.push('END:VCALENDAR');
  const enc=new TextEncoder();const fold=l=>{if(enc.encode(l).length<=75)return l;let out=[],cur='',n=0;for(const ch of l){const w=enc.encode(ch).length;if(n+w>(out.length?74:75)){out.push(cur);cur='';n=0}cur+=ch;n+=w}out.push(cur);return out.join('\r\n ')};
  return L.map(fold).join('\r\n');
}
async function exportICS(){const st=planGet();if(!Array.isArray(st.days)||!st.days.length){toast('Génère d’abord ton planning');return}
  const ics=makeICS(st);const dl=await cap('downloads');
  if(dl){try{await dl.save({filename:'planning-revisions-A26.ics',data:ics});toast('Fichier .ics proposé : ouvre-le pour l’ajouter à ton agenda',5000);return}catch(e){toast('Téléchargement annulé');return}}
  try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([ics],{type:'text/calendar'}));a.download='planning-revisions-A26.ics';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},5000);toast('Fichier planning-revisions-A26.ics téléchargé : ouvre-le pour l’ajouter à ton agenda',5000);return}catch(e){}
  try{await navigator.clipboard.writeText(ics);toast('Contenu .ics copié : colle-le dans un fichier « planning.ics »',5000)}catch(e){toast('Export indisponible ici')}}
// ---- app4-tools.js
/* ===== Grille ECA, calcul (parseur), générateurs d'exercices, circuits, courbes, questions en direct, démarrage ===== */

/* ---------- grille ECA (codage des réponses) ---------- */
function ecaParse(parts){ // [label, type, value, options]
  const [label,type,value,opts]=[parts[0]||'',(parts[1]||'int').trim(),(parts[2]||'').trim(),parts[3]||''];
  const o={};opts.split(/\s+/).forEach(t=>{const m=t.match(/^(\w+)=(.+)$/);if(m)o[m[1]]=m[2];else if(t)o[t]=true});
  return {label,type,value,o};
}
function ecaExpected(spec){ // -> {rows:[{id,label,choices,ans}], comma:idx, desc}
  const {type,value,o}=spec;const rows=[];let desc='';
  const digitsRow=(id,ans,label='')=>rows.push({id,label,choices:'0123456789'.split(''),ans:String(ans)});
  const signRow=(id,neg,label='signe')=>rows.push({id,label,choices:['+','−'],ans:neg?'−':'+',sign:true});
  if(type==='vf'){rows.push({id:'vf',label:'',choices:['Faux','Vrai'],ans:/^v/i.test(value)?'Vrai':'Faux'});desc=rows[0].ans}
  else if(type==='qcm'){const ch=(o.options||'1,2,3,4,5,6').split(',');const ans=value.split(',');rows.push({id:'q',label:'',choices:ch,ans:ans[0],multi:ans});desc='case '+ans.join(' et ')}
  else if(type==='int'){const n=+o.digits||2;let v=Math.round(Number(value));const neg=v<0;const s=String(Math.abs(v)).padStart(n,'0');if(o.sign)signRow('s',neg);[...s].forEach((c,k)=>digitsRow('d'+k,c));desc=(o.sign?(neg?'−':'+'):'')+s}
  else if(type==='dec'){const a=+o.int||2,b=+o.dec||2;let v=value;let neg=false,ip,dp;
    if(/inf/.test(v)){neg=/^-/.test(v);ip='9'.repeat(a);dp='9'.repeat(b)}else{const x=Number(v);neg=x<0&&Math.abs(x)>=Math.pow(10,-b)/2;const f=Math.abs(x).toFixed(b);[ip,dp]=f.split('.');ip=ip.padStart(a,'0');dp=dp||''}
    if(o.sign)signRow('s',neg);[...ip].forEach((c,k)=>digitsRow('i'+k,c));rows.push({comma:true});[...dp].forEach((c,k)=>digitsRow('f'+k,c));desc=(o.sign?(neg?'−':'+'):'')+ip+','+dp}
  else if(type==='sci'){const m=+o.mant||2,e=+o.exp||2;const x=Number(value);let mant=0,ex=0;
    if(x!==0){ex=Math.floor(Math.log10(Math.abs(x)));mant=Math.abs(x)/Math.pow(10,ex);let r=mant.toFixed(m);if(parseFloat(r)>=10){ex++;mant=mant/10;r=mant.toFixed(m)}mant=r}else mant=(0).toFixed(m);
    const [a,b]=String(mant).split('.');if(o.msign)signRow('ms',x<0,'signe');digitsRow('m0',a);rows.push({comma:true});[...(b||'')].forEach((c,k)=>digitsRow('m'+(k+1),c));
    rows.push({x10:true});signRow('es',ex<0,'exposant');String(Math.abs(ex)).padStart(e,'0').split('').forEach((c,k)=>digitsRow('e'+k,c,'×10^'));desc=(x<0?'−':'')+a+','+(b||'')+' × 10^'+(ex<0?'−':'+')+String(Math.abs(ex)).padStart(e,'0')}
  else if(type==='units'){value.split(/\s+/).filter(Boolean).forEach(t=>{const [u,p]=t.split(':');const n=Number(p);rows.push({id:'u'+u,label:u,choices:['+','−'],ans:n<0?'−':'+',sign:true,unit:u});rows.push({id:'v'+u,label:'',choices:['0','1','2','3','4'],ans:String(Math.abs(n))})});desc=value.split(/\s+/).map(t=>{const [u,p]=t.split(':');return u+'^'+(Number(p)<0?p:'+'+p)}).join(' · ')}
  return {rows,desc};
}
function ecaHTML(parts,key){
  const spec=ecaParse(parts);const ex=ecaExpected(spec);
  let h=`<div class="eca" data-eca="${esc(key)}"${ex.rows.some(r=>r.multi&&r.multi.length>1)?' data-multi="1"':''} data-spec="${esc(JSON.stringify(parts))}"><div class="q">${md(spec.label).replace(/^<p>|<\/p>$/g,'')}</div><div class="egrid">`;
  for(let i=0;i<ex.rows.length;i++){const r=ex.rows[i];
    if(r.comma){h+='<div class="ecomma">,</div>';continue}
    if(r.x10){h+='<div class="erow"><span class="elab"></span><span class="ex10">× 10^</span></div>';continue}
    if(r.unit){const nx=ex.rows[i+1];h+=`<div class="erow"><span class="elab">${esc(r.unit)}</span>${r.choices.map(c=>`<button type="button" class="ebox" data-r="${r.id}" data-c="${c}">${c}</button>`).join('')}<span style="width:12px"></span>${nx.choices.map(c=>`<button type="button" class="ebox" data-r="${nx.id}" data-c="${c}">${c}</button>`).join('')}</div>`;i++;continue}
    h+=`<div class="erow"><span class="elab">${esc(r.label==='×10^'?'':r.label)}</span>${r.choices.map(c=>`<button type="button" class="ebox${c.length>2?' wide':''}" style="${c.length>2?'width:auto;padding:0 10px':''}" data-r="${r.id}" data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div>`;
  }
  h+=`</div><div class="row" style="margin-top:10px"><button class="btn small" data-eca-check>Vérifier le codage</button><button class="ghost small" data-eca-show>Voir le bon codage</button><button class="ghost small" data-eca-clear>Effacer</button></div><div class="eres"></div></div>`;
  return h;
}
function bindEca(root){
  root.addEventListener('click',e=>{
    const box=e.target.closest('.eca');if(!box)return;
    const b=e.target.closest('.ebox');
    if(b){const r=b.dataset.r;const multi=box.dataset.multi;$$('.ebox[data-r="'+r+'"]',box).forEach(x=>{if(x!==b&&!multi)x.classList.remove('on')});b.classList.toggle('on');$$('.ebox',box).forEach(x=>x.classList.remove('good','miss'));$('.eres',box).textContent='';return}
    const ex=ecaExpected(ecaParse(JSON.parse(box.dataset.spec)));
    if(e.target.closest('[data-eca-clear]')){$$('.ebox',box).forEach(x=>x.classList.remove('on','good','miss'));$('.eres',box).textContent='';return}
    if(e.target.closest('[data-eca-show]')){$$('.ebox',box).forEach(x=>x.classList.remove('on','good','miss'));ex.rows.forEach(r=>{if(!r.id)return;(r.multi||[r.ans]).forEach(a=>{const x=$('.ebox[data-r="'+r.id+'"][data-c="'+a+'"]',box);if(x)x.classList.add('on','good')})});$('.eres',box).className='eres';$('.eres',box).textContent='Codage attendu : '+ex.desc;return}
    if(e.target.closest('[data-eca-check]')){let ok=true;
      const spec=ecaParse(JSON.parse(box.dataset.spec));
      const sel=r=>new Set(Array.from(box.querySelectorAll('.ebox.on[data-r="'+r.id+'"]')).map(x=>x.dataset.c));
      const match=X=>X.rows.every(r=>{if(!r.id)return true;const want=new Set(r.multi||[r.ans]);const s=sel(r);return s.size===want.size&&[...want].every(w=>s.has(w))});
      const altOk=!match(ex)&&(spec.o.alt?String(spec.o.alt).split(';'):[]).some(v=>{try{return match(ecaExpected(Object.assign({},spec,{value:v})))}catch(err){return false}});
      if(altOk){$$('.ebox',box).forEach(x=>{x.classList.remove('miss');x.classList.toggle('good',x.classList.contains('on'))})}
      else ex.rows.forEach(r=>{if(!r.id)return;const want=new Set(r.multi||[r.ans]);$$('.ebox[data-r="'+r.id+'"]',box).forEach(x=>{const on=x.classList.contains('on'),w=want.has(x.dataset.c);x.classList.toggle('miss',on!==w);if(on!==w)ok=false;x.classList.toggle('good',on&&w)})});
      const res=$('.eres',box);res.className='eres '+(ok?'ok':'ko');res.textContent=altOk?'Accepté aussi : c’est la valeur retenue par la correction officielle (la correction détaillée explique pourquoi). Le calcul sans arrondi intermédiaire donne '+ex.desc+'.':ok?'Tout juste : ce codage serait accepté par la machine.':'Codage refusé (tout juste ou tout faux). Les cases entourées de rouge sont à corriger.';
      const st=Store.get('ecaStats',{ok:0,n:0});st.n++;if(ok)st.ok++;Store.s.ecaStats=st;Store.save();if(ok)Gam.award(5,'',true)}
  });
}
const ECA_TUTO=[
 ['Vrai ou faux','La proposition $2+2=4$ est-elle vraie ou fausse ? On colorie une seule case.',['Question 1','vf','Vrai']],
 ['Un entier sur 4 chiffres','Coder $13$ sur 4 chiffres : il faut colorier les **zéros de tête** (0, 0, 1, 3), sinon la réponse est fausse.',['Coder 13 sur 4 chiffres','int','13','digits=4']],
 ['Un décimal signé','Coder $-13{,}24$ sur 6 chiffres (3 avant la virgule, 3 après) : zéros devant **et** derrière (013,240), et la case du signe est obligatoire.',['Coder −13,24','dec','-13.24','int=3 dec=3 sign']],
 ['Un petit nombre signé','Coder $+5$ sur 2 chiffres : signe + puis 0 et 5.',['Coder +5','int','5','digits=2 sign']],
 ['Le nombre zéro','Le zéro se code **toujours** avec le signe $+$.',['Coder 0','int','0','digits=2 sign']],
 ['L’infini','$\\pm\\infty$ se code $\\pm 99{,}99$. Coder $-\\infty$.',['Coder −∞','dec','-inf','int=2 dec=2 sign']],
 ['La notation scientifique','Coder $12{,}3\\cdot 10^{-5}$ avec **un seul chiffre avant la virgule** : on écrit d’abord $1{,}23\\cdot 10^{-4}$, puis on code la mantisse, le signe de l’exposant et l’exposant sur 2 chiffres.',['Coder 12,3·10⁻⁵','sci','12.3e-5','mant=2 exp=2']],
 ['Les unités','Pour $\\text{m}\\cdot\\text{s}^{-1}$ on code les **exposants** de chaque unité proposée, avec $+0$ pour celles qui sont absentes : $m^{+1}\\cdot kg^{+0}\\cdot s^{-1}\\cdot A^{+0}$.',['Unité d’une vitesse','units','m:1 kg:0 s:-1 A:0']]
];
function viewCoder(v){
  const st=Store.get('ecaStats',{ok:0,n:0});
  v.innerHTML=`<section class="band"><div class="wrap"><h1>Apprendre à coder une réponse ECA</h1>
   <p class="big read">Tes contrôles de PM1 et de PS1 sont corrigés par lecture optique : chaque valeur se colorie case par case et c’est <b>tout juste ou tout faux</b>. Un bon calcul mal codé vaut zéro. Les règles ci-dessous reprennent la fiche officielle « Remplir une copie d’ECA ».</p>
   <div class="read"><div class="blk warn"><div class="bt"><span class="k">Attention</span></div><ul><li><b>Colorie</b> les cases au stylo noir, pas de croix, pas de crayon à papier.</li><li>En cas d’erreur, efface au correcteur ; ne redessine jamais le contour d’une case.</li><li>Si le résultat ne rentre pas dans les cases, écris-le dans la marge et signale le problème en rendant ta copie.</li><li>Le symbole ♣ annonce une question qui peut avoir plusieurs bonnes réponses.</li><li>Sur la première page : nom, prénom, groupe et numéro d’identifiant colorié (3 premières lettres du nom puis 3 premières lettres du prénom).</li></ul></div></div>
   <div class="read" id="tuto">${ECA_TUTO.map(([t,txt,spec],i)=>`<div class="exo"><div class="eh"><h3>${i+1}. ${esc(t)}</h3></div><div class="md">${md(txt)}</div>${ecaHTML(spec,'tuto'+i)}</div>`).join('')}</div>
   <h2 style="margin-top:30px">Entraînement libre</h2><p class="muted read">Une valeur et un format au hasard, comme le jour du contrôle. Réussites : <b id="ecaSt">${st.ok} / ${st.n}</b>.</p>
   <div class="read" id="ecaGen"></div><button class="primary" id="ecaNew">Nouvelle valeur</button></div></section>`;
  bindEca(v);
  const gen=()=>{const r=Math.random();let spec,txt;
    const rnd=(a,b,dec=0)=>+(a+Math.random()*(b-a)).toFixed(dec);
    if(r<0.3){const x=rnd(-999,999,2);spec=['Coder la valeur '+String(x).replace('.',',')+' sur 6 chiffres (3 + 3)','dec',String(x),'int=3 dec=3 sign'];txt='Pense aux zéros devant et derrière, et au signe.'}
    else if(r<0.65){const e=Math.floor(rnd(-9,9));const m=rnd(1,9.99,3);const x=+(m*Math.pow(10,e)).toPrecision(4);spec=['Coder '+String(x).replace('.',',').replace('e','·10^')+' en notation scientifique (2 chiffres après la virgule)','sci',String(x),'mant=2 exp=2'];txt='Un seul chiffre non nul avant la virgule, puis arrondis la mantisse.'}
    else if(r<0.85){const U=[['Une force (N)','m:1 kg:1 s:-2 A:0'],['Une énergie (J)','m:2 kg:1 s:-2 A:0'],['Une puissance (W)','m:2 kg:1 s:-3 A:0'],['Une accélération','m:1 kg:0 s:-2 A:0'],['Une charge électrique (C)','m:0 kg:0 s:1 A:1'],['Une tension (V)','m:2 kg:1 s:-3 A:-1'],['Une résistance (Ω)','m:2 kg:1 s:-3 A:-2'],['Une pression (Pa)','m:-1 kg:1 s:-2 A:0'],['Une masse volumique','m:-3 kg:1 s:0 A:0']];const u=U[Math.floor(Math.random()*U.length)];spec=['Unité SI de : '+u[0],'units',u[1]];txt='Décompose l’unité en m, kg, s, A ; exposant +0 pour une unité absente.'}
    else{const x=Math.floor(rnd(0,9999));spec=['Coder l’entier '+x+' sur 4 chiffres','int',String(x),'digits=4'];txt='Les zéros de tête sont obligatoires.'}
    $('#ecaGen',v).innerHTML=`<div class="exo"><div class="md"><p>${esc(txt)}</p></div>${ecaHTML(spec,'gen'+Date.now())}</div>`};
  $('#ecaNew',v).onclick=gen;gen();
  v.addEventListener('click',e=>{if(e.target.closest('[data-eca-check]'))setTimeout(()=>{const s=Store.get('ecaStats',{ok:0,n:0});const el=$('#ecaSt',v);if(el)el.textContent=s.ok+' / '+s.n},50)});
}

/* ---------- calcul : parseur d'expressions ---------- */
const FN={sin:Math.sin,cos:Math.cos,tan:Math.tan,exp:Math.exp,ln:Math.log,log:Math.log10,sqrt:Math.sqrt,racine:Math.sqrt,abs:Math.abs,arctan:Math.atan,arcsin:Math.asin,arccos:Math.acos,sgn:Math.sign,floor:Math.floor};
function compile(src,vars=['x']){
  const s=String(src).replace(/,/g,'.').replace(/×|·/g,'*').replace(/−/g,'-').replace(/√/g,'sqrt').replace(/π/g,'pi').replace(/\s+/g,'');
  const toks=[];let i=0;
  while(i<s.length){const c=s[i];
    if(/[0-9.]/.test(c)){let j=i;while(j<s.length&&/[0-9.]/.test(s[j]))j++;if(s[j]==='e'&&/[-+0-9]/.test(s[j+1]||'')&&!/[a-z]/i.test(s[j+1])){j++;if(/[-+]/.test(s[j]))j++;while(j<s.length&&/[0-9]/.test(s[j]))j++}toks.push({t:'n',v:parseFloat(s.slice(i,j))});i=j;continue}
    if(/[a-zA-Z]/.test(c)){let j=i;while(j<s.length&&/[a-zA-Z]/.test(s[j]))j++;let w=s.slice(i,j);
      // découpe des mots collés : "xsin" -> x * sin
      while(w){let hit=Object.keys(FN).concat(['pi','e'],vars).sort((a,b)=>b.length-a.length).find(k=>w.startsWith(k));if(!hit)throw new Error('symbole inconnu : '+w);toks.push(FN[hit]?{t:'f',v:hit}:{t:'v',v:hit});w=w.slice(hit.length)}i=j;continue}
    if('+-*/^()'.includes(c)){toks.push({t:'o',v:c});i++;continue}
    throw new Error('caractère inattendu : '+c)}
  const T=[];toks.forEach((k,j)=>{const p=T[T.length-1];if(p&&(p.t==='n'||p.t==='v'||(p.t==='o'&&p.v===')'))&&(k.t==='n'||k.t==='v'||k.t==='f'||(k.t==='o'&&k.v==='(')))T.push({t:'o',v:'*'});T.push(k)});
  let pos=0;const peek=()=>T[pos],next=()=>T[pos++];
  const expr=()=>{let a=term();while(peek()&&peek().t==='o'&&'+-'.includes(peek().v)){const o=next().v;const b=term();const A=a,B=b;a=o==='+'?(e=>A(e)+B(e)):(e=>A(e)-B(e))}return a};
  const term=()=>{let a=unary();while(peek()&&peek().t==='o'&&'*/'.includes(peek().v)){const o=next().v;const b=unary();const A=a,B=b;a=o==='*'?(e=>A(e)*B(e)):(e=>A(e)/B(e))}return a};
  const unary=()=>{if(peek()&&peek().t==='o'&&peek().v==='-'){next();const a=unary();return e=>-a(e)}if(peek()&&peek().t==='o'&&peek().v==='+'){next();return unary()}return power()};
  const power=()=>{const a=atom();if(peek()&&peek().t==='o'&&peek().v==='^'){next();const b=unary();return e=>Math.pow(a(e),b(e))}return a};
  const atom=()=>{const k=next();if(!k)throw new Error('expression incomplète');
    if(k.t==='n')return ()=>k.v;
    if(k.t==='v'){if(k.v==='pi')return ()=>Math.PI;if(k.v==='e')return ()=>Math.E;return e=>e[k.v]}
    if(k.t==='f'){const f=FN[k.v];const a=atom();return e=>f(a(e))}
    if(k.v==='('){const a=expr();const c=next();if(!c||c.v!==')')throw new Error('parenthèse manquante');return a}
    throw new Error('expression mal formée')};
  const f=expr();if(pos<T.length)throw new Error('expression mal formée');
  return f;
}
function sameFn(a,b,vars=['x'],pts=[-1.7,-0.6,0.35,0.9,1.3,2.2,3.1]){try{const A=compile(a,vars),B=compile(b,vars);let n=0;for(const x of pts){const e={};vars.forEach(v=>e[v]=x);const u=A(e),w=B(e);if(!isFinite(u)&&!isFinite(w))continue;if(!isFinite(u)||!isFinite(w))return false;if(Math.abs(u-w)>1e-6*Math.max(1,Math.abs(w)))return false;n++}return n>=3}catch(e){return false}}
function numOf(str){try{const s=String(str).trim().replace(/\s/g,'').replace(/×10\^?|\*10\^|·10\^/g,'e').replace(/,/g,'.').replace(/−/g,'-');if(/^[-+]?\d*\.?\d+(e[-+]?\d+)?$/i.test(s))return parseFloat(s);const m=s.match(/^([-+]?\d+)\/([-+]?\d+)$/);if(m)return (+m[1])/(+m[2]);return compile(s,[])({})}catch(e){return NaN}}
function gcd(a,b){a=Math.abs(a);b=Math.abs(b);while(b){[a,b]=[b,a%b]}return a||1}
function frac(p,q){if(q<0){p=-p;q=-q}const g=gcd(p,q);return [p/g,q/g]}
function fracTeX([p,q]){return q===1?String(p):(p<0?'-':'')+'\\frac{'+Math.abs(p)+'}{'+q+'}'}
const R=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const RNZ=(a,b)=>{let x=0;while(!x)x=R(a,b);return x};

/* ---------- générateurs d'exercices (rappels « à l'infini ») ---------- */
const GEN={
 fractions:{t:'Fractions',f(){const op=R(0,3);let a=RNZ(-9,9),b=R(2,9),c=RNZ(-9,9),d=R(2,9);let res,st,hints,steps;
  if(op===0||op===1){const sg=op===0?1:-1;res=frac(a*d+sg*c*b,b*d);st=`$\\dfrac{${a}}{${b}} ${sg>0?'+':'-'} \\dfrac{${c}}{${d}}$`;hints=['Mets les deux fractions au même dénominateur : $'+b+'\\times'+d+'='+(b*d)+'$ convient.','Multiplie numérateur et dénominateur de chaque fraction par le même nombre, puis additionne les numérateurs.'];
   steps=`$$\\frac{${a}}{${b}} ${sg>0?'+':'-'} \\frac{${c}}{${d}}=\\frac{${a}\\times ${d}}{${b}\\times ${d}} ${sg>0?'+':'-'} \\frac{${c}\\times ${b}}{${d}\\times ${b}}=\\frac{${a*d}}{${b*d}} ${sg>0?'+':'-'} \\frac{${c*b}}{${b*d}}=\\frac{${a*d+sg*c*b}}{${b*d}}$$ puis on simplifie par le PGCD : $${fracTeX(res)}$.`}
  else if(op===2){res=frac(a*c,b*d);st=`$\\dfrac{${a}}{${b}} \\times \\dfrac{${c}}{${d}}$`;hints=['On multiplie les numérateurs entre eux et les dénominateurs entre eux.','Pense à simplifier à la fin (ou avant, en croix).'];steps=`$$\\frac{${a}}{${b}}\\times\\frac{${c}}{${d}}=\\frac{${a}\\times ${c}}{${b}\\times ${d}}=\\frac{${a*c}}{${b*d}}=${fracTeX(res)}$$`}
  else{res=frac(a*d,b*c);st=`$\\dfrac{${a}}{${b}} \\div \\dfrac{${c}}{${d}}$`;hints=['Diviser par une fraction, c’est multiplier par son inverse.','L’inverse de $\\frac{'+c+'}{'+d+'}$ est $\\frac{'+d+'}{'+c+'}$.'];steps=`$$\\frac{${a}}{${b}}\\div\\frac{${c}}{${d}}=\\frac{${a}}{${b}}\\times\\frac{${d}}{${c}}=\\frac{${a*d}}{${b*c}}=${fracTeX(res)}$$`}
  return {q:'Calcule et donne le résultat sous forme de fraction irréductible (écris par exemple 7/12 ou -3) : '+st,check:s=>{const v=numOf(s);return Math.abs(v-res[0]/res[1])<1e-9&&(String(s).includes('/')?(()=>{const m=String(s).replace(/\s/g,'').match(/^(-?\d+)\/(-?\d+)$/);return !m||gcd(+m[1],+m[2])===1})():true)},ans:fracTeX(res),hints,steps}}},
 puissances:{t:'Puissances',f(){const a=R(2,7),m=R(-4,6),n=R(-4,6),p=R(-3,5);const k=m+n-p;
  return {q:`Écris sous la forme $${a}^k$ : $\\dfrac{${a}^{${m}}\\times ${a}^{${n}}}{${a}^{${p}}}$. Donne $k$.`,check:s=>numOf(s)===k,ans:String(k),hints:['$a^m\\times a^n=a^{m+n}$.','$\\dfrac{a^m}{a^p}=a^{m-p}$.'],steps:`$$\\frac{${a}^{${m}}\\times ${a}^{${n}}}{${a}^{${p}}}=\\frac{${a}^{${m}+(${n})}}{${a}^{${p}}}=${a}^{${m+n}-(${p})}=${a}^{${k}}$$ donc $k=${k}$.`}}},
 sci:{t:'Notation scientifique',f(){const e=R(-7,6);const m=(R(101,999)/100);const x=+(m*Math.pow(10,e)).toPrecision(3);const txt=x.toLocaleString('fr-FR',{maximumSignificantDigits:3,useGrouping:false});
  return {q:`Écris $${txt.replace(',','{,}')}$ en notation scientifique (forme $a\\times 10^n$ avec $1\\leqslant a<10$). Tape par exemple 3,2e-4.`,check:s=>{const v=numOf(s);return Math.abs(v-x)<=Math.abs(x)*1e-9&&/e|10/.test(String(s))},ans:String(m).replace('.',',')+'\\times 10^{'+e+'}',hints:['Déplace la virgule pour n’avoir qu’un seul chiffre non nul devant.','Chaque rang vers la gauche fait gagner +1 à l’exposant, vers la droite −1.'],steps:`On place la virgule après le premier chiffre non nul : $${String(m).replace('.','{,}')}$. On a déplacé la virgule de $${Math.abs(e)}$ rang${Math.abs(e)>1?'s':''} ${e>=0?'vers la gauche, donc l’exposant vaut':'vers la droite, donc l’exposant vaut'} $${e}$ : $${txt.replace(',','{,}')}=${String(m).replace('.','{,}')}\\times 10^{${e}}$.`}}},
 unites:{t:'Conversions d’unités',f(){const L=[['mA','A',1e-3],['µA','A',1e-6],['kΩ','Ω',1e3],['MΩ','Ω',1e6],['µF','F',1e-6],['nF','F',1e-9],['mH','H',1e-3],['ms','s',1e-3],['µs','s',1e-6],['kHz','Hz',1e3],['km/h','m/s',1/3.6],['cm²','m²',1e-4],['mm²','m²',1e-6],['g','kg',1e-3],['kWh','J',3.6e6]];const [a,b,k]=L[R(0,L.length-1)];const v=R(2,950)/(R(0,1)?10:1);const res=v*k;
  return {q:`Convertis $${String(v).replace('.','{,}')}\\ \\text{${a}}$ en $\\text{${b}}$ (tape par exemple 4,7e-3).`,check:s=>Math.abs(numOf(s)-res)<=Math.abs(res)*2e-3,ans:(+res.toPrecision(4)).toExponential(3).replace('.',',').replace('e','\\times10^{')+'}',hints:['Écris la valeur du préfixe : '+a+' = '+(k>=1?k:k.toExponential(0)).toString().replace('.',',')+' '+b+'.','Multiplie la valeur par ce facteur.'],steps:`$1\\ \\text{${a}}=${String(+k.toPrecision(4)).replace('.','{,}').replace(/e([-+]\d+)/,'\\times10^{$1}')}\\ \\text{${b}}$ donc $${String(v).replace('.','{,}')}\\ \\text{${a}}=${String(+res.toPrecision(4)).replace('.','{,}').replace(/e([-+]\d+)/,'\\times10^{$1}')}\\ \\text{${b}}$.`}}},
 develop:{t:'Développer',f(){const a=RNZ(-5,5),b=RNZ(-7,7),c=RNZ(-5,5),d=RNZ(-7,7);const sq=R(0,1);const A=sq?a:a,B=sq?b:b,C=sq?a:c,D=sq?b:d;
  const p2=A*C,p1=A*D+B*C,p0=B*D;const sx=(k,s)=>k===0?'':(k>0?'+':'-')+(Math.abs(k)===1&&s?'':Math.abs(k))+s;const poly=(sx(p2,'x^2')+sx(p1,'x')+sx(p0,'')).replace(/^\+/,'')||'0';
  const f1=`(${A===1?'':A===-1?'-':A}x${B>0?'+':''}${B})`,f2=`(${C===1?'':C===-1?'-':C}x${D>0?'+':''}${D})`;
  return {q:`Développe et réduis : $${sq?f1+'^2':f1+f2}$. Tape par exemple 4x^2-12x+9.`,check:s=>sameFn(s,`${p2}*x^2+${p1}*x+${p0}`),ans:poly,hints:sq?['$(a+b)^2=a^2+2ab+b^2$ (avec $a$ et $b$ signés).','Calcule séparément le terme en $x^2$, le double produit et le carré du terme constant.']:['Distribue : chaque terme du premier facteur multiplie chaque terme du second.','Regroupe ensuite les termes en $x$.'],steps:`$$${sq?f1+'^2':f1+f2}=${A*C}x^2+(${A*D})x+(${B*C})x+(${B*D})=${poly}$$`}}},
 equation1:{t:'Équation du premier degré',f(){const a=RNZ(-9,9),b=R(-12,12),c=RNZ(-9,9),d=R(-12,12);if(a===c)return GEN.equation1.f();const r=frac(d-b,a-c);
  return {q:`Résous dans $\\mathbb{R}$ : $${a}x${b>=0?'+':''}${b}=${c}x${d>=0?'+':''}${d}$. Donne $x$ (fraction irréductible acceptée, par ex. -5/3).`,check:s=>Math.abs(numOf(s)-r[0]/r[1])<1e-9,ans:fracTeX(r),hints:['Regroupe les termes en $x$ d’un côté et les constantes de l’autre.','Divise enfin par le coefficient de $x$ (non nul).'],steps:`$$${a}x-${c<0?'('+c+')':c}x=${d}-${b<0?'('+b+')':b}\\ \\Longleftrightarrow\\ ${a-c}x=${d-b}\\ \\Longleftrightarrow\\ x=\\frac{${d-b}}{${a-c}}=${fracTeX(r)}$$`}}},
 second:{t:'Second degré',f(){const a=RNZ(-3,3),x1=R(-6,6),x2=R(-6,6);const b=-a*(x1+x2),c=a*x1*x2;const D=b*b-4*a*c;
  return {q:`Résous dans $\\mathbb{R}$ : $${a===1?'':a===-1?'-':a}x^2${b?(b>0?'+':'')+b+'x':''}${c?(c>0?'+':'')+c:''}=0$. Écris les solutions séparées par ; (ex. -2;5).`,check:s=>{const v=String(s).split(/[;|]/).map(numOf).filter(x=>!isNaN(x)).sort((p,q)=>p-q);const w=[...new Set([x1,x2])].sort((p,q)=>p-q);return v.length===w.length&&v.every((x,k)=>Math.abs(x-w[k])<1e-9)},ans:[...new Set([x1,x2])].join(' ; '),hints:['Calcule le discriminant $\\Delta=b^2-4ac$.','Si $\\Delta>0$ : $x=\\dfrac{-b\\pm\\sqrt{\\Delta}}{2a}$ ; si $\\Delta=0$ : $x=\\dfrac{-b}{2a}$.'],steps:`$\\Delta=${b}^2-4\\times(${a})\\times(${c})=${D}$. `+(D>0?`$\\sqrt{\\Delta}=${Math.sqrt(D)}$, donc $x_1=\\dfrac{${-b}-${Math.sqrt(D)}}{${2*a}}=${(-b-Math.sqrt(D))/(2*a)}$ et $x_2=\\dfrac{${-b}+${Math.sqrt(D)}}{${2*a}}=${(-b+Math.sqrt(D))/(2*a)}$.`:`$\\Delta=0$ : solution double $x=\\dfrac{${-b}}{${2*a}}=${x1}$.`)}}},
 derivee:{t:'Dériver',f(){const L=[['x^3-4x^2+5x-2','3x^2-8x+5','$(x^n)\'=nx^{n-1}$ terme à terme.'],['x*exp(x)','exp(x)+x*exp(x)','Produit : $(uv)\'=u\'v+uv\'$.'],['sin(2*x)','2*cos(2*x)','Composée : $(\\sin(ax))\'=a\\cos(ax)$.'],['ln(x^2+1)','2*x/(x^2+1)','$(\\ln u)\'=\\dfrac{u\'}{u}$.'],['exp(-3*x)','-3*exp(-3*x)','$(e^{u})\'=u\'e^{u}$.'],['(2*x+1)^3','6*(2*x+1)^2','$(u^n)\'=nu\'u^{n-1}$.'],['1/x','-1/x^2','$\\left(\\dfrac1x\\right)\'=-\\dfrac{1}{x^2}$.'],['sqrt(x)','1/(2*sqrt(x))','$(\\sqrt{x})\'=\\dfrac{1}{2\\sqrt{x}}$.'],['x/(x+1)','1/(x+1)^2','Quotient : $\\left(\\dfrac uv\\right)\'=\\dfrac{u\'v-uv\'}{v^2}$.'],['cos(x)^2','-2*sin(x)*cos(x)','$(u^2)\'=2u\'u$ avec $u=\\cos$.']];const [f,d,h]=L[R(0,L.length-1)];
  /* affichage avec un vrai trait de fraction (consigne), la saisie clavier reste libre */
  const TEX={'x^3-4x^2+5x-2':['x^3-4x^2+5x-2','3x^2-8x+5'],'x*exp(x)':['x\\,e^{x}','e^{x}+x\\,e^{x}=(1+x)\\,e^{x}'],'sin(2*x)':['\\sin(2x)','2\\cos(2x)'],'ln(x^2+1)':['\\ln(x^2+1)','\\dfrac{2x}{x^2+1}'],'exp(-3*x)':['e^{-3x}','-3\\,e^{-3x}'],'(2*x+1)^3':['(2x+1)^3','6\\,(2x+1)^2'],'1/x':['\\dfrac{1}{x}','-\\dfrac{1}{x^2}'],'sqrt(x)':['\\sqrt{x}','\\dfrac{1}{2\\sqrt{x}}'],'x/(x+1)':['\\dfrac{x}{x+1}','\\dfrac{1}{(x+1)^2}'],'cos(x)^2':['\\cos^2(x)','-2\\sin(x)\\cos(x)']};
  const [ft,dt]=TEX[f]||[f,d];
  return {q:`Calcule la dérivée de $f(x)=${ft}$ (sur son domaine de dérivabilité). Au clavier, tape par exemple 2*x*exp(x) ou 1/(x+1)^2.`,check:s=>sameFn(s,d,['x'],[0.3,0.7,1.1,1.6,2.3,2.9]),ans:dt,hints:[h,'Vérifie ton résultat en un point simple.'],steps:`$f'(x)=${dt}$.`}}},
 trigo:{t:'Valeurs remarquables',f(){const V=[['\\cos(0)','1'],['\\sin(0)','0'],['\\cos\\left(\\frac{\\pi}{6}\\right)','\\frac{\\sqrt3}{2}'],['\\sin\\left(\\frac{\\pi}{6}\\right)','\\frac12'],['\\cos\\left(\\frac{\\pi}{4}\\right)','\\frac{\\sqrt2}{2}'],['\\sin\\left(\\frac{\\pi}{4}\\right)','\\frac{\\sqrt2}{2}'],['\\cos\\left(\\frac{\\pi}{3}\\right)','\\frac12'],['\\sin\\left(\\frac{\\pi}{3}\\right)','\\frac{\\sqrt3}{2}'],['\\cos\\left(\\frac{\\pi}{2}\\right)','0'],['\\sin\\left(\\frac{\\pi}{2}\\right)','1'],['\\cos(\\pi)','-1'],['\\tan\\left(\\frac{\\pi}{4}\\right)','1'],['\\tan\\left(\\frac{\\pi}{3}\\right)','\\sqrt3'],['\\tan\\left(\\frac{\\pi}{6}\\right)','\\frac{\\sqrt3}{3}'],['\\cos\\left(\\frac{2\\pi}{3}\\right)','-\\frac12'],['\\sin\\left(\\frac{5\\pi}{6}\\right)','\\frac12'],['\\cos\\left(-\\frac{\\pi}{3}\\right)','\\frac12'],['\\sin\\left(-\\frac{\\pi}{4}\\right)','-\\frac{\\sqrt2}{2}']];
  const k=R(0,V.length-1);const opts=shuffle([...new Set([V[k][1],'\\frac12','\\frac{\\sqrt2}{2}','\\frac{\\sqrt3}{2}','0','1','-\\frac12'])]).slice(0,5);if(!opts.includes(V[k][1]))opts[0]=V[k][1];
  return {mcq:shuffle(opts),q:`Que vaut $${V[k][0]}$ ?`,check:s=>s===V[k][1],ans:V[k][1],hints:['Visualise le point sur le cercle trigonométrique : cosinus = abscisse, sinus = ordonnée.','Retiens le triangle : $\\frac12,\\ \\frac{\\sqrt2}{2},\\ \\frac{\\sqrt3}{2}$ pour $\\frac{\\pi}{3},\\ \\frac{\\pi}{4},\\ \\frac{\\pi}{6}$ (cosinus) et l’inverse pour le sinus.'],steps:`$${V[k][0]}=${V[k][1]}$.`}}},
 complexe:{t:'Module et argument',f(){const L=[['1+i','\\sqrt2','\\frac{\\pi}{4}'],['1-i','\\sqrt2','-\\frac{\\pi}{4}'],['-1+i','\\sqrt2','\\frac{3\\pi}{4}'],['\\sqrt3+i','2','\\frac{\\pi}{6}'],['1+i\\sqrt3','2','\\frac{\\pi}{3}'],['-2','2','\\pi'],['3i','3','\\frac{\\pi}{2}'],['-i','1','-\\frac{\\pi}{2}'],['-\\sqrt3-i','2','-\\frac{5\\pi}{6}'],['2-2i\\sqrt3','4','-\\frac{\\pi}{3}']];const [z,m,a]=L[R(0,L.length-1)];
  const opts=shuffle([...new Set([a,'\\frac{\\pi}{4}','\\frac{\\pi}{3}','\\frac{\\pi}{6}','-\\frac{\\pi}{4}','\\frac{3\\pi}{4}','\\frac{\\pi}{2}'])]).slice(0,5);if(!opts.includes(a))opts[0]=a;
  return {mcq:shuffle(opts),q:`Soit $z=${z}$. On a $|z|=${m}$. Quel est un argument de $z$ (à $2\\pi$ près) ?`,check:s=>s===a,ans:a,hints:['Écris $z=|z|\\left(\\dfrac{a}{|z|}+i\\dfrac{b}{|z|}\\right)$ et reconnais $\\cos\\theta$ et $\\sin\\theta$.','Place le point d’affixe $z$ : dans quel quadrant est-il ?'],steps:`$z=${m}\\left(\\cos\\theta+i\\sin\\theta\\right)$ avec $\\theta=${a}$, donc $\\arg(z)\\equiv ${a}\\ [2\\pi]$.`}}},
 resistances:{t:'Résistances équivalentes',f(){const r1=R(1,20)*10,r2=R(1,20)*10,par=R(0,1);const res=par?r1*r2/(r1+r2):r1+r2;
  return {q:`Deux conducteurs ohmiques $R_1=${r1}\\ \\Omega$ et $R_2=${r2}\\ \\Omega$ sont montés en ${par?'dérivation':'série'}. Que vaut $R_{\\text{éq}}$ (en Ω) ?`,check:s=>Math.abs(numOf(s)-res)<=0.01*res,ans:String(+res.toFixed(2)).replace('.',','),hints:[par?'En dérivation, les conductances s’ajoutent : $\\frac{1}{R_{\\text{éq}}}=\\frac{1}{R_1}+\\frac{1}{R_2}$.':'En série, les résistances s’ajoutent.',par?'Pour deux résistances : $R_{\\text{éq}}=\\frac{R_1R_2}{R_1+R_2}$.':'$R_{\\text{éq}}=R_1+R_2$.'],steps:par?`$R_{\\text{éq}}=\\dfrac{R_1R_2}{R_1+R_2}=\\dfrac{${r1}\\times${r2}}{${r1}+${r2}}\\approx ${+res.toFixed(2)}\\ \\Omega$.`:`$R_{\\text{éq}}=R_1+R_2=${r1}+${r2}=${res}\\ \\Omega$.`}}},
 vecteurs:{t:'Produit scalaire et norme',f(){const u=[RNZ(-5,5),R(-5,5),R(-5,5)],v=[R(-5,5),RNZ(-5,5),R(-5,5)];const k=R(0,1);const ps=u[0]*v[0]+u[1]*v[1]+u[2]*v[2];const n2=u[0]**2+u[1]**2+u[2]**2;
  return k?{q:`Calcule $\\vec u\\cdot\\vec v$ pour $\\vec u\\,(${u.join(';')})$ et $\\vec v\\,(${v.join(';')})$ dans une base orthonormée.`,check:s=>numOf(s)===ps,ans:String(ps),hints:['En base orthonormée : $\\vec u\\cdot\\vec v=x_ux_v+y_uy_v+z_uz_v$.','Attention aux signes des produits.'],steps:`$\\vec u\\cdot\\vec v=(${u[0]})(${v[0]})+(${u[1]})(${v[1]})+(${u[2]})(${v[2]})=${ps}$.`}:
   {q:`Calcule la norme $\\|\\vec u\\|$ pour $\\vec u\\,(${u.join(';')})$ (valeur approchée à 0,01 près).`,check:s=>Math.abs(numOf(s)-Math.sqrt(n2))<0.006,ans:String(+Math.sqrt(n2).toFixed(2)).replace('.',','),hints:['$\\|\\vec u\\|=\\sqrt{x^2+y^2+z^2}$.','Calcule d’abord la somme des carrés.'],steps:`$\\|\\vec u\\|=\\sqrt{${u.map(x=>'('+x+')^2').join('+')}}=\\sqrt{${n2}}\\approx ${Math.sqrt(n2).toFixed(2).replace('.','{,}')}$.`}}},
 arrondi:{t:'Chiffres significatifs',f(){const x=+(R(1001,99999)*Math.pow(10,R(-6,2))).toPrecision(5);const n=R(2,3);const r=+x.toPrecision(n);
  return {q:`Arrondis $${String(x).replace('.','{,}').replace(/e([-+]?\d+)/,'\\times10^{$1}')}$ à ${n} chiffres significatifs (tape par exemple 4,57e-3).`,check:s=>Math.abs(numOf(s)-r)<=Math.abs(r)*1e-9,ans:String(r).replace('.',','),hints:['Les zéros de tête ne comptent pas ; on compte à partir du premier chiffre non nul.','Regarde le chiffre suivant : 5 ou plus → on arrondit au-dessus.'],steps:`$${String(x).replace('.','{,}')}\\approx ${String(r).replace('.','{,}').replace(/e([-+]?\d+)/,'\\times10^{$1}')}$ (${n} chiffres significatifs).`}}}
};
function renderGenerators(box,names){
  if(!box)return;names=names.filter(n=>GEN[n]);if(!names.length){box.innerHTML='';return}
  box.innerHTML=`<h3 style="margin-top:26px">Exercices à volonté</h3><p class="muted">Un nouvel énoncé à chaque clic, corrigé pas à pas.</p>`+names.map(n=>`<div class="gen" data-gen="${n}"></div>`).join('');
  names.forEach(n=>genCard($('[data-gen="'+n+'"]',box),n));
}
function genCard(el,name){
  const g=GEN[name];let ex;try{ex=g.f()}catch(e){ex={q:'Erreur de génération',check:()=>false,ans:'',hints:[],steps:''}}let h=0;
  el.innerHTML=`<div class="row"><b>${esc(g.t)}</b><span class="spacer"></span><button class="ghost small" data-g="new">Autre énoncé</button></div><div class="md">${md(ex.q)}</div>
   ${ex.mcq?`<div class="row">${ex.mcq.map(o=>`<button class="btn small" data-g="opt" data-v="${esc(o)}">${tex(o,false)}</button>`).join('')}</div>`:`<div class="ans"><input type="text" placeholder="Ta réponse" aria-label="Ta réponse"><button class="primary small" data-g="ok">Vérifier</button></div>`}
   <div class="fb"></div><div class="hz"></div><div class="row"><button class="ghost small" data-g="hint">Un indice</button><button class="ghost small" data-g="sol">Correction</button></div><div class="sb"></div>`;
  const fb=$('.fb',el);
  const verdict=ok=>{fb.className='fb '+(ok?'ok':'ko');fb.innerHTML=ok?'Exact !':'Pas encore. Relis l’indice ou regarde la correction.';if(ok){const s=Store.get('genStats',{});s[name]=(s[name]||0)+1;Store.s.genStats=s;Store.save(false);Gam.award(3,'',true)}};
  el.onclick=e=>{const b=e.target.closest('[data-g]');if(!b)return;const a=b.dataset.g;
    if(a==='new')genCard(el,name);
    else if(a==='ok')verdict(ex.check($('input',el).value));
    else if(a==='opt'){verdict(ex.check(b.dataset.v));$$('[data-g="opt"]',el).forEach(x=>x.disabled=true)}
    else if(a==='hint'){if(h<ex.hints.length){$('.hz',el).insertAdjacentHTML('beforeend','<div class="hint"><b>Indice '+(h+1)+'</b>'+md(ex.hints[h])+'</div>');h++}else toast('Plus d’indice : regarde la correction')}
    else if(a==='sol')$('.sb',el).innerHTML='<div class="sol"><b class="st">Correction</b><div class="md">'+md(ex.steps)+'<p><b>Réponse :</b> '+tex(ex.ans,false)+'</p></div></div>'};
  const inp=$('input',el);if(inp)inp.onkeydown=e=>{if(e.key==='Enter')verdict(ex.check(inp.value))};
}
function viewLabo(v){
  const groups=[['Calcul de base (collège-lycée)',['fractions','puissances','develop','equation1','second']],['Analyse et trigonométrie',['derivee','trigo','complexe']],['Physique et électricité',['sci','unites','arrondi','resistances','vecteurs']]];
  v.innerHTML=`<section class="band"><div class="wrap"><h1>Labo de calcul</h1><p class="big read">Des exercices de rappels générés à l’infini, avec indices et correction pas à pas : idéal pour s’échauffer cinq minutes avant une séance.</p>
   ${groups.map(([t,g])=>`<h2 style="margin-top:26px">${t}</h2><div class="grid g2">${g.map(n=>`<div class="gen" data-gen="${n}"></div>`).join('')}</div>`).join('')}</div></section>`;
  $$('[data-gen]',v).forEach(el=>genCard(el,el.dataset.gen));
}

/* ---------- schémas électriques ---------- */
function drawCircuit(spec){
  const S={};spec.split('\n').forEach(l=>{const m=l.match(/^\s*(\w+)\s*:\s*(.*)$/);if(m)S[m[1].toLowerCase()]=m[2].trim()});
  const parse=s=>(s&&s!=='-')?s.split(/\s+(?![^\[]*\])/).filter(Boolean).map(t=>{const m=t.match(/^([A-Za-z]+)(?:\[(.*?)\])?$/);return m?{k:m[1],l:m[2]||''}:{k:'W',l:''}}):[];
  const left=parse(S.gauche),top=parse(S.haut),bot=parse(S.bas);
  const rightBranches=(S.droite||'').split('||').map(x=>parse(x.trim())).filter(b=>b.length);
  const nb=Math.max(1,rightBranches.length);
  const x0=70,y0=40,w=Math.max(240,top.length*95+60,bot.length*95+60),h=Math.max(170,Math.max(left.length,...rightBranches.map(b=>b.length),1)*85+30);
  const X1=x0+w,Y1=y0+h;const xr=i=>X1+(i)*110;const W=xr(nb-1)+90,H=Y1+46;
  let g=`<svg class="circ" viewBox="0 0 ${W} ${H}" width="${W}" style="max-width:min(100%,${W}px)" role="img" aria-label="Schéma électrique"><g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">`;
  let lab='';
  const comp=(c,cx,cy,vert,side)=>{const L=26;let s='';const R=(x1,y1,x2,y2)=>vert?`<line x1="${cx+(y1-cy)}" y1="${cy+(x1-cx)}" x2="${cx+(y2-cy)}" y2="${cy+(x2-cx)}"/>`:`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
    const tr=(inner)=>vert?`<g transform="rotate(90 ${cx} ${cy})">${inner}</g>`:inner;
    const k=c.k.toUpperCase();
    if(k==='R')s+=tr(`<rect x="${cx-20}" y="${cy-8}" width="40" height="16" fill="var(--card)"/>`);
    else if(k==='C')s+=tr(`<line x1="${cx-34}" y1="${cy}" x2="${cx-5}" y2="${cy}" stroke="var(--card)" stroke-width="6"/><line x1="${cx-5}" y1="${cy-13}" x2="${cx-5}" y2="${cy+13}" stroke-width="3"/><line x1="${cx+5}" y1="${cy-13}" x2="${cx+5}" y2="${cy+13}" stroke-width="3"/><line x1="${cx-4}" y1="${cy}" x2="${cx+4}" y2="${cy}" stroke="var(--card)" stroke-width="6"/>`);
    else if(k==='L')s+=tr(`<line x1="${cx-22}" y1="${cy}" x2="${cx+22}" y2="${cy}" stroke="var(--card)" stroke-width="6"/><path d="M${cx-22} ${cy} a5.5 7 0 0 1 11 0 a5.5 7 0 0 1 11 0 a5.5 7 0 0 1 11 0 a5.5 7 0 0 1 11 0"/>`);
    else if(k==='E'||k==='U')s+=tr(`<circle cx="${cx}" cy="${cy}" r="15" fill="var(--card)"/><line x1="${cx-15}" y1="${cy}" x2="${cx+15}" y2="${cy}"/>`);
    else if(k==='I'||k==='J')s+=tr(`<circle cx="${cx}" cy="${cy}" r="15" fill="var(--card)"/><line x1="${cx}" y1="${cy-15}" x2="${cx}" y2="${cy+15}"/>`);
    else if(k==='K')s+=tr(`<line x1="${cx-24}" y1="${cy}" x2="${cx+24}" y2="${cy}" stroke="var(--card)" stroke-width="6"/><circle cx="${cx-12}" cy="${cy}" r="3" fill="currentColor"/><circle cx="${cx+12}" cy="${cy}" r="3" fill="currentColor"/><line x1="${cx-12}" y1="${cy}" x2="${cx+11}" y2="${cy-12}"/>`);
    else if(k==='D'||k==='Z')s+=tr(`<path d="M${cx-9} ${cy-10} L${cx-9} ${cy+10} L${cx+8} ${cy} Z" fill="var(--card)"/><line x1="${cx+8}" y1="${cy-10}" x2="${cx+8}" y2="${cy+10}"/>${k==='Z'?`<line x1="${cx+8}" y1="${cy-10}" x2="${cx+3}" y2="${cy-13}"/>`:''}`);
    else if(k==='A'||k==='V'||k==='M'){s+=`<circle cx="${cx}" cy="${cy}" r="14" fill="var(--card)"/>`;lab+=`<text x="${cx}" y="${cy+5}" text-anchor="middle" font-size="14" font-weight="700" fill="currentColor">${k}</text>`}
    else if(k==='X'){s+=tr(`<circle cx="${cx}" cy="${cy}" r="13" fill="var(--card)"/><line x1="${cx-9}" y1="${cy-9}" x2="${cx+9}" y2="${cy+9}"/><line x1="${cx-9}" y1="${cy+9}" x2="${cx+9}" y2="${cy-9}"/>`)}
    else if(k==='B'){s+=tr(`<rect x="${cx-22}" y="${cy-11}" width="44" height="22" fill="var(--card)"/>`)}
    if(c.l){const off=side==='h'?-20:side==='b'?28:side==='g'?-24:24;const tx=vert?cx+off:cx,ty=vert?cy+5:cy+off;lab+=`<text x="${tx}" y="${ty}" text-anchor="${vert?(off<0?'end':'start'):'middle'}" font-size="15" font-style="italic" fill="currentColor">${esc(c.l)}</text>`}
    return s};
  // fils
  g+=`<path d="M${x0} ${y0} H${X1} M${x0} ${Y1} H${X1} M${x0} ${y0} V${Y1}"/>`;
  rightBranches.forEach((b,i)=>{const x=xr(i);g+=`<path d="M${x} ${y0} V${Y1}"/>`;if(i>0)g+=`<path d="M${xr(i-1)} ${y0} H${x} M${xr(i-1)} ${Y1} H${x}"/><circle cx="${xr(i-1)}" cy="${y0}" r="3.5" fill="currentColor"/><circle cx="${xr(i-1)}" cy="${Y1}" r="3.5" fill="currentColor"/>`});
  if(!rightBranches.length)g+=`<path d="M${X1} ${y0} V${Y1}"/>`;
  const place=(arr,a,b)=>arr.map((c,i)=>a+(b-a)*(i+1)/(arr.length+1));
  place(top,x0,X1).forEach((cx,i)=>g+=comp(top[i],cx,y0,false,'h'));
  place(bot,x0,X1).forEach((cx,i)=>g+=comp(bot[i],cx,Y1,false,'b'));
  place(left,y0,Y1).forEach((cy,i)=>g+=comp(left[i],x0,cy,true,'g'));
  rightBranches.forEach((b,j)=>place(b,y0,Y1).forEach((cy,i)=>g+=comp(b[i],xr(j),cy,true,'d')));
  if(S.courant){const cx=x0+(top.length?(X1-x0)/(top.length+1)/2:(X1-x0)/2);g+=`<path d="M${cx-6} ${y0-6} L${cx+6} ${y0} L${cx-6} ${y0+6}" fill="currentColor"/>`;lab+=`<text x="${cx}" y="${y0+22}" text-anchor="middle" font-size="15" font-style="italic" fill="currentColor">${esc(S.courant)}</text>`}
  if(S.noeuds){S.noeuds.split(/\s+/).forEach(t=>{const m=t.match(/^(\w+)@(hg|hd|bg|bd)$/);if(!m)return;const [x,y]={hg:[x0,y0],hd:[X1,y0],bg:[x0,Y1],bd:[X1,Y1]}[m[2]];lab+=`<text x="${x+(m[2][1]==='g'?-10:10)}" y="${y+(m[2][0]==='h'?-8:20)}" text-anchor="${m[2][1]==='g'?'end':'start'}" font-size="15" font-weight="700" fill="currentColor">${esc(m[1])}</text>`})}
  g+='</g>'+lab+'</svg>';
  return '<div class="fig">'+g+(S.legende?`<p class="muted small" style="text-align:center">${esc(S.legende)}</p>`:'')+'</div>';
}

/* ---------- courbes ---------- */
function drawPlot(spec){
  const S={f:[],mark:[]};spec.split('\n').forEach(l=>{const m=l.match(/^\s*(\w+)\s*:\s*(.*)$/);if(!m)return;const k=m[1].toLowerCase();if(k==='f')S.f.push(m[2].split('|').map(x=>x.trim()));else if(k==='mark')S.mark.push(m[2].split('|').map(x=>x.trim()));else S[k]=m[2].trim()});
  const [xa,xb]=(S.x||'0 .. 5').split('..').map(numOf),[ya,yb]=(S.y||'-1.2 .. 1.2').split('..').map(numOf);
  const W=560,H=300,L=46,Rr=16,T=16,B=36;const X=x=>L+(x-xa)/(xb-xa)*(W-L-Rr),Y=y=>T+(yb-y)/(yb-ya)*(H-T-B);
  const cols=['var(--c)','#ffb400','#0a5cff','#00a05a','#d6409f'];
  let s=`<svg class="plot" viewBox="0 0 ${W} ${H}" role="img" aria-label="Courbe"><g font-size="12" fill="currentColor">`;
  const step=(a,b)=>{const r=(b-a)/6;const p=Math.pow(10,Math.floor(Math.log10(r)));return [1,2,2.5,5,10].map(k=>k*p).find(k=>k>=r)};
  let sx=step(xa,xb),sy=step(ya,yb);if(S.div){const d=S.div.split(/[;,]\s*|\s+/).map(numOf).filter(v=>isFinite(v)&&v>0);if(d[0])sx=d[0];if(d[1])sy=d[1]}
  for(let x=Math.ceil(xa/sx)*sx;x<=xb+1e-9;x+=sx){s+=`<line x1="${X(x)}" x2="${X(x)}" y1="${T}" y2="${H-B}" stroke="currentColor" stroke-opacity=".08"/><text x="${X(x)}" y="${H-B+16}" text-anchor="middle">${+x.toFixed(3)}</text>`}
  for(let y=Math.ceil(ya/sy)*sy;y<=yb+1e-9;y+=sy){s+=`<line x1="${L}" x2="${W-Rr}" y1="${Y(y)}" y2="${Y(y)}" stroke="currentColor" stroke-opacity=".08"/><text x="${L-6}" y="${Y(y)+4}" text-anchor="end">${+y.toFixed(3)}</text>`}
  if(ya<0&&yb>0)s+=`<line x1="${L}" x2="${W-Rr}" y1="${Y(0)}" y2="${Y(0)}" stroke="currentColor" stroke-opacity=".5"/>`;
  if(xa<0&&xb>0)s+=`<line x1="${X(0)}" x2="${X(0)}" y1="${T}" y2="${H-B}" stroke="currentColor" stroke-opacity=".5"/>`;
  s+=`<line x1="${L}" x2="${L}" y1="${T}" y2="${H-B}" stroke="currentColor"/><line x1="${L}" x2="${W-Rr}" y1="${H-B}" y2="${H-B}" stroke="currentColor"/>`;
  S.f.forEach(([ex,lab],k)=>{let f;try{f=compile(ex,['x'])}catch(e){return}let d='',pen=false;for(let i=0;i<=400;i++){const x=xa+(xb-xa)*i/400;const y=f({x});const m=(yb-ya)*.02;if(!isFinite(y)||y<ya-m||y>yb+m){pen=false;continue}d+=(pen?'L':'M')+X(x).toFixed(1)+' '+Y(clamp(y,ya-(yb-ya)*.02,yb+(yb-ya)*.02)).toFixed(1);pen=true}
    s+=`<path d="${d}" fill="none" stroke="${cols[k%cols.length]}" stroke-width="3"/>`;if(lab)s+=`<text x="${W-Rr-4}" y="${T+14+k*16}" text-anchor="end" fill="${cols[k%cols.length]}" font-weight="700">${esc(lab)}</text>`});
  S.mark.forEach(([pt,lab])=>{const [x,y]=pt.split(',').map(numOf);s+=`<line x1="${X(x)}" x2="${X(x)}" y1="${Y(y)}" y2="${H-B}" stroke="currentColor" stroke-dasharray="4 4"/><line x1="${L}" x2="${X(x)}" y1="${Y(y)}" y2="${Y(y)}" stroke="currentColor" stroke-dasharray="4 4"/><circle cx="${X(x)}" cy="${Y(y)}" r="4.5" fill="currentColor"/>${lab?`<text x="${X(x)+8}" y="${Y(y)-8}">${esc(lab)}</text>`:''}`});
  if(S.xlabel)s+=`<text x="${W-Rr}" y="${H-4}" text-anchor="end" font-style="italic">${esc(S.xlabel)}</text>`;
  if(S.ylabel)s+=`<text x="${L+6}" y="${T+2}" font-style="italic">${esc(S.ylabel)}</text>`;
  return '<div class="fig">'+s+'</g></svg></div>';
}

/* ---------- questions en direct ---------- */
let CHAT_FILE=null,DICT=null;
function setChatCtx(){const c=CTX;const el=$('#chatCtx');if(!el)return;const h=location.hash.slice(1);
  if(c.ue&&(h.startsWith(c.ue.id)))el.textContent='Contexte : '+c.ue.code+(c.ch&&h.includes('-')?' · '+c.ch.num+' '+c.ch.title:'');else el.textContent='Contexte : général';}
function chatRender(){const log=$('#chatLog');const H=Store.get('chat',[]);
  log.innerHTML=H.length?H.map(m=>`<div class="msg ${m.role==='user'?'me':'bot'}">${m.role==='user'?esc(m.content).replace(/\n/g,'<br>')+(m.img?'<div class="small">Photo jointe</div>':''):'<div class="md">'+md(m.content)+'</div>'}</div>`).join(''):
  '<div class="msg bot"><div class="md"><p>Salut ! Pose-moi n’importe quelle question sur ton cours, un exercice ou ta méthode de travail. Je réponds avec les notations de ton poly. Tu peux aussi joindre une photo de ta copie.</p></div></div>';
  log.scrollTop=log.scrollHeight;
  const q=$('#chatQuick');const c=CTX;const inCh=c.ch&&location.hash.includes('-');
  const quick=inCh?['Résume-moi ce chapitre en 5 points','Donne-moi un exercice type examen sur ce chapitre','Quelles sont les erreurs classiques ici ?','Explique-moi comme si j’avais 12 ans']:['Comment organiser mes révisions cette semaine ?','Comment ne pas paniquer le jour de l’examen ?','Explique-moi la méthode de l’analyse-synthèse'];
  q.innerHTML=quick.map(t=>`<button type="button">${esc(t)}</button>`).join('');q.onclick=e=>{const b=e.target.closest('button');if(b){$('#chatInput').value=b.textContent;$('#chatForm').requestSubmit()}}}
async function chatSend(text){
  const H=Store.get('chat',[]);const c=CTX;const inCh=c.ch&&location.hash.includes('-');
  const ctx=inCh?`Contexte : l’étudiant travaille ${c.ue.code} (${c.ue.name}), chapitre ${c.ch.num} « ${c.ch.title} ». Voici le cours de référence (respecte ses notations) :\n${(c.ch.cours||'').slice(0,7000)}\n\n`:(c.ue?`Contexte : matière ${c.ue.code} (${c.ue.name}).\n`:'')+`Ses épreuves : ${UES.map(u=>u.code+' '+(examOf(u).date||'date inconnue')).join(', ')}. Aujourd’hui : ${todayISO()}.\n\n`;
  const img=CHAT_FILE;CHAT_FILE=null;$('#chatAttach').hidden=true;
  H.push({role:'user',content:text,img:!!img});Store.s.chat=H.slice(-30);Store.save(false);chatRender();
  const log=$('#chatLog');const div=document.createElement('div');div.className='msg bot';div.innerHTML='<div class="md"><span class="muted">Réflexion…</span></div>';log.appendChild(div);log.scrollTop=log.scrollHeight;
  const hist=H.slice(-11,-1).map(m=>({role:m.role,content:m.content}));
  try{const ans=await askClaude(ctx+'Question de l’étudiant : '+text,{history:hist.length?hist:null,images:img?[img]:null,onText:t=>{div.innerHTML='<div class="md">'+md(t)+'</div>';log.scrollTop=log.scrollHeight}});
    H.push({role:'assistant',content:ans});Store.s.chat=H.slice(-30);Store.save(false)}
  catch(err){div.innerHTML='<div class="md"><p class="muted">'+(err&&err.code==='unavailable'?'Les questions en direct fonctionnent quand cette page est ouverte dans Claude (claude.ai ou l’application). Ici, tu peux utiliser les indices et corrections écrits dans chaque station.':'Je n’ai pas pu répondre ('+esc(err&&(err.code||err.message)||'erreur')+'). Réessaie dans un instant.')+'</p></div>'}
}
function initChat(){
  const dr=$('#chat');
  const open=()=>{dr.hidden=false;setChatCtx();chatRender();setTimeout(()=>$('#chatInput').focus(),50)};
  $('#askOpen').onclick=open;document.addEventListener('click',e=>{if(e.target.closest('[data-ask]'))open()});
  $('#chatClose').onclick=()=>{dr.hidden=true};
  $('#chatClear').onclick=()=>{Store.s.chat=[];Store.save(false);chatRender()};
  $('#chatFile').onchange=e=>{CHAT_FILE=e.target.files[0]||null;const a=$('#chatAttach');a.hidden=!CHAT_FILE;a.textContent=CHAT_FILE?'Photo jointe : '+CHAT_FILE.name+' (envoyée avec ta question)':''};
  $('#chatForm').onsubmit=e=>{e.preventDefault();const t=$('#chatInput').value.trim();if(!t&&!CHAT_FILE)return;$('#chatInput').value='';chatSend(t||'Peux-tu corriger ma copie (photo jointe) ?')};
  $('#chatInput').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();$('#chatForm').requestSubmit()}};
  cap('dictation').then(d=>{if(!d)return;DICT=d;const b=$('#chatMic');b.hidden=false;let on=false;
    d.onFinal(({text})=>{const i=$('#chatInput');i.value=(i.value?i.value+' ':'')+text});
    d.onState(({state})=>{on=state==='listening';b.textContent=on?'■ Stop':'Dicter'});
    b.onclick=()=>{if(on){d.stop().catch(()=>{})}else d.start().catch(err=>{if(err&&err.code==='not_granted'){b.hidden=true}})}});
  cap('sample').then(s=>{if(!s)$('#askOpen').title='Disponible quand la page est ouverte dans Claude'});
}
// ---- app6-coach.js
/* ===== Icônes, motivation (XP, niveaux, série, tampons), feuille blanche, rappels et notifications ===== */
const ICONS={
 play:'<path d="M8 5.8v12.4a.8.8 0 0 0 1.2.7l10-6.2a.8.8 0 0 0 0-1.4l-10-6.2A.8.8 0 0 0 8 5.8z" fill="currentColor" stroke="none"/>',
 pause:'<path d="M8.5 5v14M15.5 5v14"/>',
 check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
 edit:'<path d="M4 20h4.2L19.4 8.8a2 2 0 0 0 0-2.8l-1.4-1.4a2 2 0 0 0-2.8 0L4 15.8z"/><path d="M13.5 6.5l4 4"/>',
 trash:'<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 grip:'<circle cx="9" cy="6" r="1.5"/><circle cx="15" cy="6" r="1.5"/><circle cx="9" cy="12" r="1.5"/><circle cx="15" cy="12" r="1.5"/><circle cx="9" cy="18" r="1.5"/><circle cx="15" cy="18" r="1.5"/>',
 bell:'<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/>',
 cal:'<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8.5 3v4M15.5 3v4"/>',
 copy:'<rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2"/><path d="M15.5 8.5V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7.5a2 2 0 0 0 2 2h2.5"/>',
 undo:'<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
 refresh:'<path d="M20 12a8 8 0 1 1-2.34-5.66"/><path d="M20 4v5h-5"/>',
 flame:'<path d="M12 21.5c-4 0-7-2.7-7-6.6 0-3.3 2.3-5.5 3.8-7.8.4 2 1.5 3.1 2.7 3.5.2-3.1 1.6-6 4-8.1.2 3.4 3.5 5.7 3.5 10.6 0 4-2.9 8.4-7 8.4z"/>',
 ticket:'<path d="M3 7.5A1.5 1.5 0 0 1 4.5 6h15A1.5 1.5 0 0 1 21 7.5v2.3a2.3 2.3 0 0 0 0 4.4v2.3a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 16.5v-2.3a2.3 2.3 0 0 0 0-4.4z"/><path d="M14.5 6v12" stroke-dasharray="1.5 2.2"/>',
 clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
 x:'<path d="M6 6l12 12M18 6L6 18"/>',
 arrow:'<path d="M4.5 12h15M13.5 6l6 6-6 6"/>',
 down:'<path d="M6 9l6 6 6-6"/>',
 moon:'<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>',
 download:'<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>',
 cards:'<rect x="3.5" y="7" width="12" height="13.5" rx="2"/><path d="M8.5 4h10a2 2 0 0 1 2 2v11"/>',
 stamp:'<circle cx="12" cy="12" r="8.5"/><path d="M8.2 12.3l2.6 2.6 5-5.2"/>',
 target:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>',
 spark:'<path d="M12 3.5l2 5.6 5.5 2-5.5 2L12 18.6l-2-5.5-5.5-2 5.5-2z"/>',
 bolt:'<path d="M13.5 3L5.5 13.5h6L10.5 21l8-10.5h-6z"/>',
 flag:'<path d="M5.5 21V4M5.5 4.5h11l-2 4 2 4h-11"/>',
 lock:'<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
 chat:'<path d="M4 5h16v11H9l-5 4z"/>',
 app:'<rect x="3.5" y="4.5" width="17" height="12.5" rx="2"/><path d="M8.5 20.5h7M12 17v3.5"/>',
 book:'<path d="M5 4.8A1.8 1.8 0 0 1 6.8 3H19v15.2H6.8A1.8 1.8 0 0 0 5 20z"/><path d="M5 20a1.8 1.8 0 0 0 1.8 1.8H19v-3.6"/><path d="M9 7.5h6"/>',
 left:'<path d="M14.5 6l-6 6 6 6"/>',
 right:'<path d="M9.5 6l6 6-6 6"/>',
 zin:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L20 20M10.5 7.8v5.4M7.8 10.5h5.4"/>',
 zout:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L20 20M7.8 10.5h5.4"/>',
 list:'<path d="M9 6.5h11M9 12h11M9 17.5h11"/><path d="M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01" stroke-width="3"/>',
 search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L20 20"/>',
 code:'<path d="M8.5 7.5L4 12l4.5 4.5M15.5 7.5L20 12l-4.5 4.5M13.5 5l-3 14"/>',
 info:'<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8h.01"/>'
};
function ic(n,cls=''){const fill=n==='grip';return `<svg class="ico${cls?' '+cls:''}" viewBox="0 0 24 24" aria-hidden="true" fill="${fill?'currentColor':'none'}" stroke="${fill?'none':'currentColor'}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[n]||''}</svg>`}

/* ---------- XP, niveaux, série, tampons ---------- */
const LEVELS=[[0,'Voyageur'],[120,'Habitué'],[300,'Abonné'],[600,'Navetteur'],[1000,'Aiguilleur'],[1500,'Conducteur'],[2200,'Chef de station'],[3000,'Chef de ligne'],[4000,'Ingénieur du réseau'],[5500,'Directeur du réseau']];
const BADGES=[
 ['depart','Premier départ','Termine ton premier onglet de station.','play',s=>Object.values(s.prog||{}).some(Boolean)],
 ['station','Station validée','Valide un chapitre (75 % de ses onglets).','stamp',()=>UES.some(u=>DATA[u.id]&&DATA[u.id].chapters.some(ch=>chapProgress(u.id,ch)>=0.75))],
 ['terminus','Terminus en vue','Termine 90 % d’une matière.','flag',()=>UES.some(u=>DATA[u.id]&&ueProgress(u)>=0.9)],
 ['sansfaute','Sans faute','Réussis un quiz à 100 %.','target',s=>Object.values(s.quiz||{}).some(q=>q&&q.total&&q.best===q.total)],
 ['serie3','Trois jours de suite','Atteins ton objectif du jour 3 jours d’affilée.','flame',()=>Gam.streak()>=3],
 ['serie7','Une semaine pleine','Atteins ton objectif 7 jours d’affilée.','flame',()=>Gam.streak()>=7],
 ['ponctuel','Ponctuel','Coche 10 blocs de ton planning.','cal',()=>Plan.doneCount()>=10],
 ['focus5','Cinq heures','Cumule 5 h de minuteur.','clock',()=>Gam.focusTotal()>=300],
 ['focus20','Vingt heures','Cumule 20 h de minuteur.','clock',()=>Gam.focusTotal()>=1200],
 ['cartes','Cent cartes','Révise 100 flashcards.','cards',s=>(s.cardsN||0)>=100],
 ['autonome','Autonome','Réussis seul 10 exercices.','spark',s=>Object.values(s.exo||{}).filter(v=>v==='ok').length>=10],
 ['eca','Codeur ECA','Réussis 10 codages ECA.','ticket',s=>((s.ecaStats||{}).ok||0)>=10],
 ['labo','Labo','Réussis 25 exercices du labo de calcul.','bolt',s=>Object.values(s.genStats||{}).reduce((a,b)=>a+(+b||0),0)>=25],
 ['levetot','Lève-tôt','Termine une séance commencée avant 8 h.','clock',s=>!!s.earlyBird],
 ['blanc','Examen blanc','Va au bout d’un examen blanc.','flag',s=>(s.mocks||0)>=1],
 ['lecteur','Rat de bibliothèque','Ouvre 5 polycopiés différents.','book',s=>Object.keys(s.pdfLast||{}).length>=5]
];
const Gam={
  GOAL:60,
  xp(){const x=Store.get('xp',null);return x&&typeof x==='object'?{total:+x.total||0,days:{...(x.days||{})}}:{total:0,days:{}}},
  level(t){if(t==null)t=this.xp().total;let i=0;LEVELS.forEach(([x],k)=>{if(t>=x)i=k});const cur=LEVELS[i],nx=LEVELS[i+1];return {n:i+1,name:cur[1],from:cur[0],to:nx?nx[0]:null,next:nx?nx[1]:null,p:nx?(t-cur[0])/(nx[0]-cur[0]):1,total:t}},
  today(){return this.xp().days[todayISO()]||0},
  award(n,why,silent){n=Math.round(n);if(!(n>0))return;const x=this.xp();const before=this.level(x.total).n;const d=todayISO();const was=x.days[d]||0;
    x.total+=n;x.days[d]=was+n;Store.s.xp=x;Store.save();const lv=this.level(x.total);
    if(lv.n>before)celebrate('Niveau '+lv.n+' : '+lv.name,'Tu montes en grade sur le réseau. Continue comme ça !');
    else if(was<this.GOAL&&x.days[d]>=this.GOAL){const s=this.streak();celebrate('Objectif du jour atteint','Série : '+s+' jour'+(s>1?'s':'')+' d’affilée.')}
    else if(!silent&&why)toast('+'+n+' points · '+why);try{if(window.QGcx&&QGcx.onPoints)QGcx.onPoints(n,why)}catch(e){}
    this.check();this.paint()},
  streak(){const days=this.xp().days;let n=0;const d=new Date();d.setHours(12,0,0,0);if((days[todayISO(d)]||0)<this.GOAL)d.setDate(d.getDate()-1);while((days[todayISO(d)]||0)>=this.GOAL){n++;d.setDate(d.getDate()-1)}return n},
  focusTotal(){return Object.values(Store.get('stats',{})).reduce((a,b)=>a+(+b||0),0)},
  check(){const got={...Store.get('badges',{})};const nw=[];BADGES.forEach(([id,name,,,test])=>{if(got[id])return;let ok=false;try{ok=!!test(Store.s)}catch(e){}if(ok){got[id]=todayISO();nw.push(name)}});
    if(nw.length){Store.s.badges=got;Store.save();setTimeout(()=>celebrate('Nouveau badge : '+nw[0],nw.length>1?'Et '+(nw.length-1)+' autre'+(nw.length>2?'s':'')+' : regarde tes badges dans l’onglet Motivation.':'Il rejoint tes badges dans l’onglet Motivation.'),700)}},
  paint(){const s=$('#chipStreak'),l=$('#chipLevel');const sk=this.streak(),lv=this.level(),td=this.today();
    if(s){$('span',s).textContent=sk+' j';s.title='Série : '+sk+' jour'+(sk>1?'s':'')+' d’affilée avec ton objectif atteint · aujourd’hui '+td+' / '+this.GOAL+' XP';s.classList.toggle('hot',td>=this.GOAL)}
    if(l){$('span',l).textContent='Niv. '+lv.n;l.title=lv.name+' · '+lv.total+' XP'+(lv.to?' · prochain niveau à '+lv.to+' XP':'')}},
  due(k,box){const D={...Store.get('flashDue',{})};const iv=[0,1,3,7][box]??1;const d=new Date();d.setDate(d.getDate()+iv);D[k]=todayISO(d);Store.s.flashDue=D;Store.s.cardsN=(Store.s.cardsN||0)+1},
  miss(key,i){const M={...Store.get('quizMiss',{})};const k=key+'/'+i;M[k]=(M[k]||0)+1;Store.s.quizMiss=M},
  hit(key,i){const M={...Store.get('quizMiss',{})};const k=key+'/'+i;if(M[k]){delete M[k];Store.s.quizMiss=M}},
  focus(min,st,skipped){const d=todayISO();const ue=(st&&st.link&&st.link.ue)||guessUe(st&&st.label);
    if(ue){const S={...Store.get('statsUe',{})};S[d]={...(S[d]||{})};S[d][ue]=(S[d][ue]||0)+min;Store.s.statsUe=S}
    if(new Date(Date.now()-min*60000).getHours()<8)Store.s.earlyBird=true;
    this.award(Math.max(1,Math.round(min/2)),'Séance de travail');
    if(!skipped&&st&&st.link&&st.link.iso)Notify.blockDone(st.link)}
};
function guessUe(label){const m=String(label||'').match(/^([A-Z0-9]{4})\b/);const u=m&&UES.find(x=>x.code===m[1]);return u?u.id:null}
function celebrate(title,sub){const el=document.createElement('div');el.className='stampfx';el.setAttribute('role','status');
  el.innerHTML=`<div class="stampfx-in"><span class="stampfx-ic">${ic('stamp')}</span><b>${esc(title)}</b><span>${esc(sub||'')}</span></div>`;cxHost().appendChild(el);
  try{const ac=Timer.ac;if(ac&&ac.state==='running'){const t=ac.currentTime+.03;[72,76,79,84].forEach((n,i)=>Timer.note(440*Math.pow(2,(n-69)/12),t+i*.09,.4,'triangle',.16,.9))}}catch(e){}
  setTimeout(()=>el.classList.add('out'),3400);setTimeout(()=>el.remove(),4000)}
/* prêt pour l’examen : 50 % parcours des stations, 30 % meilleurs scores aux quiz, 20 % cartes acquises */
function readiness(u){const d=DATA[u.id];if(!d)return null;const chs=d.chapters;const Q=Store.get('quiz',{}),F=Store.get('flash',{});let qs=0,ft=0,fm=0;
  chs.forEach(ch=>{const q=Q[u.id+'/'+ch.id];if(q&&q.total)qs+=q.best/q.total;(ch.flash||[]).forEach((c,i)=>{ft++;if((F[u.id+'/'+ch.id+'/'+i]||0)>=3)fm++})});
  return Math.round(100*(0.5*ueProgress(u)+0.3*(chs.length?qs/chs.length:0)+0.2*(ft?fm/ft:0)))}

/* ---------- questions en direct depuis un encadré ---------- */
function openChat(text,send){const dr=$('#chat');dr.hidden=false;setChatCtx();chatRender();if(text&&send)chatSend(text);else if(text)$('#chatInput').value=text;setTimeout(()=>$('#chatInput').focus(),60)}
function blkSource(el){const c=el.cloneNode(true);$$('.say,.hp,.cpy,.pref sup,.pdfchips',c).forEach(x=>x.remove());$$('.bt .k',c).forEach(k=>k.append(' : '));$$('.katex',c).forEach(k=>{const a=k.querySelector('annotation');k.replaceWith(document.createTextNode(a?' $'+a.textContent+'$ ':k.textContent))});return c.innerText.replace(/[ \t]+\n/g,'\n').trim()}

/* ---------- feuille blanche : rappel actif avant de relire ---------- */
function blankHTML(u,ch){const B=Store.get('blank',{});const v=(B[u.id+'/'+ch.id]||{}).txt||'';
  return `<details class="blank read"><summary><span class="bl-ic">${ic('spark')}</span><span><b>Feuille blanche</b><span class="muted small">Avant de relire, écris de mémoire tout ce que tu sais (3 minutes). C’est l’exercice qui fixe le mieux.</span></span>${ic('down')}</summary>
   <textarea rows="6" id="blank-${esc(u.id)}-${esc(ch.id)}" placeholder="Définitions, formules, méthodes, pièges… sans regarder le cours.">${esc(v)}</textarea>
   <div class="row"><button class="primary small" type="button" data-bl="cmp">Comparer avec les objectifs</button>${HAS_AI?'<button class="btn small" type="button" data-bl="ai">Faire relire par Claude</button>':''}</div>
   <div class="bl-out"></div></details>`}
function bindBlank(p,u,ch){const d=$('.blank',p);if(!d)return;const ta=$('textarea',d);const k=u.id+'/'+ch.id;
  ta.addEventListener('input',()=>{const B={...Store.get('blank',{})};B[k]={txt:ta.value,t:Date.now()};Store.s.blank=B;clearTimeout(ta._h);ta._h=setTimeout(()=>Store.save(),800)});
  d.addEventListener('click',e=>{const b=e.target.closest('[data-bl]');if(!b)return;const out=$('.bl-out',d);
    if(!ta.value.trim()){toast('Écris d’abord ce dont tu te souviens');ta.focus();return}
    if(b.dataset.bl==='cmp'){const obj=ch.objectifs||[];
      out.innerHTML=obj.length?`<p class="small muted" style="margin:10px 0 6px">Coche ce que ta feuille contenait déjà :</p><div class="bl-list">${obj.map((o,i)=>`<label class="chk"><input type="checkbox" data-o="${i}"><span>${md(o).replace(/^<p>|<\/p>$/g,'')}</span></label>`).join('')}</div><p class="small bl-score"></p>`:'<p class="muted">Pas d’objectifs listés pour ce chapitre : relis le cours et complète ta feuille d’une autre couleur.</p>';
      const aw={...Store.get('blankXp',{})};const key=k+'@'+todayISO();if(!aw[key]){aw[key]=1;Store.s.blankXp=aw;Gam.award(10,'Feuille blanche')}
      out.onchange=()=>{const n=$$('[data-o]:checked',out).length;const s=$('.bl-score',out);if(s)s.textContent=n+' / '+obj.length+' objectifs retrouvés de mémoire'+(n===obj.length?' : excellent !':n>=obj.length/2?' : bien, relis le reste.':' : relis le cours, puis refais la feuille demain.')}}
    else{out.innerHTML='<div class="ai"><div class="who">Claude</div><div class="out md"></div></div>';
      runAI(out,`Matière : ${u.code}. Chapitre ${ch.num} : ${ch.title}.\nCours de référence (notations à respecter) :\n${(ch.cours||'').slice(0,6000)}\n\nL’étudiant a écrit de mémoire, sans regarder le cours :\n"""${ta.value.slice(0,3000)}"""\n\nCompare avec le cours : ce qui est juste, ce qui est faux ou imprécis (avec la correction), puis les 3 notions importantes qui manquent. Termine par une note de mémorisation sur 10 et une phrase d’encouragement.`,null)}})}

/* ---------- icône de l’appli (installée comme application Windows) ---------- */
function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
function appIcon(size){const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d');const s=size/40;
  g.fillStyle='#101114';rr(g,0,0,size,size,10*s);g.fill();
  g.strokeStyle='#ffffff';g.lineWidth=4.8*s;g.lineCap='round';g.lineJoin='round';g.beginPath();g.moveTo(10*s,26.5*s);g.lineTo(10*s,10.5*s);g.lineTo(20*s,21.5*s);g.lineTo(30*s,10.5*s);g.lineTo(30*s,26.5*s);g.stroke();
  [['#e6261f',8.5],['#0a5cff',16.75],['#00a05a',25]].forEach(([col,x])=>{g.fillStyle=col;rr(g,x*s,31*s,6.5*s,3.2*s,1.6*s);g.fill()});
  return c.toDataURL('image/png')}

/* ---------- rappels : bannière dans la page + son + voix + notification système (appli Windows ou navigateur) ---------- */
const sayTime=s=>String(s).replace(/(\d{1,2})h(\d{2})/g,(m,h,mi)=>(+h)+' heures'+(mi==='00'?'':' '+(+mi)));
const Notify={
  dk:null,fl:null,_t:null,lastTray:'',_ti:null,
  cfg(){return Object.assign({on:true,lead:5,morning:true,nudge:true,eve:true,sound:true,voice:true,dismissed:false},Store.get('notif',{}))},
  set(k,v){const c={...Store.get('notif',{})};c[k]=v;Store.s.notif=c;Store.save()},
  async init(){
    try{this.dk=await cap('desktop')}catch(e){this.dk=null}
    if(this.dk&&this.dk.app){try{await this.dk.app.dock.setIcon(appIcon(256))}catch(e){}this.tray(true)}
    this.loop();setInterval(()=>this.loop(),20000);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden){this.stopFlash();this.loop()}});
    paintNotifPanels();
  },
  inApp(){return !!(this.dk&&this.dk.notification&&this.dk.permissions)},
  async state(){
    if(this.inApp()){try{const s=await this.dk.permissions.state('notifications');return s==='granted'?'app-on':s==='denied'?'app-denied':'app-off'}catch(e){return 'app-off'}}
    let inst='unavailable';try{if(this.dk&&this.dk.install)inst=await this.dk.install.state()}catch(e){}
    if(inst==='available')return 'install';if(inst==='installed')return 'open';
    try{if('Notification' in window&&Notification.permission==='granted')return 'web-on'}catch(e){}
    return 'none';
  },
  async enable(){
    const st=await this.state();
    if(st==='app-off'){try{const r=await this.dk.permissions.request(['notifications','menu-bar']);if(r.notifications==='granted'){toast('Notifications Windows activées');this.dk.notification.show({body:'Rappels activés : je te préviens quand il faut commencer à travailler.'}).catch(()=>{});this.tray(true)}else toast('Notifications non autorisées pour l’instant',4000)}catch(e){toast('Notifications indisponibles : '+String(e&&e.message||e).slice(0,90),5000)}}
    else if(st==='app-denied'){try{await this.dk.permissions.manage()}catch(e){toast('Ouvre les permissions depuis l’icône de l’appli')}}
    else if(st==='install'){try{const r=await this.dk.install.request();if(r==='installed')toast('Installation lancée : ouvre l’appli « Mes finaux A26 », puis « Activer les notifications »',8000);else if(r==='failed')toast('L’installation a échoué, réessaie plus tard')}catch(e){toast('Installation impossible depuis cette fenêtre')}}
    else if(st==='open'){try{await this.dk.install.open()}catch(e){toast('Ouvre l’appli « Mes finaux A26 » depuis le menu Démarrer')}}
    else{let ok=false;try{if('Notification' in window){const p=await Promise.race([Notification.requestPermission(),sleep(6000).then(()=>'timeout')]);ok=p==='granted'}}catch(e){}
      toast(ok?'Notifications du navigateur activées':'Ce navigateur bloque les notifications ici. Les rappels s’affichent dans la page, avec son et voix ; pour être prévenu site fermé, ajoute les alarmes à ton agenda.',ok?3000:9000)}
    paintNotifPanels();
  },
  async system(title,body){const txt=(title+' — '+body).slice(0,300);
    if(this.inApp()){try{await this.dk.notification.show({body:txt});return true}catch(e){}}
    try{if('Notification' in window&&Notification.permission==='granted'){new Notification(title,{body});return true}}catch(e){}
    return false},
  alert(o){
    const c=this.cfg();const wrap=$('#alarms');if(!wrap)return;
    const el=document.createElement('div');el.className='alarm'+(o.ue?' c-'+o.ue:'');el.setAttribute('role','alert');
    el.innerHTML=`<div class="al-top">${o.ue?`<span class="badge">${esc(UE(o.ue).code)}</span>`:`<span class="al-ic">${ic('bell')}</span>`}<b>${esc(o.title)}</b><button class="icon" type="button" data-al="x" aria-label="Fermer">${ic('x')}</button></div><p>${esc(o.body)}</p><div class="row">${o.item?`<button class="primary small" type="button" data-al="go">${ic('play')} Démarrer</button><button class="btn small" type="button" data-al="snooze">Dans 10 min</button>`:`<button class="primary small" type="button" data-al="x">C’est noté</button>`}</div>`;
    const close=()=>{el.classList.add('out');setTimeout(()=>el.remove(),280);this.stopFlash()};
    el.onclick=e=>{const b=e.target.closest('[data-al]');if(!b)return;const a=b.dataset.al;
      if(a==='go'&&o.item)startBlock(o.item.iso,o.item.id);
      if(a==='snooze'){setTimeout(()=>this.alert({...o,title:'Rappel · '+o.title}),10*60000);toast('Je te le rappelle dans 10 minutes')}
      close()};
    wrap.prepend(el);while(wrap.children.length>3)wrap.lastElementChild.remove();
    if(c.sound){try{Timer.melody('carillon')}catch(e){}}
    if(c.voice&&o.speak&&!TTS.busy)setTimeout(()=>{try{if(!TTS.busy)TTS.play([{text:sayTime(o.title)+'. '+sayTime(o.body),id:0}])}catch(e){}},c.sound?3600:200);
    if(document.hidden||!document.hasFocus())this.system(o.title,o.body);
    this.flash(o.title);
  },
  flash(t){if(!document.hidden)return;clearInterval(this.fl);let on=false;this.fl=setInterval(()=>{if(!document.hidden){this.stopFlash();return}on=!on;document.title=on?'● '+t:'Mes finaux A26'},1300)},
  stopFlash(){if(this.fl){clearInterval(this.fl);this.fl=null;document.title='Mes finaux A26';try{Timer.paint()}catch(e){}}},
  phase(p){if(!(document.hidden||!document.hasFocus()))return;const m={work:['Au travail !','Fin de la pause : session '+Timer.st.cycle+'.'],brk:['Pause !','Lève-toi, étire-toi, bois un verre d’eau.'],long:['Grande pause !','Bravo : aère-toi quelques minutes.'],end:['Séance terminée','Excellent travail. Pense à cocher ton bloc.']}[p];if(m)this.system(m[0],m[1])},
  blockDone(link){const {it}=Plan.find(planGet(),link.iso,link.id);if(!it||it.done)return;const wrap=$('#alarms');if(!wrap)return;
    const el=document.createElement('div');el.className='alarm'+(it.ue?' c-'+it.ue:'');el.setAttribute('role','status');
    el.innerHTML=`<div class="al-top">${it.ue?`<span class="badge">${esc(UE(it.ue).code)}</span>`:`<span class="al-ic">${ic('check')}</span>`}<b>Session terminée</b><button class="icon" type="button" data-al="x" aria-label="Fermer">${ic('x')}</button></div><p>Tu as fini « ${esc(itemTitle(it))} » ?</p><div class="row"><button class="primary small" type="button" data-al="ok">${ic('check')} Cocher le bloc</button><button class="btn small" type="button" data-al="x">Pas encore</button></div>`;
    el.onclick=e=>{const b=e.target.closest('[data-al]');if(!b)return;if(b.dataset.al==='ok')Plan.setDone(link.iso,link.id,true);el.classList.add('out');setTimeout(()=>el.remove(),280)};
    wrap.prepend(el)},
  loop(){
    const c=this.cfg();const st=planGet();const now=new Date();const iso=todayISO(now);const mins=now.getHours()*60+now.getMinutes();
    let F=Store.get('notifFired',{});if(F.d!==iso)F={d:iso};
    const fire=(k,fn)=>{if(F[k])return false;F[k]=1;Store.s.notifFired=F;Store.save(false);try{fn()}catch(e){console.error(e)}return true};
    if(c.on&&Array.isArray(st.days)){
      const d=st.days.find(x=>x.iso===iso);
      if(d&&!d.off){
        const its=d.items.filter(i=>!i.free).sort(byTime);
        if(its.length){
          const first=its[0];const none=!its.some(i=>i.done);const lead=+c.lead||0;
          if(c.morning&&none){const t=tmin(first.time)-15-lead;if(mins>=t&&mins<tmin(first.time)+60&&fire('morning',()=>this.alert({title:'Il faut commencer à travailler !',body:'Aujourd’hui : '+its.length+' bloc'+(its.length>1?'s':'')+', le premier à '+first.time+' ('+itemLabel(first)+').',ue:first.ue,item:{iso,id:first.id},speak:true}))&&mins>=tmin(first.time)-lead){F['b'+first.id]=1;Store.s.notifFired=F}}
          its.forEach(it=>{if(it.done)return;const s0=tmin(it.time);if(mins>=s0-lead&&mins<s0+15)fire('b'+it.id,()=>{const ahead=s0-mins;this.alert({title:ahead>0?'Dans '+ahead+' min : '+it.time:'C’est l’heure : '+it.time,body:itemLabel(it)+(itemSub(it)?' · '+itemSub(it):''),ue:it.ue,item:{iso,id:it.id},speak:true})})});
          if(c.nudge&&none&&!Timer.st.running){const t=tmin(first.time)+30;if(mins>=t&&mins<t+180)fire('nudge',()=>{const nx=nextBlock();const it=nx&&nx.today?nx.it:first;this.alert({title:'Tu n’as pas encore commencé',body:'Un seul bloc suffit pour lancer la journée : '+itemLabel(it)+'. Le plus dur, c’est de démarrer.',ue:it.ue,item:{iso,id:it.id},speak:true})})}
        }
      }
    }
    if(c.on&&c.eve&&mins>=18*60&&mins<23*60){const ex=examsOn(addDays(iso,1)).filter(x=>x.start);if(ex.length)fire('eve',()=>this.alert({title:'Demain : épreuve'+(ex.length>1?'s':'')+' de '+ex.map(x=>x.code).join(' et '),body:ex.map(x=>x.code+' à '+x.start.replace(':','h')+(x.room?', salle '+x.room:'')).join(' · ')+'. Révision express ce soir, prépare ta trousse et couche-toi tôt.',ue:ex[0].id,speak:true}))}
    this.tray();
  },
  soon(){clearTimeout(this._t);this._t=setTimeout(()=>this.tray(),900)},
  async tray(force){
    if(!(this.dk&&this.dk.tray&&this.dk.permissions))return;
    try{if(await this.dk.permissions.state('menu-bar')!=='granted')return;
      const nx=nextBlock();const tip=nx?('Prochain bloc '+(nx.today?'':frDate(parseISO(nx.iso),false)+' ')+nx.it.time+' · '+itemLabel(nx.it)):'Aucun bloc à venir';
      if(!force&&tip===this.lastTray)return;this.lastTray=tip;
      const show=()=>{this.dk.window.show().catch(()=>{})};
      await this.dk.tray.set({icon:this._ti||(this._ti=appIcon(64)),iconIsTemplate:false,title:'Finaux A26',toolTip:tip.slice(0,100),menu:[
        {label:nx?('Démarrer : '+itemTitle(nx.it)).slice(0,60):'Ouvrir le planning',click:()=>{show();if(nx)startBlock(nx.iso,nx.it.id);else location.hash='planning'}},
        {label:'Planning',click:()=>{show();location.hash='planning'}},{label:'Minuteur',click:()=>{show();location.hash='minuteur'}},{label:'Révision du jour',click:()=>{show();location.hash='revision'}}]});
    }catch(e){}
  }
};
async function paintNotifPanels(){
  const box=$('#notifCard'),nudge=$('#notifNudge');if(!box&&!nudge)return;
  const c=Notify.cfg();const st=await Notify.state();
  const S={'app-on':['ok','Notifications Windows actives','Je te préviens à chaque début de bloc, même appli réduite. Garde-la ouverte (réduite) pendant tes journées de révision.'],
    'app-off':['warn','Notifications Windows à activer','Un clic et l’appli pourra t’envoyer de vraies notifications.'],
    'app-denied':['bad','Notifications refusées','Rétablis-les dans les permissions de l’appli.'],
    'install':['warn','Reçois de vraies notifications Windows','Installe le site comme application : il te prévient à l’heure de chaque bloc et garde le minuteur dans la barre des tâches.'],
    'open':['ok','Appli Windows installée','Ouvre-la pour recevoir les notifications Windows à chaque bloc.'],
    'web-on':['ok','Notifications du navigateur actives','Je te préviens tant que cette page est ouverte.'],
    'none':['warn','Rappels dans la page','Ils s’affichent avec une mélodie et une annonce vocale tant que cette page est ouverte, même dans un onglet en arrière-plan.']}[st];
  const B={'app-off':'Activer les notifications','app-denied':'Ouvrir les permissions','install':'Installer l’appli Windows','open':'Ouvrir l’appli','none':'Activer les notifications'}[st];
  if(box){
    box.innerHTML=`<div class="nt-head"><span class="nt-ic ${S[0]}">${ic('bell')}</span><div><b>Rappels pour te mettre au travail</b><div class="small muted">${S[1]}</div></div></div>
     <p class="small" style="margin:10px 0">${S[2]}</p>
     ${B?`<button class="primary wide" type="button" data-n="enable">${ic(st==='install'||st==='open'?'app':'bell')} ${B}</button>`:''}
     <div class="nt-set">
      <label class="chk"><input type="checkbox" data-nc="on" id="nc-on"${c.on?' checked':''}> Me prévenir au début de chaque bloc</label>
      <label class="f">Moment du rappel<select data-nc="lead" id="nc-lead">${[[0,'À l’heure pile'],[5,'5 min avant'],[10,'10 min avant'],[15,'15 min avant']].map(([k,n])=>`<option value="${k}"${+c.lead===k?' selected':''}>${n}</option>`).join('')}</select></label>
      <label class="chk"><input type="checkbox" data-nc="morning" id="nc-morning"${c.morning?' checked':''}> « Il faut commencer » avant le premier bloc</label>
      <label class="chk"><input type="checkbox" data-nc="nudge" id="nc-nudge"${c.nudge?' checked':''}> Relance si rien n’est commencé 30 min après</label>
      <label class="chk"><input type="checkbox" data-nc="eve" id="nc-eve"${c.eve?' checked':''}> Veille d’épreuve, à 18 h</label>
      <div class="row" style="gap:4px 16px"><label class="chk"><input type="checkbox" data-nc="sound" id="nc-sound"${c.sound?' checked':''}> Mélodie</label><label class="chk"><input type="checkbox" data-nc="voice" id="nc-voice"${c.voice?' checked':''}> Voix</label></div>
     </div>
     <div class="row"><button class="btn small" type="button" data-n="test">${ic('bell')} Tester</button><button class="btn small" type="button" data-n="ics">${ic('download')} Alarmes dans mon agenda</button></div>
     <p class="note" style="margin-top:12px">L’agenda (.ics) fait sonner ton téléphone même site fermé : chaque bloc a son alarme. Apple Calendrier et Outlook gardent les alarmes ; dans Google Agenda, active les notifications par défaut de l’agenda importé.</p>`;
    box.onchange=e=>{const k=e.target.dataset.nc;if(!k)return;Notify.set(k,e.target.type==='checkbox'?e.target.checked:+e.target.value)};
    box.onclick=e=>{const b=e.target.closest('[data-n]');if(!b)return;const a=b.dataset.n;
      if(a==='enable')Notify.enable();
      else if(a==='ics')exportICS();
      else if(a==='test'){Timer.ctx();const nx=nextBlock();Notify.alert(nx?{title:'C’est l’heure : '+nx.it.time,body:itemLabel(nx.it)+' (exemple de rappel)',ue:nx.it.ue,item:{iso:nx.iso,id:nx.it.id},speak:true}:{title:'Il faut commencer à travailler !',body:'Exemple de rappel : crée ton planning pour recevoir les vrais.',speak:true});if(!(document.hidden||!document.hasFocus()))Notify.system('Exemple de rappel','Voici à quoi ressemble une notification.')}};
  }
  if(nudge){
    const show=!c.dismissed&&!['app-on','web-on'].includes(st);
    nudge.innerHTML=show?`<section class="band tight"><div class="wrap"><div class="nudge"><span class="nt-ic warn">${ic('bell')}</span><div><b>${st==='install'?'Installe l’appli pour recevoir des notifications Windows':'Active tes rappels'}</b><p class="small muted" style="margin:2px 0 0">${st==='install'?'Elle te prévient quand il faut commencer à travailler, à l’heure de chaque bloc de ton planning.':'Je te préviens quand il faut commencer à travailler, à l’heure de chaque bloc de ton planning.'}</p></div><div class="row"><button class="primary small" type="button" data-nn="go">${st==='install'?'Installer':'Activer'}</button><a class="btn small" href="#planning">Réglages</a><button class="ghost small" type="button" data-nn="later">Plus tard</button></div></div></div></section>`:'';
    nudge.onclick=e=>{const b=e.target.closest('[data-nn]');if(!b)return;if(b.dataset.nn==='go')Notify.enable();else{Notify.set('dismissed',true);nudge.innerHTML=''}};
  }
}
// ---- app7-pages.js
/* ===== Accueil (plan de métro), page matière, examen blanc, révision du jour, progression ===== */
const LC={mt1d:'mt',ps1b:'ps',pm1b:'pm',ge00:'ge',cm1b:'cm',if1b:'if'};
const MOISC=['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];
const clockTxt=()=>{const d=new Date();return pad(d.getHours())+':'+pad(d.getMinutes())};
const cdShort=d=>d?cdTxt(d):'—';
let HOME_RO=null;

/* ---------- ACCUEIL ---------- */
function lineCard(u){const d=DATA[u.id];const rd=readiness(u);const dt=examDate(u);const chs=d?d.chapters:[];
  return `<a class="card ue-card c-${u.id}" href="#${u.id}">
   <div class="top2"><span class="badge lg">${esc(u.code)}</span><div><b>${esc(u.name)}</b><div class="muted small">${d?chs.length+' stations · '+Math.round(ueProgress(u)*100)+' % du parcours':esc(u.who)}</div></div></div>
   <div class="mini-line${chs.length?'':' wip'}">${chs.length?chs.map(ch=>{const q=chapProgress(u.id,ch);return `<i class="${q>=0.75?'f':q>0?'h':''}" title="${esc(ch.num+' · '+ch.title)}"></i>`}).join(''):'<span>ligne en travaux</span>'}</div>
   <div class="uc-foot"><span><b>${rd==null?'—':rd+' %'}</b><small>${rd==null?'support à ajouter':'prêt pour l’épreuve'}</small></span><span class="uc-cd"><b>${esc(cdShort(dt))}</b><small>${dt?esc(frDate(dt,false)):'date à compléter'}</small></span></div>
  </a>`}
function last7(){const days=Gam.xp().days;const out=[];const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()-6);for(let k=0;k<7;k++){const iso=todayISO(d);out.push({ok:(days[iso]||0)>=Gam.GOAL,td:k===6,l:JOURS[d.getDay()].slice(0,1).toUpperCase(),t:frDate(d)+' : '+(days[iso]||0)+' XP'});d.setDate(d.getDate()+1)}return out}
async function viewHome(v){
  await Promise.all(UES.filter(u=>u.content).map(u=>loadUE(u.id).catch(()=>null)));
  CTX={ue:null,ch:null};
  const exams=UES.map(u=>({u,d:examDate(u),e:examOf(u)})).sort((a,b)=>(a.d||9e15)-(b.d||9e15));
  const first=exams.find(x=>x.d&&daysTo(x.d)>=0);const nFirst=first?daysTo(first.d):null;
  const extras=UES.flatMap(u=>(u.extra||[]).map(x=>({u,x,d:parseISO(x.date)}))).filter(o=>daysTo(o.d)>=0).sort((a,b)=>a.d-b.d);
  const ex1=extras[0]&&(!first||extras[0].d<first.d)?extras[0]:null;
  const st=planGet();const hasPlan=Array.isArray(st.days)&&st.days.length>0;
  const nx=nextBlock();const live=nx&&nx.today&&tmin(nx.it.time)<=new Date().getHours()*60+new Date().getMinutes();
  const lv=Gam.level();const sk=Gam.streak();const xpT=Gam.today();const pool=reviewPool();const dueN=pool.due.length+pool.miss.length;
  const td=hasPlan?st.days.find(d=>d.iso===todayISO()):null;const tIt=td&&!td.off?td.items.filter(i=>!i.free):[];const tDn=tIt.filter(i=>i.done).length;
  const focusT=Store.get('stats',{})[todayISO()]||0;const pct=Math.min(100,Math.round(xpT/Gam.GOAL*100));
  const nxU=nx&&nx.it.ue?UE(nx.it.ue):null;
  v.innerHTML=`
  <section class="band hero"><div class="wrap">
   <div class="hero-top">
    <div class="hero-txt"><h1>Ton plan de révision des finaux A26</h1>
     <p class="lede">${first?`Premier terminus dans <b>${nFirst} jour${nFirst>1?'s':''}</b> : ${esc(first.u.code)}, ${esc(frDate(first.d))}${first.e.start?' à '+esc(first.e.start.replace(':','h')):''}. Une station par jour et tu arrives à l’heure.`+(ex1?` Avant ça : ${esc(ex1.x.label.split(' (')[0])} de ${esc(ex1.u.code)}, ${esc(frDate(ex1.d))} (${esc(cdTxt(ex1.d))}).`:''):'Toutes tes épreuves sont passées. Bravo !'}</p></div>
    ${first?`<a class="cd-sign c-${first.u.id}" href="#${first.u.id}" title="Compte à rebours jusqu’à l’épreuve de ${esc(first.u.code)}"><span class="badge">${esc(first.u.code)}</span><b>${nFirst===0?'Jour J':'J−'+nFirst}</b><small>${esc(frDate(first.d,false))}</small></a>`:''}
   </div>
   <div class="mapbox"><svg class="map" id="metro" role="img" aria-label="Plan de métro des révisions : une ligne par matière, une station par chapitre, l’épreuve au terminus"></svg>
    <div class="legend"><span><i class="lg-st"></i>station = chapitre, pleine quand il est acquis</span><span><i class="lg-next"></i>prochaine station à travailler</span><span><i class="lg-term"></i>terminus = épreuve</span><span><i class="lg-today"></i>aujourd’hui</span></div></div>
  </div></section>
  <section class="band tight"><div class="wrap drivers">
   <div class="drv drv-next${nxU?' c-'+nxU.id:''}"><span class="drv-k">${nx?(nx.today?(live?'En cours':'Prochain bloc'):'Prochain bloc · '+esc(frDate(parseISO(nx.iso)))):'Ton planning'}</span>
    ${nx?`<div class="drv-time">${esc(nx.it.time)}</div><div class="drv-t">${nxU?`<span class="badge">${esc(nxU.code)}</span>`:''}<b>${esc(itemTitle(nx.it))}</b></div><small class="muted">${esc(itemSub(nx.it))}</small><div class="row"><button class="primary small" type="button" data-start="${esc(nx.iso)}|${esc(nx.it.id)}">${ic('play')} Démarrer</button><a class="ghost small" href="#planning">Planning</a></div>`
      :`<b class="drv-h">${hasPlan?'Plus rien de prévu':'Crée ton planning en une minute'}</b><small class="muted">${hasPlan?'Ajoute un bloc ou refais ton planning.':'Je répartis tes chapitres jusqu’aux épreuves, tu modifies ce que tu veux.'}</small><div class="row"><a class="primary small" href="#planning">${ic('cal')} ${hasPlan?'Ouvrir le planning':'Créer mon planning'}</a></div>`}</div>
   <div class="drv"><span class="drv-k">Objectif du jour</span><div class="ringrow"><svg class="gring" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="18" class="gr-bg"/>${pct?`<circle cx="22" cy="22" r="18" class="gr-fg" pathLength="100" stroke-dasharray="${pct} 100"/>`:''}</svg><div><b class="drv-h">${xpT} / ${Gam.GOAL} XP</b><small class="muted">${tIt.length?tDn+' / '+tIt.length+' blocs · ':''}${fmtMin(focusT)} de minuteur</small></div></div><a class="ghost small" href="#progres">${ic('ticket')} Mes progrès</a></div>
   <div class="drv"><span class="drv-k">Révision éclair</span><div class="drv-big">${dueN}</div><small class="muted">${dueN?'carte'+(dueN>1?'s':'')+' à revoir aujourd’hui':pool.fresh.length?pool.fresh.length+' nouvelles cartes t’attendent':'termine un onglet pour débloquer des cartes'}</small><div class="row"><a class="primary small" href="#revision">${ic('cards')} Réviser 5 min</a></div></div>
   <div class="drv"><span class="drv-k">Série</span><div class="drv-big">${sk}<small> jour${sk>1?'s':''}</small></div><div class="week7">${last7().map(d=>`<i class="${d.ok?'on':''}${d.td?' td':''}" title="${esc(d.t)}">${d.l}</i>`).join('')}</div><small class="muted">${esc(lv.name)} · niveau ${lv.n}</small></div>
  </div></section>
  ${homeExtrasHTML()}
  <div id="notifNudge"></div>
  <section class="band tight"><div class="wrap grid g2 home2">
   <div><div class="h2row"><h2>Tableau des départs</h2><span class="clock" id="clock">${clockTxt()}</span></div>
    <div class="board">${exams.map(({u,d,e})=>`<a class="bl c-${u.id}" href="#${u.id}"><span class="badge">${esc(u.code)}</span><span class="dest"><b>${esc(e.label)}</b><small>${esc(e.room?'Salle '+e.room:(d?'Salle à confirmer':'Date et salle à confirmer'))}</small></span><span class="when">${d?esc(frDate(d,false)):'à compléter'}<small>${e.start?esc(e.start.replace(':','h'))+(e.end?'–'+esc(e.end.replace(':','h')):''):(d?'horaire à confirmer':'')}</small></span><span class="cd${d&&daysTo(d)>=0&&daysTo(d)<=7?' soon':''}">${esc(cdShort(d))}</span></a>`).join('')}</div>
    <p class="note">PM1B est évalué en contrôle continu : CC4-EV1 sur Moodle le mercredi 16 décembre, CC4-EV2 le lundi 4 janvier. IF1B et PM1B n’apparaissent pas dans le tableau officiel des finaux : vérifie leurs dates et corrige-les dans le planning si besoin (le tableau donne IF2B le jeudi 14 janvier, pas IF1B).</p></div>
   <div><div class="h2row"><h2>Aujourd’hui</h2><a class="btn small" href="#planning">${ic('cal')} Planning</a></div><div id="todayBox"></div></div>
  </div></section>
  <section class="band tight"><div class="wrap"><h2>Tes lignes</h2><div class="grid g3 lines">${UES.map(lineCard).join('')}</div></div></section>
  ${todayISO()<='2026-12-31'?`<section class="band tight"><div class="wrap"><a class="advent c-mt1d" href="https://cours.alexisfles.ch/calendrier/mt1/" target="_blank" rel="noopener"><span class="adv-day"><small>${esc(MOISC[new Date().getMonth()])}</small><b>${new Date().getDate()}</b></span><span><b>Calendrier de l’Avent MT1 : l’énigme du jour</b><small class="muted">Une énigme par jour sur le site du cours de maths. Cinq minutes pour garder le rythme.</small></span>${ic('arrow')}</a></div></section>`:''}
  <footer class="foot"><div class="wrap">Contenu tiré de tes polycopiés et diaporamas (MT1D, PM1, PS1) et du sujet d’entraînement Excel/VBA (IF1B) ; tous les PDF sont dans l’onglet Polycopiés. Les voix, les questions en direct et la synchronisation de ta progression utilisent Claude quand c’est disponible ; sinon ta progression reste dans ce navigateur.</div></footer>`;
  drawMetro($('#metro'));
  if(HOME_RO)HOME_RO.disconnect();HOME_RO=new ResizeObserver(()=>drawMetro($('#metro')));HOME_RO.observe($('.mapbox'));
  renderToday($('#todayBox'));paintNotifPanels();
  $('.drivers',v).onclick=e=>{const b=e.target.closest('[data-start]');if(!b)return;const [iso,id]=b.dataset.start.split('|');startBlock(iso,id)};
}
function drawMetro(svg){
  if(!svg||!svg.isConnected)return;
  const W=Math.max(300,Math.round(svg.parentElement.clientWidth)),narrow=W<640;
  const t0=new Date();t0.setHours(0,0,0,0);
  const ends=UES.map(u=>examDate(u)||new Date(2027,0,15));
  const tMax=new Date(Math.max(...ends.map(d=>+d))+2*864e5);
  const padL=narrow?58:96,padR=narrow?22:150,top=58,gap=narrow?62:72;
  const H=top+gap*UES.length+16;
  const X=d=>padL+(W-padL-padR)*clamp((d-t0)/(tMax-t0),0,1);
  svg.setAttribute('viewBox','0 0 '+W+' '+H);svg.setAttribute('height',H);
  const cs=getComputedStyle(document.documentElement);
  let g='';
  for(let d=new Date(t0);d<=tMax;d.setDate(d.getDate()+1)){if(d.getDay()!==1)continue;const x=X(d);g+=`<line x1="${x}" x2="${x}" y1="28" y2="${H-6}" class="wk"/><text x="${x+4}" y="20" class="wkt">${d.getDate()}/${d.getMonth()+1}</text>`}
  const fin=UES.map(u=>({d:examDate(u),l:examOf(u).label})).filter(o=>o.d&&/final/i.test(o.l)).map(o=>{const x=new Date(o.d);x.setHours(0,0,0,0);return +x});
  if(fin.length){const a=new Date(Math.min(...fin)),b=new Date(Math.max(...fin));b.setDate(b.getDate()+1);g+=`<rect x="${X(a)}" y="28" width="${Math.max(0,X(b)-X(a))}" height="${H-32}" class="exw"/>${narrow?'':`<text x="${X(a)+5}" y="${H-6}" class="exwt">semaine des finaux</text>`}`}
  const xt=X(t0);g+=`<line x1="${xt}" x2="${xt}" y1="30" y2="${H-6}" class="today"/>`;
  UES.forEach((u,k)=>{
    const col=cs.getPropertyValue('--'+LC[u.id]).trim()||'#888';
    const y=top+gap*k+12;const d=examDate(u);const xe=X(d||new Date(2027,0,15));const xs=xt+(narrow?4:14);
    const yb=y+(k%2?-13:13);const bend=xs+Math.min(54,(xe-xs)*.16);const data=DATA[u.id];
    g+=`<path d="M${xs-14} ${y} L${bend} ${y} L${bend+13} ${yb} L${xe-38} ${yb} L${xe-25} ${y} L${xe} ${y}" class="ln${data?'':' wip'}" stroke="${col}"/>`;
    g+=`<a href="#${u.id}" aria-label="Ligne ${esc(u.code)}"><rect x="${narrow?2:10}" y="${y-15}" width="${narrow?50:70}" height="30" rx="9" fill="${col}"/><text x="${narrow?27:45}" y="${y+5.5}" text-anchor="middle" class="lb${u.id==='ge00'?' dk':''}">${esc(u.code)}</text></a>`;
    const chs=data?data.chapters:[];const a=bend+26,b=xe-50,n=chs.length;const nextCh=chs.find(c=>chapProgress(u.id,c)<0.75);
    chs.forEach((ch,j)=>{const x=n===1?(a+b)/2:a+(b-a)*j/(n-1);const p=chapProgress(u.id,ch);const done=p>=0.75,part=p>0&&!done;
      g+=`<a class="st" href="#${u.id}-${ch.id}"><title>${esc(ch.num+' · '+ch.title)} · ${Math.round(p*100)} %</title>${ch===nextCh?`<circle cx="${x}" cy="${yb}" r="${narrow?11:13.5}" fill="${col}" class="halo"/>`:''}<circle cx="${x}" cy="${yb}" r="${narrow?6:7.5}" fill="${done?col:'var(--card)'}" stroke="${done?'var(--card)':col}" stroke-width="${part?5:3.5}"/>${narrow?'':`<text x="${x}" y="${k%2?yb+24+(j%2?12:0):yb-16-(j%2?12:0)}" text-anchor="middle" class="stt">${esc(ch.short||ch.num)}</text>`}</a>`});
    if(!data&&!narrow)g+=`<text x="${(bend+xe)/2}" y="${yb-12}" text-anchor="middle" class="wipt">ligne en travaux : support à ajouter</text>`;
    (u.extra||[]).forEach(o=>{const de=parseISO(o.date);if(daysTo(de)<0)return;const xx=Math.max(bend+16,Math.min(xe-44,X(de)));g+=`<g><title>${esc(o.label)}</title><rect x="${xx-7}" y="${yb-7}" width="14" height="14" transform="rotate(45 ${xx} ${yb})" class="cc"/>${narrow?'':`<text x="${xx}" y="${k%2?yb-16:yb+28}" text-anchor="middle" class="cct">${esc(o.label.split(' ')[0])} · ${de.getDate()}/${de.getMonth()+1}</text>`}</g>`});
    g+=`<rect x="${xe-9}" y="${y-9}" width="18" height="18" rx="3.5" class="term"/>`;
    g+=narrow?`<text x="${xe-13}" y="${y-15}" text-anchor="end" class="tt">${d?d.getDate()+'/'+(d.getMonth()+1):'date ?'}</text>`:`<text x="${xe+15}" y="${y+5}" class="tt">${d?d.getDate()+' '+MOISC[d.getMonth()]+' · '+esc(cdTxt(d)):'date ?'}</text>`;
  });
  g+=`<circle cx="${xt}" cy="34" r="11" class="here-p"/><circle cx="${xt}" cy="34" r="5.5" class="here"/><text x="${xt+14}" y="38.5" class="tdt">Aujourd’hui</text>`;
  svg.innerHTML=g;
}

/* ---------- PAGE MATIÈRE ---------- */
async function viewUE(v,u){
  const d=await loadUE(u.id);const ex=examOf(u),dt=examDate(u);CTX={ue:u,ch:null};
  const links=(u.links||[]).map(([t,url])=>`<a class="lnk" href="${esc(url)}" target="_blank" rel="noopener">${esc(t)} ↗</a>`).join('');
  const rd=readiness(u);
  const nextC=d?d.chapters.find(c=>chapProgress(u.id,c)<0.75):null;const nextTab=nextC?(TABS.find(([k])=>!Store.is(u.id+'/'+nextC.id+'/'+k))||TABS[0])[0]:null;
  const focus=Object.values(Store.get('statsUe',{})).reduce((a,o)=>a+((o||{})[u.id]||0),0);
  let body='';
  if(d){
    body=(u.id==='pm1b'?`<section class="band tight" style="padding-bottom:0"><div class="wrap">${aapPickerHTML(d)}</div></section>`:'')+`<section class="band"><div class="wrap ue-grid">
      <div><h2>Les stations</h2><div class="stations c-${u.id}">${d.chapters.map(ch=>{const p=chapProgress(u.id,ch);const keys=chapKeys(u.id,ch);return `<a class="station${p>=0.75?' done':''}${ch===nextC?' next':''}" href="#${u.id}-${ch.id}"><span class="node"></span><span class="st-txt"><span class="nm">${esc(ch.num)} · ${esc(ch.title)}</span><span class="chips">${TABS.map(([t,n],i)=>`<span class="chip${Store.is(keys[i])?' on':''}">${n}</span>`).join('')}</span></span><span class="pill">${Math.round(p*100)} %</span></a>`}).join('')}</div></div>
      <div class="ue-side">
        ${d.intro?`<div class="card md">${md(d.intro)}</div>`:''}
        ${u.id==='if1b'?Lab.cardHTML():''}
        ${u.id==='if1b'?`<a class="card linkcard" href="#if1b-x1-atelier"><span class="lc-ic">${ic('app')}</span><span><b>Atelier Excel interactif</b><span class="small muted">Le classeur du sujet dans ton navigateur : tape tes formules, elles sont calculées et vérifiées.</span></span></a><a class="card linkcard" href="#if1b-x2-atelier"><span class="lc-ic">${ic('play')}</span><span><b>Atelier VBA interactif</b><span class="small muted">Le UserForm UFVG2024 simulé, avec exécution pas à pas et fenêtre des variables.</span></span></a>`:''}
        ${uePolysCard(u)}
        <a class="card linkcard" href="#${u.id}-blanc"><span class="lc-ic">${ic('flag')}</span><span><b>Examen blanc</b><span class="small muted">Trois sujets d’annales tirés au hasard, chronométrés comme le jour J. Indices et corrections à la fin.</span></span></a>
        ${['ps1b','pm1b'].includes(u.id)?`<a class="card linkcard" href="#coder"><span class="lc-ic">${ic('ticket')}</span><span><b>Coder tes réponses sur la grille ECA</b><span class="small muted">Les contrôles sont corrigés par lecture optique : tout juste ou tout faux. Entraîne-toi au format exact (zéros de tête, signe, virgule, puissance de dix, unités).</span></span></a>`:''}
        <div class="card"><b>Annales et contrôles</b><p class="muted small" style="margin:4px 0 8px">Énoncés sans les réponses, indices progressifs, puis correction détaillée.</p><div class="annl">${d.chapters.map(ch=>ch.annales.length?`<a href="#${u.id}-${ch.id}-annales"><span>${esc(ch.short||ch.title)}</span><span class="pill">${ch.annales.length}</span></a>`:'').join('')}</div></div>
        ${focus?`<p class="note">Temps de minuteur compté sur ${esc(u.code)} : <b>${fmtMin(focus)}</b>.</p>`:''}
      </div></div></section>`;
  }else{
    body=`<section class="band"><div class="wrap read"><div class="empty"><h3>Cette ligne attend son support de cours</h3><p>Je n’ai reçu aucun document pour ${esc(u.code)}. Envoie-moi le polycopié, les TD et les annales dans la conversation et je construis les mêmes stations que pour les autres matières : rappels, cours, audio, vidéo, flashcards, quiz, exercices et annales corrigés.</p><p>En attendant, ${esc(u.code)} est déjà pris en compte dans ton planning et tu peux poser tes questions en direct.</p><button class="primary" type="button" data-ask>${ic('chat')} Poser une question sur ${esc(u.code)}</button></div></div></section>`;
  }
  v.innerHTML=`<section class="band ueband c-${u.id}"><div class="wrap">
    <div class="crumb onband"><a href="#accueil">Plan</a>›<span>Ligne ${esc(u.code)}</span></div>
    <div class="ue-id"><span class="badge xl">${esc(u.code)}</span><div><h1>${esc(u.name)}</h1><div class="ue-who">${esc(u.who)}</div></div></div>
    <div class="ue-stats">
      <div><small>Terminus</small><b>${dt?esc(frDate(dt)):'date à compléter'}</b><span>${ex.start?esc(ex.start.replace(':','h'))+(ex.end?'–'+esc(ex.end.replace(':','h')):''):''}${ex.room?(ex.start?' · ':'')+'salle '+esc(ex.room):''}</span></div>
      <div><small>Compte à rebours</small><b>${esc(cdTxt(dt))}</b><span>${esc(ex.label)}</span></div>
      ${d?`<div><small>Prêt pour l’épreuve</small><b>${rd} %</b><span class="meter"><i style="width:${rd}%"></i></span></div>`:''}
    </div>
    ${(u.extra||[]).length?`<p class="ue-extra">${u.extra.map(x=>'Avant : '+esc(x.label)+' le '+esc(frDate(parseISO(x.date)))).join('<br>')}</p>`:''}
    <div class="row ue-cta">${nextC?`<a class="btn on-band" href="#${u.id}-${nextC.id}-${nextTab}">${ic('play')} Continuer : ${esc(nextC.short||nextC.title)}</a>`:''}${d?`<a class="btn on-band ghosty" href="#${u.id}-blanc">${ic('flag')} Examen blanc</a>`:''}<button class="btn on-band ghosty" type="button" data-ask>${ic('chat')} Poser une question</button></div>
    ${links?`<div class="ue-links">${links}</div>`:''}
  </div></section>`+body;
  const pk=$('.aap-pick',v);if(pk)bindAapPicker(pk,u);
}

/* ---------- EXAMEN BLANC ---------- */
const Mock={iv:null,stop(){clearInterval(this.iv);this.iv=null}};
function parseDur(label){const s=String(label||'');let m=s.match(/(\d+)\s*h\s*(\d+)?/);if(m)return (+m[1])*60+(+(m[2]||0));m=s.match(/(\d+)\s*min/);return m?+m[1]:0}
async function viewMock(v,u){
  const d=await loadUE(u.id);if(!d){location.hash=u.id;return}
  CTX={ue:u,ch:null};
  const draw=()=>{const pool=[],extra=[];d.chapters.forEach(ch=>{(ch.annales||[]).forEach(e=>pool.push({ch,e,kind:'a'}));(ch.exos||[]).forEach(e=>{if((e.level||1)>=2)extra.push({ch,e,kind:'e'})})});
    const pick=[];const used=new Set();shuffle(pool).forEach(x=>{if(pick.length<3&&!used.has(x.ch.id)){pick.push(x);used.add(x.ch.id)}});shuffle(pool.concat(extra)).forEach(x=>{if(pick.length<3&&!pick.includes(x))pick.push(x)});return pick};
  let pick=draw();const mins=parseDur(examOf(u).label)||60;let ended=false;
  const fmt=s=>pad(Math.floor(s/3600))+':'+pad(Math.floor(s%3600/60))+':'+pad(s%60);
  const finish=timeUp=>{Mock.stop();const box=$('#mk');if(!box||ended)return;ended=true;box.classList.remove('locked');const s=$('#mkS');if(s)s.textContent=timeUp?'temps écoulé':'terminé';if(timeUp){try{Timer.melody('reveil')}catch(e){}}
    Store.s.mocks=(Store.s.mocks||0)+1;Store.save();Gam.award(30,'Examen blanc');toast(timeUp?'Temps écoulé ! Corrige-toi : indices, puis correction détaillée.':'À toi de te corriger : indices, puis correction détaillée.',5000);box.scrollIntoView({behavior:'smooth',block:'start'})};
  const render=()=>{Mock.stop();ended=false;
    v.innerHTML=`<section class="band ueband c-${u.id} mock-head"><div class="wrap">
      <div class="crumb onband"><a href="#accueil">Plan</a>›<a href="#${u.id}">${esc(u.code)}</a>›<span>Examen blanc</span></div>
      <div class="mock-top"><div><h1>Examen blanc ${esc(u.code)}</h1><p class="lede">${pick.length} sujet${pick.length>1?'s':''} tiré${pick.length>1?'s':''} au hasard dans tes annales, ${fmtMin(mins)} comme le jour J. Travaille sur une copie, sans indice ni correction : tout se débloque à la fin.</p></div>
       <div class="mock-clock"><b id="mkT">${fmt(mins*60)}</b><small id="mkS">prêt</small></div></div>
      <div class="row"><button class="btn on-band" type="button" data-m="go">${ic('play')} Commencer l’épreuve</button><button class="btn on-band ghosty" type="button" data-m="new">${ic('refresh')} Autre tirage</button><button class="btn on-band ghosty" type="button" data-m="end">${ic('flag')} Terminer et corriger</button></div>
    </div></section>
    <section class="band c-${u.id}"><div class="wrap read mock locked" id="mk">${pick.map((x,i)=>`<div class="mk-item"><div class="mk-src">Sujet ${i+1} · chapitre ${esc(x.ch.num)} · ${esc(x.ch.short||x.ch.title)}</div>${exoHTML(u,x.ch,x.e,x.kind)}</div>`).join('')||'<p class="empty">Pas encore d’annales pour cette matière.</p>'}</div></section>`;
    $$('.mk-item',v).forEach((el,i)=>bindExos(el,u,pick[i].ch));
    $('.mock-head',v).onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;const a=b.dataset.m;
      if(a==='go'){if(Mock.iv||ended)return;const end=Date.now()+mins*60000;const tick=()=>{const t=$('#mkT');if(!t){Mock.stop();return}const left=Math.max(0,Math.round((end-Date.now())/1000));t.textContent=fmt(left);$('#mkS').textContent='en cours';if(left<=0)finish(true)};Mock.iv=setInterval(tick,1000);tick();b.disabled=true;toast('Épreuve lancée : bon courage !')}
      else if(a==='new'){pick=draw();render()}
      else if(a==='end')finish(false)}};
  render();
}

/* ---------- RÉVISION DU JOUR (répétition espacée) ---------- */
function reviewPool(){const F=Store.get('flash',{}),D=Store.get('flashDue',{}),M=Store.get('quizMiss',{}),P=Store.get('prog',{});const today=todayISO();const due=[],fresh=[],miss=[];
  UES.forEach(u=>{const d=DATA[u.id];if(!d)return;d.chapters.forEach(ch=>{const key=u.id+'/'+ch.id;const studied=chapKeys(u.id,ch).some(k=>P[k]);
    (ch.flash||[]).forEach((c,i)=>{const k=key+'/'+i;if(k in F){if(D[k]?D[k]<=today:F[k]<3)due.push({k,u,ch,q:c[0],a:c[1]})}else if(studied)fresh.push({k,u,ch,q:c[0],a:c[1]})});
    (ch.quiz||[]).forEach((q,i)=>{if(M[key+'/'+i])miss.push({k:key+'/'+i,quiz:true,u,ch,q:q.q,a:q.ok.map(j=>q.opts[j]).join('\n\n'),exp:q.exp||''})})})});
  return {due,fresh,miss}}
function startReview(box,n){
  const P=reviewPool();let deck=shuffle(P.miss).slice(0,6).concat(shuffle(P.due)).slice(0,n);if(deck.length<n)deck=deck.concat(shuffle(P.fresh).slice(0,Math.min(10,n-deck.length)));deck=shuffle(deck);
  if(!deck.length){box.innerHTML=`<div class="empty">${ic('cards')}<h3>Rien à revoir pour l’instant</h3><p>Termine un onglet d’une station (Rappels, Cours…) : ses flashcards rejoindront ta révision du jour.</p><a class="primary" href="#accueil">Choisir une station</a></div>`;return}
  let k=0,flipped=false;const res={ok:0,mid:0,ko:0};const total=deck.length;
  const draw=()=>{
    if(k>=deck.length){Gam.award(10,'Révision terminée');box.innerHTML=`<div class="card rv-end"><h2>Série terminée</h2><p class="muted">${res.ok} su${res.ok>1?'es':'e'} · ${res.mid} presque · ${res.ko} à revoir. Les cartes ratées reviendront demain, les autres plus tard : c’est ce qui ancre la mémoire.</p><div class="row" style="justify-content:center"><button class="primary" type="button" data-r="again">${ic('refresh')} Encore une série</button><a class="btn" href="#accueil">Retour au plan</a></div></div>`;return}
    const c=deck[k];
    box.innerHTML=`<div class="rv-prog"><span class="pill">Carte ${Math.min(k+1,total)} / ${total}${deck.length>total?' + '+(deck.length-total)+' à reprendre':''}</span><span class="qprog"><i style="width:${Math.min(100,k/deck.length*100)}%"></i></span></div>
     <div class="fc-stage"><div class="fc rv c-${c.u.id}${flipped?' flip':''}" data-r="flip" tabindex="0" role="button" aria-label="Retourner la carte"><span class="side"><span class="badge">${esc(c.u.code)}</span> ${esc(c.ch.short||c.ch.title)} · ${c.quiz?'question de quiz ratée':flipped?'réponse':'question'}</span><div class="md${flipped?' ans':''}">${flipped?md(c.a)+(c.exp?'<div class="rv-exp">'+md(c.exp)+'</div>':''):md(c.q)}</div></div></div>
     <div class="row" style="justify-content:center">${flipped?`<button class="btn" type="button" data-r="g1">Je ne savais pas <span class="kbd">1</span></button><button class="btn" type="button" data-r="g2">Presque <span class="kbd">2</span></button><button class="primary" type="button" data-r="g3">Je savais <span class="kbd">3</span></button>`:`<button class="primary" type="button" data-r="flip">Retourner <span class="kbd">Espace</span></button>`}</div>`};
  const grade=g=>{const c=deck[k];
    if(c.quiz){if(g===3){const M={...Store.get('quizMiss',{})};delete M[c.k];Store.s.quizMiss=M}}
    else{const F={...Store.get('flash',{})};const b=F[c.k]??0;F[c.k]=g===3?Math.min(3,b+1+(b===0?1:0)):g===2?Math.max(1,Math.min(2,b)):1;Gam.due(c.k,F[c.k]);Store.s.flash=F}
    Store.save();res[g===3?'ok':g===2?'mid':'ko']++;Gam.award(2,'',true);if(g===1)deck.push(c);k++;flipped=false;draw()};
  box.onclick=e=>{const b=e.target.closest('[data-r]');if(!b)return;const a=b.dataset.r;if(a==='flip'){flipped=!flipped;draw()}else if(a[0]==='g')grade(+a[1]);else if(a==='again')startReview(box,n)};
  const kb=e=>{if(!document.body.contains(box)){document.removeEventListener('keydown',kb);return}const tg=e.target;if(!box.querySelector('.fc')||(tg&&tg.closest&&tg.closest('input,textarea,select')))return;if(e.key===' '){e.preventDefault();flipped=!flipped;draw()}else if(flipped&&['1','2','3'].includes(e.key))grade(+e.key)};
  document.removeEventListener('keydown',window._rvkb||(()=>{}));window._rvkb=kb;document.addEventListener('keydown',kb);
  draw();
}
function weakHTML(){
  const E=Store.get('exo',{}),Q=Store.get('quiz',{}),F=Store.get('flash',{});
  const redo=[];Object.entries(E).forEach(([k,val])=>{if(val!=='re')return;const [uid,cid,kind,id]=k.split('/');const d=DATA[uid];const ch=d&&d.chapters.find(c=>c.id===cid);if(!ch)return;const list=kind==='r'?ch.exorappels:kind==='e'?ch.exos:ch.annales;const ex=(list||[]).find(x=>x.id===id);redo.push({u:UE(uid),ch,t:ex?ex.title:'Exercice',h:'#'+uid+'-'+cid+'-'+(kind==='r'?'rappels':kind==='e'?'exos':'annales')})});
  const lowQ=[],hardF=[];UES.forEach(u=>{const d=DATA[u.id];if(!d)return;d.chapters.forEach(ch=>{const q=Q[u.id+'/'+ch.id];if(q&&q.total&&q.best/q.total<0.7)lowQ.push({u,ch,s:q.best+' / '+q.total});const n=(ch.flash||[]).filter((c,i)=>F[u.id+'/'+ch.id+'/'+i]===1).length;if(n)hardF.push({u,ch,n})})});
  const li=(arr,f)=>arr.length?`<div class="wk-list">${arr.slice(0,12).map(f).join('')}</div>`:'<p class="small muted">Rien pour l’instant.</p>';
  return `<div class="card"><h3>Exercices « à refaire »</h3>${li(redo,x=>`<a class="c-${x.u.id}" href="${x.h}"><span class="badge">${esc(x.u.code)}</span><span>${titleHTML(x.t)}<small>${esc(x.ch.short||x.ch.title)}</small></span></a>`)}</div>
   <div class="card"><h3>Quiz sous 70 %</h3>${li(lowQ,x=>`<a class="c-${x.u.id}" href="#${x.u.id}-${x.ch.id}-quiz"><span class="badge">${esc(x.u.code)}</span><span>${esc(x.ch.short||x.ch.title)}<small>record ${esc(x.s)}</small></span></a>`)}</div>
   <div class="card"><h3>Cartes qui résistent</h3>${li(hardF,x=>`<a class="c-${x.u.id}" href="#${x.u.id}-${x.ch.id}-flash"><span class="badge">${esc(x.u.code)}</span><span>${esc(x.ch.short||x.ch.title)}<small>${x.n} carte${x.n>1?'s':''} à revoir</small></span></a>`)}</div>`;
}
async function viewReview(v){
  await Promise.all(UES.filter(u=>u.content).map(u=>loadUE(u.id).catch(()=>null)));
  CTX={ue:null,ch:null};
  const P=reviewPool();const by={};P.due.concat(P.miss).forEach(c=>{by[c.u.id]=(by[c.u.id]||0)+1});
  v.innerHTML=`<section class="band"><div class="wrap">
    <div class="rv-head"><div><h1>Révision du jour</h1><p class="lede">Des cartes de toutes tes matières, mélangées. Celles que tu rates reviennent demain, celles que tu sais reviennent dans 3 puis 7 jours : tu révises juste avant d’oublier.</p></div>
     <div class="rv-sum"><div class="kpi"><b>${P.due.length}</b><span>cartes à revoir</span></div><div class="kpi"><b>${P.miss.length}</b><span>questions de quiz ratées</span></div><div class="kpi"><b>${P.fresh.length}</b><span>nouvelles cartes</span></div></div></div>
    <div class="rv-by">${UES.filter(u=>u.content).map(u=>`<span class="pill c-${u.id}"><span class="badge">${esc(u.code)}</span>${by[u.id]||0} à revoir</span>`).join('')}</div>
    <div class="row rv-start"><span class="small muted">Taille de la série :</span>${[10,20,30].map(n=>`<button class="btn small${n===20?' on':''}" type="button" data-n="${n}">${n} cartes</button>`).join('')}</div>
    <div id="rv" class="read rv-box"></div>
    <h2 style="margin-top:34px">À retravailler</h2><div class="grid g3">${weakHTML()}</div>
  </div></section>`;
  const box=$('#rv',v);let n=20;
  $('.rv-start',v).onclick=e=>{const b=e.target.closest('[data-n]');if(!b)return;n=+b.dataset.n;$$('.rv-start [data-n]',v).forEach(x=>x.classList.toggle('on',x===b));startReview(box,n)};
  startReview(box,n);
}

/* ---------- PROGRESSION ---------- */
async function viewProgress(v){
  await Promise.all(UES.filter(u=>u.content).map(u=>loadUE(u.id).catch(()=>null)));
  CTX={ue:null,ch:null};Gam.check();
  const x=Gam.xp(),lv=Gam.level(x.total),sk=Gam.streak(),got=Store.get('badges',{}),ft=Gam.focusTotal();
  const cards=Store.get('cardsN',0),blocks=Plan.doneCount();
  const end=new Date();end.setHours(12,0,0,0);const start=new Date(end);start.setDate(start.getDate()-((start.getDay()+6)%7)-7*11);
  const cells=[];for(let d=new Date(start);d<=end;d.setDate(d.getDate()+1)){const iso=todayISO(d);const val=x.days[iso]||0;cells.push({iso,lvl:val===0?0:val<20?1:val<Gam.GOAL?2:val<Gam.GOAL*2?3:4,t:frDate(d)+' : '+val+' XP'})}
  const S=Store.get('statsUe',{});const per={};Object.values(S).forEach(o=>Object.entries(o||{}).forEach(([k,m])=>{per[k]=(per[k]||0)+(+m||0)}));const maxU=Math.max(1,...Object.values(per));
  v.innerHTML=`<section class="band"><div class="wrap">
   <h1>Ta progression</h1>
   <div class="prog-top">
    <div class="pass" aria-label="Pass révisions">
     <div class="pass-head"><span class="pass-mark" aria-hidden="true"><svg viewBox="0 0 40 40"><rect width="40" height="40" rx="10" fill="#fff"/><path d="M10 26.5V10.5l10 11 10-11v16" fill="none" stroke="#101114" stroke-width="4.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span>Pass révisions A26</span><span class="pass-no">N° ${String(x.total).padStart(5,'0')}</span></div>
     <div class="pass-lv"><small>Niveau ${lv.n} sur ${LEVELS.length}</small><b>${esc(lv.name)}</b></div>
     <div class="pass-xp"><span class="meter"><i style="width:${Math.round(lv.p*100)}%"></i></span><small>${lv.total} XP${lv.to?' · encore '+(lv.to-lv.total)+' XP pour « '+esc(lv.next)+' »':' · niveau maximum'}</small></div>
     <div class="pass-stats"><div><b>${sk}</b><small>jour${sk>1?'s':''} de série</small></div><div><b>${fmtMin(ft)}</b><small>de minuteur</small></div><div><b>${blocks}</b><small>blocs cochés</small></div><div><b>${cards}</b><small>cartes révisées</small></div></div>
     <div class="pass-stripe" aria-hidden="true"></div>
    </div>
    <div class="card heat-card"><div class="h2row"><h3>Tes 12 dernières semaines</h3><span class="small muted">objectif : ${Gam.GOAL} XP par jour</span></div>
     <div class="heat">${cells.map(c=>`<i class="l${c.lvl}${c.iso===todayISO()?' td':''}" title="${esc(c.t)}"></i>`).join('')}</div>
     <div class="heat-leg small muted">Moins <i class="l0"></i><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i> Plus</div>
     <p class="small muted" style="margin:12px 0 0">Gagner des XP : onglet terminé +20, bloc du planning +10, quiz jusqu’à +40, exercice réussi seul +15, feuille blanche +10, minuteur +1 toutes les 2 minutes, flashcard +2, examen blanc +30.</p>
    </div>
   </div>
   <h2>Prêt pour chaque épreuve</h2>
   <div class="ready">${UES.map(u=>{const r=readiness(u);const dt=examDate(u);return `<a class="rd-row c-${u.id}" href="#${u.id}"><span class="badge">${esc(u.code)}</span><span class="rd-name">${esc(u.name)}</span><span class="rd-bar"><i style="width:${r||0}%"></i></span><b class="rd-v">${r==null?'—':r+' %'}</b><span class="rd-cd">${esc(cdShort(dt))}</span></a>`}).join('')}</div>
   <p class="note">Calcul : 50 % stations parcourues, 30 % meilleurs scores aux quiz, 20 % flashcards acquises.</p>
   <h2>Tes badges <span class="muted small">${Object.keys(got).filter(k=>BADGES.some(b=>b[0]===k)).length} / ${BADGES.length}</span></h2>
   <div class="stamps">${BADGES.map(([id,name,how,icn])=>`<div class="stamp${got[id]?' got':''}"><span class="sp-ic">${ic(got[id]?icn:'lock')}</span><b>${esc(name)}</b><small>${got[id]?'obtenu le '+esc(frDate(parseISO(got[id]),false)):esc(how)}</small></div>`).join('')}</div>
   <h2>Temps de travail par matière</h2>
   ${Object.keys(per).length?`<div class="ready">${UES.filter(u=>per[u.id]).map(u=>`<div class="rd-row c-${u.id}"><span class="badge">${esc(u.code)}</span><span class="rd-name">${esc(u.name)}</span><span class="rd-bar"><i style="width:${Math.round(per[u.id]/maxU*100)}%"></i></span><b class="rd-v">${fmtMin(per[u.id])}</b><span></span></div>`).join('')}</div>`:'<p class="empty">Lance un bloc de ton planning avec « Démarrer » : le temps du minuteur sera compté pour sa matière.</p>'}
  </div></section>`;
}

// ---- app5-polys.js
/* ===== Polycopiés : registre des PDF, renvois vers les pages, onglet « Polycopié », bibliothèque, lecteur intégré ===== */
const Polys={data:null,byId:{},_p:null,
  load(){if(this.data)return Promise.resolve(this.data);
    if(!this._p)this._p=fetch('data/polys.json?v='+(window.QG_DATA_V||1)).then(r=>{if(!r.ok)throw new Error('polys');return r.json()}).then(d=>{d.docs=d.docs.filter(x=>!x.missing);this.data=d;d.docs.forEach(x=>{this.byId[x.id]=x});return d}).catch(e=>{this._p=null;throw e});
    return this._p},
  doc(id){return this.byId[id]||null},
  ofUe(uid){const o=this.data&&this.data.order[uid];if(!o)return {cours:[],exos:[]};return {cours:o.cours.map(i=>this.byId[i]).filter(Boolean),exos:o.exos.map(i=>this.byId[i]).filter(Boolean)}},
  last(id){return (Store.get('pdfLast',{})||{})[id]||null}
};
function fmtSize(b){b=+b||0;return b>=1048576?(b/1048576).toFixed(1).replace('.',',')+' Mo':Math.max(1,Math.round(b/1024))+' ko'}
function docIc(d){return ic(!d?'book':d.kind==='zip'?'download':d.part==='corr'?'check':d.part==='cours'?'book':'edit')}

/* pastilles « Dans ton poly » sous un exercice (énoncés) ou dans sa correction (documents corrigés) */
function pchip(r,ans){const [id,page,label]=r;const d=Polys.doc(id);const pg=+page||1;const lab=label||(d?d.short:'Polycopié');
  if(d&&d.kind==='zip')return `<button type="button" class="pchip" data-dl="${esc(id)}" title="${esc(d.title)} : télécharger">${ic('download')}<span>${esc(lab)}</span></button>`;
  const hasP=/\bp\.\s?\d/.test(lab);
  return `<button type="button" class="pchip${ans?' ans':''}" data-pdf="${esc(id)}" data-page="${pg}" title="${esc((d?d.title+' · ':'')+'page '+pg)}">${ic(ans?'check':'book')}<span>${esc(lab)}</span>${hasP?'':`<span class="pg">p. ${pg}</span>`}</button>`}
function pdfChipsHTML(refs,ans){if(!Polys.data)return '';
  const list=(refs||[]).filter(r=>{const d=Polys.doc(r[0]);if(!d)return false;const isAns=d.part==='corr';return ans?isAns:!isAns});
  if(!list.length)return '';
  return `<div class="pdfchips"><span class="pc-k">${ans?ic('check')+'Corrigé d’origine :':ic('book')+'Énoncé complet dans le PDF :'}</span>${list.map(r=>pchip(r,ans)).join('')}</div>`}

/* renvois numérotés du cours (Théorème 1.1, Application 50, Exercice 4.11…) → page du PDF */
const REF_RE={
  mt1d:/(Définitions?|Théorèmes?|Propositions?|Propriétés?|Corollaires?|Lemmes?|Remarques?|Exemples?|Méthodes?|Illustrations?|Notations?)\s+(\d{1,2}\.\d{1,3})(?![\d])/g,
  ps1b:/(Applications?|Exercices?|Préliminaires?)\s+(\d{1,2})(?:\s*([.\-])\s*(\d{1,2}))?(?:\s?([A-E])(?![\w]))?/g,
  pm1b:/(Exercices?)\s+(\d{1,2}\.\d{1,2})(?![\d])/g
};
function refTarget(uid,m){const R=Polys.data&&Polys.data.refs&&Polys.data.refs[uid];if(!R)return null;
  if(uid==='mt1d')return R[m[2]]||null;
  const t=m[1].replace(/s$/,'');
  if(uid==='pm1b')return R[t+' '+m[2]]||null;
  const k=(sep)=>t+' '+m[2]+(m[4]?sep+m[4]:'')+(m[5]?' '+m[5]:'');
  return R[k(m[3]||'.')]||R[k(m[3]==='-'?'.':'-')]||(m[5]?R[t+' '+m[2]+(m[4]?'.'+m[4]:'')]:null)||null}
function linkRefs(root,uid){
  const re=REF_RE[uid];if(!root||!re||!Polys.data)return;
  const tw=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentElement&&n.parentElement.closest('.katex,code,pre,a,button,.say,.k,.hp,h1')?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});
  const nodes=[];while(tw.nextNode())nodes.push(tw.currentNode);
  nodes.forEach(n=>{const s=n.nodeValue;if(!s||s.length<5)return;re.lastIndex=0;let m,last=0,frag=null;
    while((m=re.exec(s))){if(m.index>0&&/[\wÀ-ÿ]/.test(s[m.index-1]))continue;const tg=refTarget(uid,m);if(!tg||!Polys.doc(tg[0]))continue;const d=Polys.doc(tg[0]);
      frag=frag||document.createDocumentFragment();frag.append(s.slice(last,m.index));
      const b=document.createElement('button');b.type='button';b.className='pref';b.dataset.pdf=tg[0];b.dataset.page=tg[1];
      b.title='Ouvrir '+(d?d.short:'le poly')+', page '+tg[1];b.innerHTML=esc(m[0])+'<sup>p.\u202f'+tg[1]+'</sup>';frag.append(b);last=m.index+m[0].length}
    if(frag){frag.append(s.slice(last));n.replaceWith(frag)}})}
/* pastille « p. 12 » au bout de chaque titre du cours */
function headChips(root,u,ch){
  const H=Polys.data&&Polys.data.heads&&Polys.data.heads[u.id]&&Polys.data.heads[u.id][ch.id];if(!root||!H||!H.length)return;
  const hs=$$('h2,h3,h4',root);
  H.forEach(([t,id,p,k])=>{const h=hs[k];const d=Polys.doc(id);if(!h||!d||h.querySelector('.hp'))return;
    const b=document.createElement('button');b.type='button';b.className='hp';b.dataset.pdf=id;b.dataset.page=p;b.title='Ouvrir '+(d?d.title:'le poly')+', page '+p;b.innerHTML=ic('book')+'p.\u202f'+p;h.append(b)})}

/* ---------- onglet « Polycopié » d’une station ---------- */
function ptRow(it){const d=Polys.doc(it.d);if(!d)return '';const zip=d.kind==='zip';
  const main=`<button type="button" class="pt-main" ${zip?`data-dl="${esc(d.id)}"`:`data-pdf="${esc(d.id)}" data-page="${+it.p||1}"`}><span class="pt-ic">${docIc(d)}</span><span class="pt-l"><b>${titleHTML(it.l)}</b><small>${esc(d.short)}${zip?' · archive .zip · '+fmtSize(d.size):' · page '+(+it.p||1)}</small></span></button>`;
  const right=it.c?`<span class="pt-r"><button type="button" class="pchip ans" data-pdf="${esc(it.c[0])}" data-page="${+it.c[1]}" title="Corrigé officiel, page ${+it.c[1]}">${ic('check')}<span>Corrigé</span><span class="pg">p. ${+it.c[1]}</span></button></span>`:`<span class="pt-go">${ic(zip?'download':'arrow')}</span>`;
  const toc=it.toc&&d.toc&&d.toc.length?`<details class="pt-toc"><summary>Sommaire de ce PDF (${d.toc.length} entrées)</summary><div class="toc-list">${d.toc.map(t=>`<button type="button" data-pdf="${esc(d.id)}" data-page="${t[1]}"><span>${esc(t[0])}</span><span class="pg">p. ${t[1]}</span></button>`).join('')}</div></details>`:'';
  return `<div class="pt-row">${main}${right}${toc}</div>`}
function polyTabHTML(u,ch){
  const secs=((Polys.data&&Polys.data.chap[u.id]&&Polys.data.chap[u.id][ch.id])||[]).map(s=>({...s,items:s.items.filter(i=>Polys.doc(i.d))})).filter(s=>s.items.length);
  if(!secs.length)return `<p class="empty">${Polys.data?'Pas de polycopié rattaché à cette station.':'La liste des polycopiés n’a pas pu se charger : vérifie ta connexion puis recharge la page.'}</p>`;
  const ids=[...new Set(secs.flatMap(s=>s.items.map(i=>i.d)))];
  const last=ids.map(id=>({id,l:Polys.last(id)})).filter(x=>x.l&&x.l.p&&Polys.doc(x.id)).sort((a,b)=>(b.l.t||0)-(a.l.t||0))[0];
  const tip=!secs.length?'':last?`<div class="pt-tip">${ic('book')}<div><b>Reprends ta lecture</b><div class="muted small">${esc(Polys.doc(last.id).short)} : tu t’es arrêté page ${last.l.p}.</div><div class="row" style="margin-top:8px"><button type="button" class="primary small" data-pdf="${esc(last.id)}" data-page="${last.l.p}">${ic('book')} Reprendre p. ${last.l.p}</button></div></div></div>`
    :`<div class="pt-tip">${ic('spark')}<div><b>Lire, puis se tester</b><div class="muted small">Lis le passage du poly une fois, crayon en main. Puis ferme-le et refais l’onglet Flashcards ou Quiz de mémoire : c’est le rappel actif qui fait retenir, pas la relecture.</div></div></div>`;
  return tip+secs.map(s=>s.items.length?`<div class="pt-sec"><h3>${esc(s.t)}</h3>${s.h?`<p class="muted small">${esc(s.h)}</p>`:''}<div class="pt-list">${s.items.map(ptRow).join('')}</div></div>`:'').join('')}

/* ---------- carte « Polycopiés » d’une page matière ---------- */
function uePolysCard(u){if(!Polys.data)return '';const o=Polys.ofUe(u.id);const all=[...o.cours,...o.exos];if(!all.length)return '';
  let body;
  if(u.id==='ps1b'){const ch=n=>{const c=Polys.doc('elec-c'+n),e=Polys.doc('elec-e'+n);if(!c&&!e)return '';return `<div class="row" style="gap:6px;align-items:center"><b style="min-width:2.6em" class="small">Ch. ${n}</b>${c?`<button type="button" class="pchip" data-pdf="${c.id}" data-page="${(Polys.last(c.id)||{}).p||1}">${ic('book')}<span>Cours</span></button>`:''}${e?`<button type="button" class="pchip" data-pdf="${e.id}" data-page="${(Polys.last(e.id)||{}).p||1}">${ic('edit')}<span>TD</span></button>`:''}</div>`};
    body=`<div class="ue-pchips">${[1,2,3,4,5,6,7].map(ch).join('')}${(()=>{const an=o.exos.filter(d=>!/^elec-e\d$/.test(d.id));return an.length?`<div class="row" style="gap:6px;margin-top:4px;flex-wrap:wrap"><b class="small" style="min-width:2.6em">Annales</b>${an.map(d=>`<button type="button" class="pchip${d.part==='corr'?' ans':''}" data-pdf="${esc(d.id)}" data-page="${(Polys.last(d.id)||{}).p||1}">${ic(d.part==='corr'?'check':'edit')}<span>${esc(d.short)}</span></button>`).join('')}</div>`:''})()}</div>`}
  else{const row=d=>{const L=Polys.last(d.id);return `<button type="button" ${d.kind==='zip'?`data-dl="${esc(d.id)}"`:`data-pdf="${esc(d.id)}" data-page="${L?L.p:1}"`}><span class="pt-ic">${docIc(d)}</span><span>${esc(d.short)}<small>${esc(d.title)}</small></span><span class="pill">${d.kind==='zip'?'.zip':L?'p. '+L.p:d.n+' p.'}</span></button>`};
    const grp=(t,l)=>l.length?`<h5>${t}</h5>`+l.map(row).join(''):'';
    body=`<div class="ue-polys">${grp('Cours',o.cours)}${grp('Exercices',o.exos)}</div>`}
  return `<div class="card"><b>Polycopiés</b><p class="muted small" style="margin:4px 0 6px">Tes PDF, ouverts directement à la bonne page.</p>${body}<a class="btn small" href="#polys-${u.id}">${ic('book')} Toute la bibliothèque</a></div>`}

/* ---------- accueil : rendez-vous proche + reprise de lecture ---------- */
function homeExtrasHTML(){let h='';
  const soon=UES.flatMap(u=>(u.extra||[]).filter(x=>x.prep).map(x=>({u,x,d:parseISO(x.date)}))).filter(o=>{const n=daysTo(o.d);return n>=0&&n<=7}).sort((a,b)=>a.d-b.d)[0];
  if(soon){const {u,x,d}=soon;const n=daysTo(d);const P=x.prep;
    h+=`<section class="band tight"><div class="wrap"><div class="rdv c-${u.id}"><div class="rdv-l"><span class="badge lg">${esc(u.code)}</span><div><b>${esc(x.label.split(' (')[0])} · ${esc(frDate(d))}</b><small>${esc(P.sub)}</small></div></div><div class="rdv-cd">${n===0?'Jour J':n===1?'Demain':'J−'+n}</div>
      <div class="rdv-acts">${(P.links||[]).map(([href,t],k)=>`<a class="${k===0?'go':''}" href="${esc(href)}">${k===0?ic('play'):''}${esc(t)}</a>`).join('')}${(P.pdf||[]).filter(([id])=>Polys.doc(id)).map(([id,pg,t])=>`<button type="button" data-pdf="${esc(id)}" data-page="${+pg}">${ic('book')}${esc(t)}</button>`).join('')}</div></div></div></section>`}
  const PL=Store.get('pdfLast',{})||{};const r=Object.entries(PL).filter(([id])=>{const d=Polys.doc(id);return d&&d.kind==='pdf'}).sort((a,b)=>(b[1].t||0)-(a[1].t||0))[0];
  if(r){const d=Polys.doc(r[0]);h+=`<section class="band tight"><div class="wrap"><div class="resumebar c-${d.ue}"><span class="pt-ic">${ic('book')}</span><span class="pt-l"><b>Reprendre ta lecture : ${esc(d.short)}</b><small>${esc(d.title)} · page ${r[1].p} sur ${d.n}</small></span><button type="button" class="primary small" data-pdf="${esc(d.id)}" data-page="${r[1].p}">Reprendre p. ${r[1].p}</button><a class="btn small" href="#polys">Tous les polycopiés</a></div></div></section>`}
  return h}

/* ---------- bibliothèque « Polycopiés » ---------- */
function docCardHTML(d){const L=Polys.last(d.id);const zip=d.kind==='zip';const pc=L&&d.n?Math.min(100,Math.round((L.m||L.p)/d.n*100)):0;
  return `<article class="pdoc"><div class="pd-top"><span class="pt-ic">${docIc(d)}</span><div><b>${esc(d.title)}</b><small>${esc(d.sub)}</small></div></div>
   <div class="pd-meta"><span>${zip?'Archive .zip':d.n+' pages'} · ${fmtSize(d.size)}</span>${d.part==='corr'?`<span class="tag-ans">${ic('check')}réponses visibles</span>`:''}${L&&!zip?`<span>lu jusqu’à la p. ${L.m||L.p}</span><span class="meter" aria-hidden="true"><i style="width:${pc}%"></i></span>`:''}</div>
   ${d.note?`<p class="small muted">${esc(d.note)}</p>`:''}
   <div class="row">${zip?`<button type="button" class="primary small" data-dl="${esc(d.id)}">${ic('download')} Télécharger le classeur</button>`:`<button type="button" class="primary small" data-pdf="${esc(d.id)}" data-page="${L?L.p:1}">${ic('book')} ${L?'Reprendre p. '+L.p:'Ouvrir'}</button><button type="button" class="btn small" data-dl="${esc(d.id)}">${ic('download')} Télécharger</button>`}</div>
   ${d.toc&&d.toc.length?`<details class="pd-toc"><summary>Sommaire (${d.toc.length} entrées)</summary><div class="toc-list">${d.toc.map(t=>`<button type="button" data-pdf="${esc(d.id)}" data-page="${t[1]}"><span>${esc(t[0])}</span><span class="pg">p. ${t[1]}</span></button>`).join('')}</div></details>`:''}
  </article>`}
function libUeHTML(u){const o=Polys.ofUe(u.id);const d=DATA[u.id];
  const ex=o.exos.filter(x=>x.part!=='corr'),co=o.exos.filter(x=>x.part==='corr');
  return `<section class="band tight lib-ue c-${u.id}" id="lib-${u.id}"><div class="wrap">
    <div class="lib-uehead"><span class="badge lg">${esc(u.code)}</span><h2>${esc(u.name)}</h2><a class="btn small" href="#${u.id}">Ligne ${esc(u.code)} ${ic('arrow')}</a></div>
    <div class="lib-cols">
     <div class="lib-col"><h3>${ic('book')} Fascicule de cours</h3><div class="lib-list">${o.cours.length?o.cours.map(docCardHTML).join(''):`<div class="lib-empty">Pas de polycopié de cours fourni pour ${esc(u.code)} : tout le cours est dans les stations${d?' '+d.chapters.map(c=>`<a href="#${u.id}-${c.id}-cours">${esc(c.short||c.title)}</a>`).join(' et '):''}.</div>`}</div></div>
     <div class="lib-col"><h3>${ic('edit')} Exercices</h3><div class="lib-list">${ex.map(docCardHTML).join('')||'<div class="lib-empty">Aucun recueil d’exercices.</div>'}</div>${co.length?`<h4>${ic('check')} Corrigés et copies corrigées</h4><div class="lib-list">${co.map(docCardHTML).join('')}</div>`:''}</div>
    </div>${u.id==='pm1b'?aapIndexHTML():''}</div></section>`}
async function viewPolys(v,focus){
  try{await Polys.load()}catch(e){}
  await Promise.all(UES.filter(u=>u.content).map(u=>loadUE(u.id).catch(()=>null)));
  CTX={ue:null,ch:null};
  if(!Polys.data){v.innerHTML=`<section class="band"><div class="wrap"><h1>Tes polycopiés</h1><p class="empty">La bibliothèque n’a pas pu se charger. Vérifie ta connexion puis recharge la page.</p></div></section>`;return}
  const PL=Store.get('pdfLast',{})||{};
  const recent=Object.entries(PL).filter(([id])=>{const d=Polys.doc(id);return d&&d.kind==='pdf'}).sort((a,b)=>(b[1].t||0)-(a[1].t||0)).slice(0,3);
  const ues=UES.filter(u=>{const o=Polys.ofUe(u.id);return o.cours.length||o.exos.length});
  const pdfs=Polys.data.docs.filter(d=>d.kind==='pdf');const nPages=pdfs.reduce((a,d)=>a+(d.n||0),0);
  v.innerHTML=`<section class="band"><div class="wrap">
    <div class="crumb"><a href="#accueil">Plan</a>›<span>Polycopiés</span></div>
    <div class="lib-head"><div><h1>Tes polycopiés</h1><p class="lede" style="max-width:760px">${pdfs.length} PDF et ${nPages} pages, rangés par matière : le cours d’un côté, les exercices de l’autre. Chaque exercice corrigé de l’app renvoie à sa page, et ta page de lecture est gardée.</p></div>
     <div class="row">${ues.map(u=>`<button type="button" class="btn small c-${u.id}" data-jump="lib-${u.id}"><span class="badge">${esc(u.code)}</span></button>`).join('')}</div></div>
    ${recent.length?`<h2 style="margin-top:26px">Reprendre ta lecture</h2><div class="resume">${recent.map(([id,o])=>{const d=Polys.doc(id);const pc=Math.min(100,Math.round((o.m||o.p)/d.n*100));return `<button type="button" class="rs c-${d.ue}" data-pdf="${esc(id)}" data-page="${o.p}"><span class="pt-ic">${docIc(d)}</span><span class="pt-l"><b>${esc(d.short)}</b><small>page ${o.p} sur ${d.n} <span class="meter" aria-hidden="true"><i style="width:${pc}%"></i></span></small></span><span class="pt-go">${ic('arrow')}</span></button>`}).join('')}</div>`:''}
   </div></section>`+ues.map(libUeHTML).join('')+`<footer class="foot"><div class="wrap">Les copies de contrôles sont publiées sans nom ni prénom. Les PDF s’ouvrent dans le lecteur intégré ; « Télécharger » enregistre le fichier d’origine.</div></footer>`;
  v.onclick=e=>{const b=e.target.closest('[data-jump]');if(!b)return;const t=document.getElementById(b.dataset.jump);if(t)t.scrollIntoView({behavior:'smooth',block:'start'})};
  if(focus){const t=document.getElementById('lib-'+focus);if(t)setTimeout(()=>t.scrollIntoView({block:'start'}),30)}
}

/* ---------- téléchargement d’un document ---------- */
async function downloadDoc(d){if(!d)return;toast('Préparation du téléchargement…',2000);
  try{const r=await fetch(d.url);if(!r.ok)throw new Error('http');const blob=await r.blob();const dl=await cap('downloads');
    if(dl&&dl.save){try{await dl.save({filename:d.file,data:blob});toast('« '+d.file+' » proposé au téléchargement',4000)}catch(e){toast('Téléchargement annulé')}return}
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=d.file;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},5000);
    toast('Téléchargement demandé. S’il ne démarre pas, cette fenêtre ne l’autorise pas : lis le PDF dans le lecteur intégré.',5000)}
  catch(e){toast('Téléchargement impossible pour le moment : réessaie plus tard.')}}
async function copyText(t){try{await navigator.clipboard.writeText(t);return true}catch(e){}
  try{const ta=document.createElement('textarea');ta.value=t;ta.setAttribute('readonly','');ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();const ok=document.execCommand('copy');ta.remove();return !!ok}catch(e){return false}}

/* ---------- lecteur PDF (PDF.js chargé à la première ouverture) ---------- */
const PDFJS_BASE='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
let _pdfjsP=null;
function loadScript(src){return new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.async=true;s.onload=()=>res();s.onerror=()=>{s.remove();rej(new Error('script'))};document.head.appendChild(s)})}
/* Le moteur est aussi chargé dans la page : PDF.js s’en sert directement, sans créer de « worker » séparé. */
function pdfjs(){if(!_pdfjsP)_pdfjsP=(async()=>{if(!window.pdfjsLib)await loadScript(PDFJS_BASE+'pdf.min.js');if(!window.pdfjsWorker){try{await loadScript(PDFJS_BASE+'pdf.worker.min.js')}catch(e){}}
    const lib=window.pdfjsLib;if(!lib)throw new Error('pdfjs');lib.GlobalWorkerOptions.workerSrc=PDFJS_BASE+'pdf.worker.min.js';return lib})().catch(e=>{_pdfjsP=null;throw e});
  return _pdfjsP}
const PV={el:null,s:null,cache:null,texts:{},_ret:null,_raf:0,_rz:0,
  async open(id,page){
    try{await Polys.load()}catch(e){}
    const d=Polys.doc(id);if(!d){toast('Document introuvable');return}
    if(d.kind!=='pdf'){downloadDoc(d);return}
    const L=Polys.last(id);page=clamp(Math.round(+page||(L&&L.p)||1),1,d.n||1);
    if(this.el)this.teardown();
    const el=document.createElement('div');el.className='pv c-'+d.ue;el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label',d.title);
    const wide=window.innerWidth>760;const side=wide&&d.toc.length>0&&Store.get('pvSide',true)!==false;
    el.innerHTML=`<div class="pv-bar">
      <button class="icon" type="button" data-pv="close" aria-label="Fermer le lecteur" title="Fermer (Échap)">${ic('x')}</button>
      <div class="pv-ttl"><b>${esc(d.title)}</b><small>${esc(d.short)} · ${d.n} pages${d.part==='corr'?' · réponses visibles':''}</small></div>
      <div class="pv-grp"><button class="icon" type="button" data-pv="prev" aria-label="Page précédente">${ic('left')}</button><label class="pv-pg"><input type="number" inputmode="numeric" min="1" max="${d.n}" value="${page}" aria-label="Aller à la page"><span>/ ${d.n}</span></label><button class="icon" type="button" data-pv="next" aria-label="Page suivante">${ic('right')}</button></div>
      <div class="pv-grp"><button class="icon" type="button" data-pv="zout" aria-label="Dézoomer">${ic('zout')}</button><button class="pv-z" type="button" data-pv="fit" title="Ajuster à la largeur">100 %</button><button class="icon" type="button" data-pv="zin" aria-label="Zoomer">${ic('zin')}</button></div>
      <div class="pv-grp"><button class="icon" type="button" data-pv="side" aria-label="Sommaire et recherche" aria-pressed="${side}">${ic('list')}</button><button class="icon" type="button" data-pv="dl" aria-label="Télécharger le PDF" title="Télécharger">${ic('download')}</button></div>
     </div>
     <div class="pv-body"><aside class="pv-side" aria-label="Sommaire et recherche"${side?'':' hidden'}></aside><div class="pv-main" tabindex="-1"><div class="pv-pages"></div><div class="pv-msg"><div><span class="pv-spin"></span><span>Ouverture du PDF…</span><small></small></div></div></div></div>`;
    cxHost().appendChild(el);document.documentElement.classList.add('pv-open');this.el=el;
    ['top','view','chat'].forEach(i=>{const x=document.getElementById(i);if(x)x.inert=true});
    try{if(!(history.state&&history.state.pv))history.pushState({pv:1},'')}catch(e){}
    const s=this.s={d,id,page,zoom:1,scale:1,pdf:null,boxes:[],wr:[],ratio:[],busy:new Map(),n:d.n,_sv:0};
    this.bind(el);this.paintSide(s);
    const PL={...(Store.get('pdfLast',{})||{})};const first=!PL[id];PL[id]={...(PL[id]||{}),p:page,m:Math.max(page,(PL[id]||{}).m||0),t:Date.now()};Store.s.pdfLast=PL;Store.save(false);
    setTimeout(()=>{try{$('.pv-main',el).focus({preventScroll:true})}catch(e){}},30);
    if(first)setTimeout(()=>Gam.award(5,'Nouveau polycopié ouvert'),400);
    try{
      let pdf;
      if(this.cache&&this.cache.id===id)pdf=this.cache.pdf;
      else{const lib=await pdfjs();if(s!==this.s)return;
        const task=lib.getDocument({url:d.url,isEvalSupported:false});s.task=task;
        task.onProgress=pr=>{if(s!==this.s||!pr.total)return;const m=$('.pv-msg small',el);if(m)m.textContent=Math.min(100,Math.round(pr.loaded/pr.total*100))+' %'};
        pdf=await task.promise;s.task=null;
        if(s!==this.s){try{pdf.destroy()}catch(e){}return}
        if(this.cache){try{this.cache.pdf.destroy()}catch(e){}}
        this.cache={id,pdf}}
      s.pdf=pdf;s.n=pdf.numPages;
      const p1=await pdf.getPage(1);const vp=p1.getViewport({scale:1});s.base={w:vp.width,h:vp.height};
      if(s!==this.s)return;
      const inp=$('.pv-pg input',el);inp.max=s.n;$('.pv-pg span',el).textContent='/ '+s.n;
      this.layout(s);this.go(s,Math.min(page,s.n),true);const msg=$('.pv-msg',el);if(msg)msg.hidden=true;
    }catch(e){if(s!==this.s)return;console.error(e);const msg=$('.pv-msg',el);if(msg){msg.hidden=false;msg.innerHTML=`<div><b>Ce PDF ne s’affiche pas ici pour le moment.</b><span class="small">Vérifie ta connexion puis réessaie, ou télécharge-le pour l’ouvrir avec ton lecteur habituel.</span><div class="row" style="justify-content:center"><button class="primary small" type="button" data-pv="retry">${ic('refresh')} Réessayer</button><button class="btn small" type="button" data-pv="dl">${ic('download')} Télécharger</button></div></div>`}}
  },
  bind(el){
    el.addEventListener('click',e=>{const b=e.target.closest('[data-pv],[data-go]');if(!b)return;const S=this.s;
      if(b.dataset.go){const p=+b.dataset.go;if(S&&S.pdf)this.go(S,p);if(window.innerWidth<=760)this.toggleSide(false);return}
      const a=b.dataset.pv;
      if(a==='close')this.close();
      else if(!S)return;
      else if(a==='prev'&&S.pdf)this.go(S,S.page-1);else if(a==='next'&&S.pdf)this.go(S,S.page+1);
      else if(a==='zin')this.zoom(S,S.zoom*1.2);else if(a==='zout')this.zoom(S,S.zoom/1.2);else if(a==='fit')this.zoom(S,1);
      else if(a==='side')this.toggleSide();else if(a==='dl')downloadDoc(S.d);
      else if(a==='retry'){const id=S.id,p=S.page;this.cache=null;this.teardown();this.open(id,p)}});
    const inp=$('.pv-pg input',el);
    const jump=()=>{const S=this.s;if(S&&S.pdf)this.go(S,+inp.value)};
    inp.addEventListener('change',jump);inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();jump();inp.blur()}});
    const main=$('.pv-main',el);main.addEventListener('scroll',()=>this.onScroll(),{passive:true});
    let wz=0;main.addEventListener('wheel',e=>{const S=this.s;if(!e.ctrlKey||!S||!S.pdf)return;e.preventDefault();wz+=e.deltaY;if(this._wz)return;this._wz=requestAnimationFrame(()=>{this._wz=0;const f=Math.exp(-wz*0.002);wz=0;if(this.s)this.zoom(this.s,this.s.zoom*f)})},{passive:false});
    el.addEventListener('submit',e=>{const f=e.target.closest('[data-pvsearch]');if(!f)return;e.preventDefault();this.search(this.s,$('input',f).value)});
  },
  paintSide(s){const side=$('.pv-side',this.el);if(!side)return;const toc=s.d.toc||[];
    side.innerHTML=`<div><h4>Rechercher dans ce PDF</h4><form class="pv-search" data-pvsearch><input type="search" placeholder="Mot, formule, numéro…" aria-label="Rechercher dans ce PDF"><button class="btn small" type="submit" aria-label="Rechercher">${ic('search')}</button></form><div class="pv-res" aria-live="polite"></div></div>`+
      (toc.length?`<div><h4>Sommaire</h4><div class="toc-list">${toc.map(t=>`<button type="button" data-go="${t[1]}"><span>${esc(t[0])}</span><span class="pg">p. ${t[1]}</span></button>`).join('')}</div></div>`:'')},
  toggleSide(on){const side=$('.pv-side',this.el),b=$('[data-pv="side"]',this.el);if(!side)return;const show=on===undefined?side.hidden:!!on;side.hidden=!show;if(b)b.setAttribute('aria-pressed',String(show));
    if(window.innerWidth>760){Store.s.pvSide=show;Store.save(false)}
    if(show){const f=$('.pv-search input',side);if(f&&on===undefined&&!(this.s&&this.s.d.toc.length))setTimeout(()=>f.focus(),30)}
    if(this.s&&this.s.pdf&&window.innerWidth>760)this.relayout(this.s)},
  main(){return this.el&&$('.pv-main',this.el)},
  fitScale(s){const m=this.main();const cw=Math.max(220,(m?m.clientWidth:800)-28);const land=s.base.w>s.base.h;return Math.min(cw,land?1180:900)/s.base.w},
  layout(s){const box=$('.pv-pages',this.el);s.scale=this.fitScale(s)*s.zoom;
    if(!s.boxes.length){let h='';for(let i=1;i<=s.n;i++)h+=`<div class="pv-page" data-i="${i}"><span class="pv-n">${i}</span></div>`;box.innerHTML=h;s.boxes=$$('.pv-page',box);s.ratio=new Array(s.n).fill(s.base.h/s.base.w);s.wr=new Array(s.n).fill(1)}
    s.boxes.forEach((b,k)=>{const w=s.base.w*s.wr[k]*s.scale;b.style.width=Math.round(w)+'px';b.style.height=Math.round(w*s.ratio[k])+'px';b.dataset.r=''});
    const z=$('.pv-z',this.el);if(z)z.textContent=Math.round(s.zoom*100)+' %'},
  relayout(s){const m=this.main();if(!m)return;const b=s.boxes[s.page-1];const rel=b?(m.scrollTop-b.offsetTop)/Math.max(1,b.offsetHeight):0;this.layout(s);const b2=s.boxes[s.page-1];if(b2)m.scrollTop=b2.offsetTop+rel*b2.offsetHeight;this.paint(s)},
  paint(s){if(!s||!s.pdf||s!==this.s)return;const m=this.main();if(!m)return;const top=m.scrollTop,vh=m.clientHeight||600;
    const lo=top-vh*0.6,hi=top+vh*1.6,f0=top-vh*3,f1=top+vh*4;
    s.boxes.forEach((b,k)=>{const y=b.offsetTop,h=b.offsetHeight;
      if(y+h>=lo&&y<=hi)this.render(s,k+1);
      else if((y+h<f0||y>f1)&&b.dataset.r){const c=b.querySelector('canvas');if(c){c.width=0;c.height=0;c.remove()}b.dataset.r=''}})},
  async render(s,i){const b=s.boxes[i-1];if(!b)return;const key=String(s.scale);if(b.dataset.r===key)return;b.dataset.r=key;
    const prev=s.busy.get(i);if(prev){try{prev.cancel()}catch(e){}s.busy.delete(i)}
    try{const page=await s.pdf.getPage(i);if(s!==this.s||b.dataset.r!==key)return;
      const v1=page.getViewport({scale:1});const wr=v1.width/s.base.w,ratio=v1.height/v1.width;
      if(Math.abs(wr-s.wr[i-1])>0.005||Math.abs(ratio-s.ratio[i-1])>0.005){const m=this.main();const before=b.offsetHeight;s.wr[i-1]=wr;s.ratio[i-1]=ratio;const w=s.base.w*wr*s.scale;b.style.width=Math.round(w)+'px';b.style.height=Math.round(w*ratio)+'px';if(m&&b.offsetTop<m.scrollTop)m.scrollTop+=b.offsetHeight-before}
      const vp=page.getViewport({scale:s.scale});
      let k=Math.min(2,window.devicePixelRatio||1);const MAX=14e6;if(vp.width*vp.height*k*k>MAX)k=Math.sqrt(MAX/(vp.width*vp.height));
      const cv=document.createElement('canvas');cv.width=Math.max(1,Math.floor(vp.width*k));cv.height=Math.max(1,Math.floor(vp.height*k));cv.style.width='100%';cv.style.height='100%';
      const task=page.render({canvasContext:cv.getContext('2d'),viewport:vp,transform:k!==1?[k,0,0,k,0,0]:null});
      s.busy.set(i,task);await task.promise;if(s.busy.get(i)===task)s.busy.delete(i);
      if(s!==this.s||b.dataset.r!==key){cv.width=0;return}
      const old=b.querySelector('canvas');if(old){old.width=0;old.remove()}b.prepend(cv);
    }catch(e){if(e&&e.name==='RenderingCancelledException')return;if(b.dataset.r===key)b.dataset.r=''}},
  onScroll(){const s=this.s;if(!s||!s.pdf||this._raf)return;this._raf=requestAnimationFrame(()=>{this._raf=0;if(s!==this.s)return;this.paint(s);
    const m=this.main();const y=m.scrollTop+m.clientHeight*0.3;let cur=1;for(let k=0;k<s.boxes.length;k++){if(s.boxes[k].offsetTop<=y)cur=k+1;else break}
    if(cur!==s.page){s.page=cur;this.pageUI(s);this.remember(s)}})},
  pageUI(s){const inp=$('.pv-pg input',this.el);if(inp&&document.activeElement!==inp)inp.value=s.page;
    const list=$$('.pv-side .toc-list button',this.el);let on=null;list.forEach(b=>{if(+b.dataset.go<=s.page)on=b});list.forEach(b=>b.classList.toggle('on',b===on))},
  go(s,p,instant){if(!s||!s.boxes.length)return;p=clamp(Math.round(+p)||1,1,s.n);const b=s.boxes[p-1];const m=this.main();if(!b||!m)return;
    m.scrollTo({top:b.offsetTop-10,behavior:instant?'auto':'smooth'});s.page=p;this.pageUI(s);this.remember(s);this.paint(s)},
  zoom(s,z){if(!s||!s.pdf)return;const m=this.main();const z2=clamp(Math.round(z*100)/100,0.5,4);if(z2===s.zoom)return;
    const cx=(m.scrollLeft+m.clientWidth/2)/Math.max(1,m.scrollWidth);s.zoom=z2;this.relayout(s);m.scrollLeft=cx*m.scrollWidth-m.clientWidth/2},
  remember(s){clearTimeout(s._sv);s._sv=setTimeout(()=>{const PL={...(Store.get('pdfLast',{})||{})};const o=PL[s.id]||{};PL[s.id]={p:s.page,m:Math.max(o.m||0,s.page),t:Date.now()};Store.s.pdfLast=PL;Store.save(false)},700)},
  async search(s,q){const res=$('.pv-res',this.el);if(!res||!s)return;q=String(q||'').trim();if(!q){res.innerHTML='';return}
    if(!s.pdf){res.innerHTML='<span class="muted small">Patiente : le PDF se charge…</span>';return}
    const norm=x=>x.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
    let T=this.texts[s.id];
    if(!T){T=[];for(let i=1;i<=s.n;i++){if(s!==this.s)return;try{const pg=await s.pdf.getPage(i);const tc=await pg.getTextContent();T.push(tc.items.map(it=>it.str).join(' ').replace(/\s+/g,' ').normalize('NFC'))}catch(e){T.push('')}if(i%8===0)res.innerHTML='<span class="muted small">Lecture des pages… '+i+' / '+s.n+'</span>'}this.texts[s.id]=T}
    const nq=norm(q);const hits=[];T.forEach((t,k)=>{const nt=norm(t);let at=nt.indexOf(nq),c=0;while(at>=0&&c<4){hits.push({p:k+1,t,at});c++;at=nt.indexOf(nq,at+Math.max(1,nq.length))}});
    const chars=T.reduce((a,t)=>a+t.length,0);
    if(!hits.length){res.innerHTML=`<span class="muted small">${chars<25*s.n?'Ce PDF est une copie scannée : il ne contient pas de texte à rechercher. Sers-toi du sommaire.':'Aucun résultat pour « '+esc(q)+' ».'}</span>`;return}
    res.innerHTML=`<span class="muted small">${hits.length>60?'Plus de 60':hits.length} résultat${hits.length>1?'s':''}</span>`+hits.slice(0,60).map(h=>{const a=Math.max(0,h.at-40),b=Math.min(h.t.length,h.at+nq.length+60);return `<button type="button" data-go="${h.p}"><b>p. ${h.p}</b>${a>0?'…':''}${esc(h.t.slice(a,h.at))}<mark>${esc(h.t.slice(h.at,h.at+nq.length))}</mark>${esc(h.t.slice(h.at+nq.length,b))}${b<h.t.length?'…':''}</button>`}).join('')},
  onKey(e){if(!this.el)return;const s=this.s;const t=e.target;const inField=t&&t.closest&&t.closest('input,textarea,select');
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();const side=$('.pv-side',this.el);if(side&&!side.hidden&&window.innerWidth<=760)this.toggleSide(false);else this.close();return}
    e.stopPropagation();
    if(inField||!s||!s.pdf||e.ctrlKey||e.metaKey||e.altKey)return;const m=this.main();const wideX=m&&m.scrollWidth>m.clientWidth+4;
    if(e.key==='ArrowRight'&&!wideX){e.preventDefault();this.go(s,s.page+1)}
    else if(e.key==='ArrowLeft'&&!wideX){e.preventDefault();this.go(s,s.page-1)}
    else if(e.key==='+'||e.key==='='){e.preventDefault();this.zoom(s,s.zoom*1.2)}
    else if(e.key==='-'){e.preventDefault();this.zoom(s,s.zoom/1.2)}
    else if(e.key==='0'){e.preventDefault();this.zoom(s,1)}
    else if(e.key==='Home'){e.preventDefault();this.go(s,1,true)}else if(e.key==='End'){e.preventDefault();this.go(s,s.n,true)}},
  close(){if(!this.el)return;if(history.state&&history.state.pv){try{history.back();setTimeout(()=>{if(this.el)this.teardown()},450);return}catch(e){}}this.teardown()},
  teardown(){const s=this.s;
    if(s){clearTimeout(s._sv);if(s.pdf&&s.page){const PL={...(Store.get('pdfLast',{})||{})};const o=PL[s.id]||{};PL[s.id]={p:s.page,m:Math.max(o.m||0,s.page),t:Date.now()};Store.s.pdfLast=PL;Store.save()}
      if(s.task){try{s.task.destroy()}catch(e){}}s.busy.forEach(t=>{try{t.cancel()}catch(e){}})}
    this.s=null;if(this.el){$$('canvas',this.el).forEach(c=>{c.width=0;c.height=0});this.el.remove()}this.el=null;
    document.documentElement.classList.remove('pv-open');['top','view','chat'].forEach(i=>{const x=document.getElementById(i);if(x)x.inert=false});
    const back=this._ret;this._ret=null;if(back&&document.body.contains(back)){try{back.focus({preventScroll:true})}catch(e){}}
    try{Gam.check()}catch(e){}}
};
function initPolyUI(){
  document.addEventListener('click',e=>{const t=e.target;if(!t||!t.closest)return;
    const p=t.closest('[data-pdf]');if(p){e.preventDefault();PV._ret=p;PV.open(p.dataset.pdf,+p.dataset.page||0);return}
    const dl=t.closest('[data-dl]');if(dl){e.preventDefault();Polys.load().then(()=>downloadDoc(Polys.doc(dl.dataset.dl))).catch(()=>toast('Téléchargement indisponible pour le moment'));return}
    const z=t.closest('[data-zoom]');if(z){const img=z.querySelector('img');const fc=z.parentElement&&z.parentElement.querySelector('figcaption');const alt=img?img.alt:'';modal(`<div class="zoomwrap"><img src="${esc(z.dataset.zoom)}" alt="${esc(alt)}"><div class="row" style="width:100%"><span class="small muted">${fc?fc.innerHTML:esc(alt)}</span><span class="spacer"></span><button class="btn small" type="button" data-close>Fermer</button></div></div>`,true);return}
    const c=t.closest('.cpy');if(c){const code=c.parentElement&&c.parentElement.querySelector('code');copyText(code?code.textContent:'').then(ok=>{c.classList.toggle('ok',ok);c.innerHTML=ic(ok?'check':'copy');toast(ok?'Code copié : colle-le dans l’éditeur VBA ou dans ta cellule':'Copie impossible ici : sélectionne le texte à la main');setTimeout(()=>{c.classList.remove('ok');c.innerHTML=ic('copy')},1800)})}
  });
  window.addEventListener('keydown',e=>PV.onKey(e),true);
  window.addEventListener('popstate',()=>{if(PV.el)PV.teardown()});
  window.addEventListener('resize',()=>{if(PV.el&&PV.s&&PV.s.pdf){clearTimeout(PV._rz);PV._rz=setTimeout(()=>{if(PV.s&&PV.s.pdf)PV.relayout(PV.s)},160)}});
}

// ---- app6-ateliers.js
/* ===== Mini-tableur (formules Excel en français) pour l’atelier IF1B ===== */
const XL={
  wb:null,user:{},trace:[],
  colN(s){let n=0;for(const ch of s)n=n*26+(ch.charCodeAt(0)-64);return n},
  colL(n){let s='';while(n>0){const m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=Math.floor((n-1)/26)}return s},
  sheet(name){if(!this.wb)return null;const k=Object.keys(this.wb.sheets).find(x=>x.toLowerCase()===String(name).toLowerCase());return k?{k,s:this.wb.sheets[k]}:null},
  raw(sh,r,c){const S=this.sheet(sh);if(!S)return {err:'#REF!'};const a=this.colL(c)+r;
    if(S.k==='travailXL'&&this.user[a]!=null&&this.user[a]!=='')return this.calcCell(a);
    const v=S.s.cells[a];return v===undefined?null:v},
  calcCell(a){this._d=(this._d||0)+1;if(this._d>40){this._d--;return {err:'#REF!'}}
    let v;try{v=this.evalStr(this.user[a],'travailXL')}catch(e){v={err:e.xl||'#VALEUR!'}}this._d--;
    if(v&&v.t==='rng')v=this.scal(v);if(Array.isArray(v))v=v.length?v[0]:null;return v},
  /* ---------- analyse lexicale ---------- */
  lex(src){const s=String(src||'').trim().replace(/^=/,'');const out=[];let i=0;
    const s0=s.replace(/"[^"]*"/g,'');const eng=!/;/.test(s0)&&/,/.test(s0)&&s0.replace(/(^|[^A-Za-z0-9$_.])\d+,\d+/g,'$1').includes(',');
    const isD=c=>c>='0'&&c<='9';
    while(i<s.length){const c=s[i];
      if(c===' '){i++;continue}
      if(c==='"'){let j=i+1,str='';while(j<s.length){if(s[j]==='"'){if(s[j+1]==='"'){str+='"';j+=2;continue}break}str+=s[j++]}if(j>=s.length)throw {xl:'#VALEUR!',msg:'guillemet non fermé'};out.push({t:'str',v:str});i=j+1;continue}
      let m=s.slice(i).match(/^(?:'([^']+)'|([A-Za-zÀ-ÿ_][\wÀ-ÿ.]*))!(\$?[A-Za-z]{1,3}\$?\d+(?::\$?[A-Za-z]{1,3}\$?\d+)?|\$?[A-Za-z]{1,3}:\$?[A-Za-z]{1,3})/);
      if(m){out.push({t:'ref',sh:m[1]||m[2],a:m[3].replace(/\$/g,'').toUpperCase()});i+=m[0].length;continue}
      m=s.slice(i).match(/^\$?[A-Za-z]{1,3}\$?\d+(?::\$?[A-Za-z]{1,3}\$?\d+)?(?![\w(.])/);
      if(m){out.push({t:'ref',sh:null,a:m[0].replace(/\$/g,'').toUpperCase()});i+=m[0].length;continue}
      m=s.slice(i).match(/^\$?[A-Za-z]{1,3}:\$?[A-Za-z]{1,3}(?![\w(])/);
      if(m){out.push({t:'ref',sh:null,a:m[0].replace(/\$/g,'').toUpperCase()});i+=m[0].length;continue}
      if(isD(c)||(c==='.'&&isD(s[i+1]||''))||(c===','&&!eng&&isD(s[i+1]||'')&&out.length&&out[out.length-1].t==='num'&&false)){
        m=eng?s.slice(i).match(/^\d*\.?\d+(?:[eE][+-]?\d+)?/):s.slice(i).match(/^\d+(?:,\d+)?(?:[eE][+-]?\d+)?|^\.\d+/);
        out.push({t:'num',v:parseFloat(m[0].replace(',','.'))});i+=m[0].length;continue}
      m=s.slice(i).match(/^[A-Za-zÀ-ÿ_][\wÀ-ÿ.]*/);
      if(m){const w=m[0];i+=w.length;if(s[i]==='('){out.push({t:'fn',v:w.toUpperCase()});continue}out.push({t:'name',v:w});continue}
      const two=s.slice(i,i+2);if(['<>','<=','>='].includes(two)){out.push({t:'op',v:two});i+=2;continue}
      if('+-*/^&=<>%'.includes(c)){out.push({t:'op',v:c});i++;continue}
      if(c==='('||c===')'){out.push({t:c});i++;continue}
      if(c===';'||(c===','&&eng)){out.push({t:'sep'});i++;continue}
      if(c===','){throw {xl:'#VALEUR!',msg:'virgule mal placée : en français, sépare les arguments par « ; »'}}
      throw {xl:'#NOM?',msg:'caractère inattendu « '+c+' »'}}
    return out},
  /* ---------- analyse syntaxique ---------- */
  parse(src){const T=this.lex(src);let p=0;const peek=()=>T[p],eat=t=>{const x=T[p];if(!x||(t&&x.t!==t))throw {xl:'#VALEUR!',msg:'formule incomplète'};p++;return x};
    const cmp=()=>{let a=cat();while(peek()&&peek().t==='op'&&['=','<>','<','>','<=','>='].includes(peek().v)){const o=eat().v;a={k:'bin',o,a,b:cat()}}return a};
    const cat=()=>{let a=add();while(peek()&&peek().t==='op'&&peek().v==='&'){eat();a={k:'bin',o:'&',a,b:add()}}return a};
    const add=()=>{let a=mul();while(peek()&&peek().t==='op'&&(peek().v==='+'||peek().v==='-')){const o=eat().v;a={k:'bin',o,a,b:mul()}}return a};
    const mul=()=>{let a=pow();while(peek()&&peek().t==='op'&&(peek().v==='*'||peek().v==='/')){const o=eat().v;a={k:'bin',o,a,b:pow()}}return a};
    const pow=()=>{let a=una();while(peek()&&peek().t==='op'&&peek().v==='^'){eat();a={k:'bin',o:'^',a,b:una()}}return a};
    const una=()=>{if(peek()&&peek().t==='op'&&(peek().v==='-'||peek().v==='+')){const o=eat().v;const x=una();return o==='-'?{k:'neg',x}:x}let x=prim();while(peek()&&peek().t==='op'&&peek().v==='%'){eat();x={k:'bin',o:'/',a:x,b:{k:'num',v:100}}}return x};
    const prim=()=>{const x=peek();if(!x)throw {xl:'#VALEUR!',msg:'formule incomplète'};
      if(x.t==='num'){p++;return {k:'num',v:x.v}}if(x.t==='str'){p++;return {k:'str',v:x.v}}
      if(x.t==='ref'){p++;return {k:'ref',sh:x.sh,a:x.a}}
      if(x.t==='name'){p++;const u=x.v.toUpperCase();if(u==='VRAI'||u==='TRUE')return {k:'bool',v:true};if(u==='FAUX'||u==='FALSE')return {k:'bool',v:false};return {k:'name',v:x.v}}
      if(x.t==='('){p++;const e=cmp();eat(')');return e}
      if(x.t==='fn'){p++;eat('(');const args=[];if(peek()&&peek().t===')'){p++;return {k:'fn',f:x.v,args}}
        for(;;){if(peek()&&(peek().t==='sep'||peek().t===')'))args.push({k:'miss'});else args.push(cmp());const y=eat();if(y.t===')')break;if(y.t!=='sep')throw {xl:'#VALEUR!',msg:'argument mal séparé'}}
        return {k:'fn',f:x.v,args}}
      throw {xl:'#VALEUR!',msg:'élément inattendu'}};
    const e=cmp();if(p<T.length)throw {xl:'#VALEUR!',msg:'fin de formule inattendue'};return e},
  /* ---------- plages ---------- */
  rng(sh,a,dflt){const S=this.sheet(sh||dflt);if(!S)throw {xl:'#REF!',msg:'feuille « '+(sh||dflt)+' » introuvable'};const parts=a.split(':');
    const cell=x=>{const m=x.match(/^([A-Z]+)(\d+)?$/);return {c:this.colN(m[1]),r:m[2]?+m[2]:null}};
    const A=cell(parts[0]),B=cell(parts[1]||parts[0]);const r1=A.r||1,r2=B.r||S.s.rows;
    const R={t:'rng',sh:S.k,r1:Math.min(r1,r2),r2:Math.max(r1,r2),c1:Math.min(A.c,B.c),c2:Math.max(A.c,B.c)};this.trace.push(R);return R},
  vals(R){const out=[];const r2=Math.min(R.r2,Math.max(R.r1,this.sheet(R.sh).s.rows));for(let r=R.r1;r<=r2;r++)for(let c=R.c1;c<=R.c2;c++)out.push(this.raw(R.sh,r,c));return out},
  vec(R){/* même longueur pour des plages de même forme */const r2=Math.min(R.r2,Math.max(R.r1,this.sheet(R.sh).s.rows,60));const o=[];for(let r=R.r1;r<=r2;r++)for(let c=R.c1;c<=R.c2;c++)o.push(this.raw(R.sh,r,c));return o},
  scal(v){if(v&&v.t==='rng'){if(v.r1===v.r2&&v.c1===v.c2)return this.raw(v.sh,v.r1,v.c1);return this.vec(v)}return v},
  num(v){if(v&&v.err)throw {xl:v.err};if(v===null||v===undefined||v==='')return 0;if(typeof v==='boolean')return v?1:0;if(typeof v==='number')return v;const n=parseFloat(String(v).replace(',','.'));if(isNaN(n))throw {xl:'#VALEUR!',msg:'« '+v+' » n’est pas un nombre'};return n},
  eq(a,b){if(a===null||a===undefined)a='';if(b===null||b===undefined)b='';if(typeof a==='string'&&typeof b==='string')return a.toLowerCase()===b.toLowerCase();if(typeof a==='number'&&typeof b==='number')return Math.abs(a-b)<1e-12;if(a===''&&b===0)return false;return a===b},
  cmpv(o,a,b){if(o==='=')return this.eq(a,b);if(o==='<>')return !this.eq(a,b);
    const an=typeof a==='number'||a===null,bn=typeof b==='number'||b===null;let x=a===null?0:a,y=b===null?0:b;
    if(!(an&&bn)){if(typeof x==='number'&&typeof y==='string')return o.includes('>');if(typeof x==='string'&&typeof y==='number')return o.includes('<');x=String(x).toLowerCase();y=String(y).toLowerCase()}
    return o==='<'?x<y:o==='>'?x>y:o==='<='?x<=y:x>=y},
  /* critère de NB.SI, SOMME.SI… */
  crit(c){if(c&&c.err)throw {xl:c.err};if(typeof c==='number'||typeof c==='boolean')return v=>this.eq(v,c);
    const s=String(c??'');const m=s.match(/^(<>|<=|>=|=|<|>)?(.*)$/);const o=m[1]||'=';const rest=m[2];const n=parseFloat(rest.replace(',','.'));
    if(rest!==''&&!isNaN(n)&&/^\s*[-+]?\d*[.,]?\d+(e[-+]?\d+)?\s*$/i.test(rest))return v=>typeof v==='number'&&this.cmpv(o,v,n);
    if(o==='='||o==='<>'){const re=new RegExp('^'+rest.replace(/[.+^${}()|[\]\\]/g,'\\$&').replace(/\*/g,'.*').replace(/\?/g,'.')+'$','i');const f=v=>rest===''?(v===null||v===''):re.test(String(v??''));return o==='='?f:v=>!f(v)}
    return v=>typeof v==='string'&&this.cmpv(o,v.toLowerCase(),rest.toLowerCase())},
  /* ---------- évaluation ---------- */
  ev(n,dflt){
    switch(n.k){
      case 'num':return n.v;case 'str':return n.v;case 'bool':return n.v;case 'miss':return null;
      case 'ref':return this.rng(n.sh,n.a,dflt);
      case 'name':{const t=this.wb.names[n.v]||this.wb.names[Object.keys(this.wb.names).find(k=>k.toLowerCase()===n.v.toLowerCase())];if(!t)throw {xl:'#NOM?',msg:'nom « '+n.v+' » inconnu'};const [sh,a]=t.split('!');return this.rng(sh,a.replace(/\$/g,''),dflt)}
      case 'neg':return this.map1(this.scal(this.ev(n.x,dflt)),x=>-this.num(x));
      case 'bin':{const a=this.scal(this.ev(n.a,dflt)),b=this.scal(this.ev(n.b,dflt));
        const f=(x,y)=>{if(x&&x.err)return x;if(y&&y.err)return y;const o=n.o;
          if(o==='&')return String(x??'')+String(y??'');
          if(['=','<>','<','>','<=','>='].includes(o))return this.cmpv(o,x,y);
          const X=this.num(x),Y=this.num(y);if(o==='+')return X+Y;if(o==='-')return X-Y;if(o==='*')return X*Y;if(o==='^')return Math.pow(X,Y);if(Y===0)return {err:'#DIV/0!'};return X/Y};
        if(Array.isArray(a)||Array.isArray(b)){const A=Array.isArray(a)?a:null,B=Array.isArray(b)?b:null;const L=Math.max(A?A.length:1,B?B.length:1);if(A&&B&&A.length!==B.length)return {err:'#VALEUR!'};const o=[];for(let i=0;i<L;i++)o.push(f(A?A[i]:a,B?B[i]:b));return o}
        return f(a,b)}
      case 'fn':return this.fn(n.f,n.args,dflt)}
    throw {xl:'#VALEUR!'}},
  map1(v,f){return Array.isArray(v)?v.map(f):f(v)},
  flat(v){if(v&&v.t==='rng')return this.vals(v);if(Array.isArray(v))return v;return [v]},
  nums(args,dflt,strict){const o=[];args.forEach(a=>{const v=this.ev(a,dflt);const isR=v&&v.t==='rng';this.flat(v).forEach(x=>{if(x&&x.err)throw {xl:x.err};if(typeof x==='number')o.push(x);else if(!isR&&!Array.isArray(v)&&x!==null&&x!=='')o.push(this.num(x));else if(typeof x==='boolean'&&!isR)o.push(x?1:0)})});return o},
  ALIAS:{SUM:'SOMME',AVERAGE:'MOYENNE',COUNT:'NB',COUNTA:'NBVAL',COUNTIF:'NB.SI',COUNTIFS:'NB.SI.ENS',SUMIF:'SOMME.SI',SUMIFS:'SOMME.SI.ENS',MAXIFS:'MAX.SI.ENS',MINIFS:'MIN.SI.ENS',AVERAGEIF:'MOYENNE.SI',SUMPRODUCT:'SOMMEPROD',MATCH:'EQUIV',VLOOKUP:'RECHERCHEV',XLOOKUP:'RECHERCHEX',ROW:'LIGNE',COLUMN:'COLONNE',IF:'SI',AND:'ET',OR:'OU',NOT:'NON',ROUND:'ARRONDI',INT:'ENT',ISBLANK:'ESTVIDE',IFERROR:'SIERREUR',LARGE:'GRANDE.VALEUR',SMALL:'PETITE.VALEUR',CONCATENATE:'CONCATENER','CONCATENER':'CONCATENER'},
  fn(F,args,dflt){F=this.ALIAS[F]||F;const E=a=>this.ev(a,dflt),S=a=>this.scal(this.ev(a,dflt));const need=n=>{if(args.length<n)throw {xl:'#VALEUR!',msg:F+' attend au moins '+n+' argument'+(n>1?'s':'')}};
    const pairs=(start)=>{const o=[];for(let i=start;i+1<args.length;i+=2){const R=E(args[i]);if(!R||R.t!=='rng')throw {xl:'#VALEUR!',msg:F+' : la plage de critères doit être une plage de cellules'};o.push([this.vec(R),this.crit(S(args[i+1]))])}return o};
    const okAt=(P,k)=>P.every(([vals,f])=>f(vals[k]));
    switch(F){
      case 'SOMME':return this.nums(args,dflt).reduce((a,b)=>a+b,0);
      case 'MOYENNE':{const v=this.nums(args,dflt);if(!v.length)return {err:'#DIV/0!'};return v.reduce((a,b)=>a+b,0)/v.length}
      case 'MAX':{const v=this.nums(args,dflt);return v.length?Math.max(...v):0}
      case 'MIN':{const v=this.nums(args,dflt);return v.length?Math.min(...v):0}
      case 'NB':{let n=0;args.forEach(a=>this.flat(E(a)).forEach(x=>{if(typeof x==='number')n++}));return n}
      case 'NBVAL':{let n=0;args.forEach(a=>this.flat(E(a)).forEach(x=>{if(x!==null&&x!=='')n++}));return n}
      case 'NB.SI':{need(2);const R=E(args[0]);const f=this.crit(S(args[1]));return this.flat(R).filter(x=>f(x)).length}
      case 'NB.SI.ENS':{need(2);const P=pairs(0);const L=P[0][0].length;let n=0;for(let k=0;k<L;k++)if(okAt(P,k))n++;return n}
      case 'SOMME.SI':{need(2);const R=E(args[0]);const f=this.crit(S(args[1]));const vals=this.vec(R);const sv=args[2]?this.vec(E(args[2])):vals;let s=0;vals.forEach((x,k)=>{if(f(x)&&typeof sv[k]==='number')s+=sv[k]});return s}
      case 'MOYENNE.SI':{need(2);const R=E(args[0]);const f=this.crit(S(args[1]));const vals=this.vec(R);const sv=args[2]?this.vec(E(args[2])):vals;const o=[];vals.forEach((x,k)=>{if(f(x)&&typeof sv[k]==='number')o.push(sv[k])});return o.length?o.reduce((a,b)=>a+b,0)/o.length:{err:'#DIV/0!'}}
      case 'SOMME.SI.ENS':case 'MAX.SI.ENS':case 'MIN.SI.ENS':{need(3);const tgt=this.vec(E(args[0]));const P=pairs(1);const o=[];tgt.forEach((x,k)=>{if(okAt(P,k)&&typeof x==='number')o.push(x)});
        if(F==='SOMME.SI.ENS')return o.reduce((a,b)=>a+b,0);if(!o.length)return 0;return F==='MAX.SI.ENS'?Math.max(...o):Math.min(...o)}
      case 'SOMMEPROD':{need(1);const arrs=args.map(a=>{const v=S(a);return Array.isArray(v)?v:[v]});const L=arrs[0].length;if(arrs.some(a=>a.length!==L))return {err:'#VALEUR!'};let s=0;for(let k=0;k<L;k++){let p=1;for(const a of arrs){const x=a[k];if(x&&x.err)return x;p*=typeof x==='number'?x:typeof x==='boolean'?(x?1:0):0}s+=p}return s}
      case 'LIGNE':{if(!args.length||args[0].k==='miss')return null;const R=E(args[0]);if(!R||R.t!=='rng')return {err:'#VALEUR!'};if(R.r1===R.r2)return R.r1;const r2=Math.min(R.r2,Math.max(R.r1,this.sheet(R.sh).s.rows,60));const o=[];for(let r=R.r1;r<=r2;r++)o.push(r);return o}
      case 'COLONNE':{const R=E(args[0]);if(!R||R.t!=='rng')return {err:'#VALEUR!'};return R.c1}
      case 'INDEX':{need(2);const R=E(args[0]);let i=Math.trunc(this.num(S(args[1])));let j=args[2]&&args[2].k!=='miss'?Math.trunc(this.num(S(args[2]))):0;
        if(Array.isArray(R)){if(i<1||i>R.length)return {err:'#REF!'};return R[i-1]}
        if(!R||R.t!=='rng')return {err:'#VALEUR!'};const h=R.r2-R.r1+1,w=R.c2-R.c1+1;if(w===1&&!j){j=1}else if(h===1&&!j){j=i;i=1}if(!j)j=1;
        if(i<1||i>h||j<1||j>w)return {err:'#REF!'};return this.raw(R.sh,R.r1+i-1,R.c1+j-1)}
      case 'EQUIV':{need(2);const v=S(args[0]);const R=E(args[1]);const t=args[2]&&args[2].k!=='miss'?this.num(S(args[2])):1;const vals=Array.isArray(R)?R:this.vec(R);
        if(t===0){const f=typeof v==='string'?this.crit(v):x=>this.eq(x,v);for(let k=0;k<vals.length;k++)if(f(vals[k]))return k+1;return {err:'#N/A'}}
        let best=-1;for(let k=0;k<vals.length;k++){const x=vals[k];if(typeof x!==typeof v)continue;if(t>0?x<=v:x>=v)best=k}return best<0?{err:'#N/A'}:best+1}
      case 'RECHERCHEV':{need(3);const v=S(args[0]);const R=E(args[1]);const col=Math.trunc(this.num(S(args[2])));const approx=args[3]&&args[3].k!=='miss'?!!this.num(S(args[3])):true;
        if(!R||R.t!=='rng')return {err:'#VALEUR!'};if(col<1||col>R.c2-R.c1+1)return {err:'#REF!'};const r2=Math.min(R.r2,this.sheet(R.sh).s.rows);let hit=-1;
        for(let r=R.r1;r<=r2;r++){const x=this.raw(R.sh,r,R.c1);if(!approx){if(this.eq(x,v)){hit=r;break}}else if(typeof x===typeof v&&x<=v)hit=r}
        return hit<0?{err:'#N/A'}:this.raw(R.sh,hit,R.c1+col-1)}
      case 'RECHERCHEX':{need(3);const v=S(args[0]);const A=this.vec(E(args[1])),B=this.vec(E(args[2]));const k=A.findIndex(x=>this.eq(x,v));if(k<0)return args[3]&&args[3].k!=='miss'?S(args[3]):{err:'#N/A'};return B[k]}
      case 'SI':{need(2);const c=S(args[0]);const test=x=>x&&x.err?x:!!this.num(x);if(Array.isArray(c))return c.map(x=>{const t=test(x);if(t&&t.err)return t;return t?this.scal(E(args[1])):(args[2]?this.scal(E(args[2])):false)});const t=test(c);if(t&&t.err)return t;return t?S(args[1]):(args[2]&&args[2].k!=='miss'?S(args[2]):false)}
      case 'ET':return args.every(a=>this.flat(S(a)).every(x=>!!this.num(x)));
      case 'OU':return args.some(a=>this.flat(S(a)).some(x=>!!this.num(x)));
      case 'NON':return !this.num(S(args[0]));
      case 'ABS':return this.map1(S(args[0]),x=>Math.abs(this.num(x)));
      case 'ARRONDI':{const d=args[1]?this.num(S(args[1])):0;return this.map1(S(args[0]),x=>{const p=Math.pow(10,d);return Math.round(this.num(x)*p+Math.sign(this.num(x))*1e-9)/p})}
      case 'ENT':return this.map1(S(args[0]),x=>Math.floor(this.num(x)));
      case 'ESTVIDE':{const v=S(args[0]);return v===null||v===''}
      case 'SIERREUR':{let v;try{v=S(args[0])}catch(e){v={err:e.xl||'#VALEUR!'}}return v&&v.err?S(args[1]):v}
      case 'GRANDE.VALEUR':case 'PETITE.VALEUR':{const v=this.nums([args[0]],dflt).sort((a,b)=>F==='GRANDE.VALEUR'?b-a:a-b);const k=Math.trunc(this.num(S(args[1])));return k>=1&&k<=v.length?v[k-1]:{err:'#NOMBRE!'}}
      case 'CONCATENER':return args.map(a=>String(S(a)??'')).join('');
    }
    throw {xl:'#NOM?',msg:'fonction « '+F+' » inconnue ou non prise en charge ici'}},
  evalStr(src,dflt){const t=this.parse(src);return this.ev(t,dflt||'travailXL')},
  /* point d’entrée : {v, err, msg, refs} */
  run(src,dflt){this.trace=[];this._d=0;try{let v=this.evalStr(src,dflt);if(v&&v.t==='rng')v=this.scal(v);let arr=null;if(Array.isArray(v)){arr=v.length;v=v[0]}return {v:v&&v.err?null:v,err:v&&v.err?v.err:null,arr,refs:this.trace.slice()}}
    catch(e){return {v:null,err:e.xl||'#VALEUR!',msg:e.msg||'',refs:this.trace.slice()}}},
  fmt(v){if(v===null||v===undefined)return '';if(typeof v==='boolean')return v?'VRAI':'FAUX';if(typeof v==='number'){const r=Math.round(v*1e9)/1e9;return String(r).replace('.',',')}return String(v)}
};

async function xlLoad(){if(XL.wb)return XL.wb;const r=await fetch('data/if1b_classeur.json');if(!r.ok)throw new Error('classeur');XL.wb=await r.json();
  const V=Store.get('vbaCells',null);if(V){XL.wb.sheets.travailVBA.cells.A13=V.rang;XL.wb.sheets.travailVBA.cells.B13=V.jour}return XL.wb}
const XQ=[
 {id:'q11',cell:'F12',lab:'Question 1 · vitesse maximale (nœuds)',exp:22.7,hint:'Une fonction statistique sur toute la colonne G (vitesse) de la feuille « base ».',sol:'=MAX(base!G:G)'},
 {id:'q12',cell:'H12',lab:'Question 1 (suite) · jour où cette vitesse a été relevée',exp:4,hint:'INDEX dans la colonne A (jour), à la position que renvoie EQUIV(F12 ; colonne G ; 0).',sol:'=INDEX(base!A:A;EQUIV(F12;base!G:G;0))'},
 {id:'q2',cell:'F14',lab:'Question 2 · vitesse maximale du bateau de référence 6254',exp:16.6,hint:'MAX.SI.ENS(plage des vitesses ; plage des références ; 6254).',sol:'=MAX.SI.ENS(base!G:G;base!C:C;6254)'},
 {id:'q3',cell:'F16',lab:'Question 3 · ligne dans « base » du bateau 6254 le jour 3',exp:16,hint:'SOMMEPROD((jour=3)*(référence=6254)*LIGNE(plage)) : une seule ligne vérifie les deux conditions, son numéro reste.',sol:'=SOMMEPROD((base!A5:A1000=3)*(base!C5:C1000=6254)*LIGNE(base!A5:A1000))'},
 {id:'q4',cell:'F18',lab:'Question 4 · nombre de vitesses relevées supérieures à 17 nœuds',exp:6,hint:'NB.SI avec un critère écrit entre guillemets : ">17".',sol:'=NB.SI(base!G:G;">17")'},
 {id:'q5a',cell:'H20',lab:'Question 5, étape 1 (H20) · numéro de ligne du rang 1 le jour 2',exp:10,hint:'Même méthode qu’à la question 3, avec les colonnes A (jour) et B (rang).',sol:'=SOMMEPROD((base!A5:A1000=2)*(base!B5:B1000=1)*LIGNE(base!A5:A1000))'},
 {id:'q5b',cell:'H21',lab:'Question 5, étape 2 (H21) · référence du bateau',exp:6254,hint:'INDEX de la colonne C de « base » à la ligne trouvée en H20.',sol:'=INDEX(base!C:C;H20)'},
 {id:'q5c',cell:'F20',lab:'Question 5 · nom du skipper en tête le jour 2',exp:'Charlie Dalin',hint:'Dans « bateaux », le nom (colonne B) est à gauche de la référence (colonne D) : RECHERCHEV ne marche pas, prends INDEX et EQUIV.',sol:'=INDEX(bateaux!B:B;EQUIV(H21;bateaux!D:D;0))'},
 {id:'q6',cell:'F22',lab:'Question 6 · skipper au rang « rang » le jour « jour »',exp:'Charlie Dalin',names:true,hint:'Une seule formule qui reprend la question 5, où 2 et 1 sont remplacés par les noms jour et rang (cellules B13 et A13 de « travailVBA »).',sol:'=INDEX(bateaux!B:B;EQUIV(INDEX(base!C:C;SOMMEPROD((base!A5:A1000=jour)*(base!B5:B1000=rang)*LIGNE(base!A5:A1000)));bateaux!D:D;0))'}];
function xlSame(v,exp){if(typeof exp==='number')return typeof v==='number'&&Math.abs(v-exp)<1e-9;return String(v??'').trim().toLowerCase()===String(exp).toLowerCase()}
async function renderXlAtelier(p,u,ch){
  p.innerHTML=`<div class="row" style="margin-bottom:12px"><div><h2 style="margin:0">Atelier : le classeur dans ton navigateur</h2><p class="muted" style="margin:4px 0 0">Les vraies données du sujet « Vendée Globe 2024 ». Tape tes formules comme dans Excel (en français, arguments séparés par « ; »), l’atelier les calcule et vérifie ta réponse.</p></div><a class="btn small lb-go" href="#if1b-lab" style="margin-left:auto">${ic('code')} Plus d’exercices : entraînement Excel + VBA</a></div><div id="xla" class="xla"><p class="muted">Chargement du classeur…</p></div>`;
  try{await xlLoad()}catch(e){$('#xla',p).innerHTML='<p class="empty">Le classeur n’a pas pu se charger. Vérifie ta connexion puis recharge la page.</p>';return}
  XL.user={...(Store.get('xlUser',{})||{})};
  const box=$('#xla',p);let cur=XQ.find(q=>!(Store.get('xlOk',{})||{})[q.id])||XQ[0];let sheet='base';let last=null;
  const okMap=()=>Store.get('xlOk',{})||{};
  const qList=()=>XQ.map(q=>`<button type="button" class="xq${q===cur?' on':''}${okMap()[q.id]?' ok':''}" data-q="${q.id}"><span class="dot">${okMap()[q.id]?ic('check'):''}</span><span><b>${esc(q.cell)}</b> ${esc(q.lab)}</span></button>`).join('');
  box.innerHTML=`<div class="xla-side"><div class="xla-prog"></div><div class="xq-list">${qList()}</div><button type="button" class="ghost small" data-xfree>${ic('edit')} Formule libre (bac à sable)</button></div>
   <div class="xla-main"><div class="xla-qlab"></div>
    <div class="xla-bar"><span class="xla-name"></span><span class="xla-fx">fx</span><input id="xlf" type="text" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Formule"><button type="button" class="primary small" data-xgo>Valider</button></div>
    <div class="xla-res" aria-live="polite"></div>
    <div class="row xla-act"><button type="button" class="btn small" data-xhint>${ic('spark')} Indice</button><button type="button" class="ghost small" data-xsol>Voir la formule corrigée</button><button type="button" class="ghost small" data-xclr>Effacer</button></div>
    <div class="xla-tabs" role="tablist">${['base','bateaux','travailXL','travailVBA'].map(s=>`<button type="button" role="tab" data-xs="${s}">${s}</button>`).join('')}</div>
    <div class="xla-wrap"><table class="xla-grid"></table></div>
    <p class="small muted" style="margin-top:8px">Astuce : clique dans la barre de formule puis sur une cellule (ou sur la lettre d’une colonne pour la colonne entière) : sa référence s’insère, comme dans Excel. Les cellules utilisées par ta dernière formule sont surlignées.</p></div>`;
  const inp=$('#xlf',box);
  const prog=()=>{const n=XQ.filter(q=>okMap()[q.id]).length;$('.xla-prog',box).innerHTML=`<b>${n} / ${XQ.length}</b> questions réussies<span class="meter"><i style="width:${Math.round(n/XQ.length*100)}%"></i></span>`};
  const paintQ=()=>{$('.xq-list',box).innerHTML=qList();prog();
    $('.xla-qlab',box).innerHTML=cur?`<b>${esc(cur.lab)}</b><span class="muted small"> · cellule ${esc(cur.cell)} de la feuille « travailXL »</span>`:'<b>Formule libre</b><span class="muted small"> · rien n’est noté : essaie ce que tu veux</span>';
    $('.xla-name',box).textContent=cur?'travailXL!'+cur.cell:'libre';inp.value=cur?(XL.user[cur.cell]||''):'';inp.placeholder=cur?'=…':'=MOYENNE(base!G5:G39)';$('.xla-res',box).innerHTML='';
    $('[data-xhint]',box).hidden=!cur;$('[data-xsol]',box).hidden=!cur;last=null;grid()};
  const grid=()=>{const S=XL.wb.sheets[sheet];const t=$('.xla-grid',box);const refs=(last&&last.refs||[]).filter(R=>R.sh===sheet);
    const inR=(r,c)=>refs.some(R=>r>=R.r1&&r<=R.r2&&c>=R.c1&&c<=R.c2);
    let h='<thead><tr><th class="corner"></th>';for(let c=1;c<=S.cols;c++)h+=`<th data-col="${c}" title="Insérer la colonne ${XL.colL(c)}">${XL.colL(c)}</th>`;h+='</tr></thead><tbody>';
    for(let r=1;r<=S.rows;r++){h+=`<tr><th>${r}</th>`;for(let c=1;c<=S.cols;c++){const a=XL.colL(c)+r;let v=S.cells[a];let cls='';
        if(sheet==='travailXL'&&XL.user[a]){const rr=XL.run('='+XL.user[a].replace(/^=/,''));v=rr.err||rr.v;cls=' uf';const q=XQ.find(x=>x.cell===a);if(q&&okMap()[q.id])cls+=' good'}
        if(sheet==='travailXL'&&cur&&a===cur.cell)cls+=' tgt';if(inR(r,c))cls+=' hl';
        const txt=typeof v==='number'?XL.fmt(Math.round(v*1e6)/1e6):v==null?'':String(v);h+=`<td data-cell="${a}" class="${cls.trim()}${typeof v==='number'?' n':''}" title="${esc(sheet+'!'+a)}">${esc(txt)}</td>`}h+='</tr>'}
    t.innerHTML=h+'</tbody>';$$('.xla-tabs [data-xs]',box).forEach(b=>b.setAttribute('aria-selected',b.dataset.xs===sheet))};
  const insert=txt=>{const s=inp.selectionStart??inp.value.length,e=inp.selectionEnd??s;let v=inp.value;if(!v)v='=';const pre=v.slice(0,Math.max(s,v.startsWith('=')?1:0));inp.value=pre+txt+v.slice(e);const k=pre.length+txt.length;inp.focus();try{inp.setSelectionRange(k,k)}catch(e){}};
  const refOf=(a,col)=>(sheet==='travailXL'?'':sheet+'!')+(col?a+':'+a:a);
  box.querySelector('.xla-wrap').addEventListener('mousedown',e=>{if(document.activeElement!==inp)return;const td=e.target.closest('td[data-cell],th[data-col]');if(!td)return;e.preventDefault();insert(td.dataset.cell?refOf(td.dataset.cell):refOf(XL.colL(+td.dataset.col),true))});
  box.querySelector('.xla-wrap').addEventListener('click',e=>{const td=e.target.closest('td[data-cell]');if(!td||document.activeElement===inp)return;if(sheet==='travailXL'){const q=XQ.find(x=>x.cell===td.dataset.cell);if(q){cur=q;paintQ()}}});
  const go=()=>{let f=inp.value.trim();if(!f){$('.xla-res',box).innerHTML='';return}if(!f.startsWith('='))f='='+f;
    const res=XL.run(f);last=res;let msg='';
    if(res.err)msg=`<span class="bad">${esc(res.err)}</span> ${esc(res.msg||XLERR[res.err]||'')}`;
    else msg=`<span class="val">= ${esc(XL.fmt(res.v))}</span>${res.arr?` <span class="muted small">(la formule renvoie un tableau de ${res.arr} valeurs : seule la première est affichée)</span>`:''}`;
    if(cur){XL.user[cur.cell]=f;Store.set('xlUser',{...XL.user});
      if(!res.err&&xlSame(res.v,cur.exp)){let ok=true,extra='';
        if(cur.names){const C=XL.wb.sheets.travailVBA.cells;const r0=C.A13,j0=C.B13;const tests=[[3,2,'Sam Goodchild'],[1,4,'Yoann Richomme']];
          for(const [r,j,want] of tests){C.A13=r;C.B13=j;const t=XL.run(f);if(!xlSame(t.v,want)){ok=false;extra=`Avec rang = ${r} et jour = ${j}, ta formule donne « ${esc(XL.fmt(t.v)||t.err)} » au lieu de « ${want} » : elle doit utiliser les noms <code>jour</code> et <code>rang</code>.`;break}}C.A13=r0;C.B13=j0;
          if(ok)extra='Testée aussi avec rang 3 / jour 2 (Sam Goodchild) et rang 1 / jour 4 (Yoann Richomme) : elle suit bien les noms.'}
        if(ok){const O={...okMap()};const first=!O[cur.id];O[cur.id]=1;Store.set('xlOk',O);msg+=` <span class="ok">${ic('check')} Bonne réponse</span>${extra?'<br><span class="small muted">'+extra+'</span>':''}`;
          if(first){Gam.award(10,'Formule juste');if(XQ.every(q=>O[q.id])){Gam.award(30,'Partie Excel terminée');celebrate('Partie Excel réussie','Toutes les formules du sujet sont justes. Passe à l’atelier VBA de la station 2.')}}
          paintQ();$('.xla-res',box).innerHTML=msg;const nx=XQ.find(q=>!okMap()[q.id]);if(nx&&nx!==cur){const b=document.createElement('button');b.type='button';b.className='btn small';b.textContent='Question suivante →';b.onclick=()=>{cur=nx;paintQ();inp.focus()};$('.xla-res',box).append(' ',b)}grid();return}
        msg+=` <span class="bad">Pas encore</span> ${extra}`}
      else if(!res.err)msg+=` <span class="bad">Pas encore</span> <span class="small muted">Ce n’est pas la valeur attendue. Vérifie les plages et le type de recherche (0 pour une valeur exacte).</span>`}
    $('.xla-res',box).innerHTML=msg;grid()};
  box.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.q){cur=XQ.find(q=>q.id===b.dataset.q);paintQ();inp.focus()}
    else if(b.dataset.xs){sheet=b.dataset.xs;grid()}
    else if('xgo' in b.dataset)go();
    else if('xfree' in b.dataset){cur=null;paintQ();inp.focus()}
    else if('xhint' in b.dataset&&cur){$('.xla-res',box).innerHTML=`<span class="hintx">${ic('spark')} ${esc(cur.hint)}</span>`}
    else if('xsol' in b.dataset&&cur){$('.xla-res',box).innerHTML=`<span class="small muted">Formule du corrigé :</span> <code class="solf">${esc(cur.sol)}</code> <button type="button" class="ghost small" data-xuse>La recopier</button>`}
    else if('xuse' in b.dataset&&cur){inp.value=cur.sol;inp.focus()}
    else if('xclr' in b.dataset){inp.value='';if(cur){delete XL.user[cur.cell];Store.set('xlUser',{...XL.user})}last=null;$('.xla-res',box).innerHTML='';grid()}});
  inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();go()}});
  paintQ();
}
const XLERR={'#NOM?':'Excel ne reconnaît pas un nom : fonction mal orthographiée (en français : NB.SI, EQUIV, SOMMEPROD…) ou nom non défini.','#N/A':'Valeur introuvable : vérifie la plage de recherche et le dernier argument d’EQUIV (0 = exact).','#REF!':'Référence invalide : position hors de la plage ou feuille inconnue.','#VALEUR!':'Type incorrect : texte au lieu d’un nombre, ou plages de tailles différentes.','#DIV/0!':'Division par zéro.','#NOMBRE!':'Nombre impossible.'};

/* ===== Atelier VBA : UserForm UFVG2024 simulé, exécution pas à pas ===== */
const VBA_UF=['Option Explicit','\' Variables de MODULE : elles gardent leur valeur d’un clic à l’autre','Dim lig As Long        \' ligne courante dans la feuille "base"','Dim N As Integer       \' nombre d’efficiences > 95 %','',
 'Private Sub BCq1_Click()','    Dim R As Variant, J As Variant','    R = InputBox("Rang R ?", "Question 1", 1)','    If R = "" Then Exit Sub                     \' Annuler : on ne fait rien','    J = InputBox("Jour J ?", "Question 1", 2)','    If J = "" Then Exit Sub',
 '    Worksheets("travailVBA").Range("rang").Value = CInt(R)','    Worksheets("travailVBA").Range("jour").Value = CInt(J)','    \' F22 (feuille travailXL) se recalcule avec les nouvelles valeurs','    Lq1.Caption = Worksheets("travailXL").Range("F22").Value','End Sub','',
 'Private Sub BCq2_Click()','    Dim effic As Double','    With Worksheets("base")','        If lig = 0 Then                          \' 1er clic : préparation','            Lq2.Visible = True','            Lcpt.Visible = True','            lig = 5',
 '            Do While .Cells(lig, 1).Value < 2    \' on saute le jour 1','                lig = lig + 1','            Loop','            N = 0','            Lcpt.Caption = N','            Exit Sub','        End If','        \' clics suivants : un enregistrement par clic',
 '        effic = 100 * .Cells(lig, 8).Value / .Cells(lig, 7).Value   \' H = VMC, G = vitesse','        Lq2.Caption = Format(effic, "0.0") & " %"','        If effic > 95 Then N = N + 1','        Lcpt.Caption = N','        lig = lig + 1','        \' fin : plus de jour 2 à 5 après cette ligne',
 '        If .Cells(lig, 1).Value > 5 Or IsEmpty(.Cells(lig, 1).Value) Then BCq2.Enabled = False','    End With','End Sub','','Private Sub BCquitter_Click()','    Unload Me','End Sub'];
const VBA_MOD=['Sub EfficienceJours2a5()','    Dim lig As Long, N As Integer, effic As Double','    lig = 5','    With Worksheets("base")','        Do While .Cells(lig, 1).Value < 2              \' sauter le jour 1','            lig = lig + 1','        Loop',
 '        Do While .Cells(lig, 1).Value <= 5 And Not IsEmpty(.Cells(lig, 1).Value)','            effic = 100 * .Cells(lig, 8).Value / .Cells(lig, 7).Value','            If effic > 95 Then N = N + 1','            lig = lig + 1','        Loop','    End With','    MsgBox "Efficience > 95 % (jours 2 à 5) : " & N & " relevés"','End Sub'];
function vbaHi(l){const s=esc(l);const q=s.indexOf('&#39;');const code=q>=0?s.slice(0,q):s,com=q>=0?s.slice(q):'';
  return code.replace(/(&quot;.*?&quot;)/g,'<span class="vbs">$1</span>').replace(/\b(Option Explicit|Private Sub|End Sub|Sub|Dim|As|Long|Integer|Double|Variant|If|Then|End If|Exit Sub|Do While|Loop|With|End With|And|Not|Or|Unload Me)\b/g,'<span class="vbk">$1</span>')+(com?'<span class="vbc">'+com+'</span>':'')}
async function renderVbaAtelier(p,u,ch){
  p.innerHTML=`<div class="row" style="margin-bottom:12px"><div><h2 style="margin:0">Atelier : le UserForm UFVG2024 en action</h2><p class="muted" style="margin:4px 0 0">Clique sur les boutons du formulaire comme sous Excel. En mode pas à pas, chaque clic sur « Pas suivant » (ou F8) exécute une ligne : tu vois la ligne jaune avancer et les variables changer.</p></div><a class="btn small lb-go" href="#if1b-lab" style="margin-left:auto">${ic('code')} Plus d’exercices : entraînement Excel + VBA</a></div><div id="vba" class="vba"><p class="muted">Chargement…</p></div>`;
  try{await xlLoad()}catch(e){$('#vba',p).innerHTML='<p class="empty">Le classeur n’a pas pu se charger. Vérifie ta connexion puis recharge la page.</p>';return}
  const box=$('#vba',p);const B=XL.wb.sheets.base.cells;const cell=(r,c)=>{const v=B[XL.colL(c)+r];return v===undefined?null:v};
  const C=XL.wb.sheets.travailVBA.cells;
  const S={lig:0,N:0,en:true,lq1:'',lq2:'',lcpt:'',vis:false,closed:false,vars:{},seen:{},line:0,code:'uf',busy:false,step:Store.get('vbaStep',false)};
  let gen=null,waitStep=null,timer=0;
  const F22=()=>{const r=XL.run(XQ[XQ.length-1].sol);return r.err?{err:r.err}:r.v};
  box.innerHTML=`<div class="vba-left">
     <div class="uf" aria-label="UserForm UFVG2024"><div class="uf-t">UFVG2024<span>✕</span></div><div class="uf-b"></div></div>
     <div class="vba-cells"></div>
     <div class="vba-watch"><b>Variables (fenêtre Espions)</b><table></table></div>
   </div>
   <div class="vba-right">
     <div class="vba-tools"><div class="seg" role="radiogroup"><button type="button" data-vc="uf">Code du UserForm</button><button type="button" data-vc="mod">Module1 : la boucle</button></div>
      <label class="small vba-step"><input type="checkbox" data-vstep ${S.step?'checked':''}> Pas à pas</label>
      <button type="button" class="primary small" data-vnext disabled>Pas suivant <span class="kbd">F8</span></button><button type="button" class="btn small" data-vcont disabled>Continuer</button><button type="button" class="ghost small" data-vstop disabled>Arrêter</button></div>
     <div class="vba-run" hidden><button type="button" class="primary small" data-vrunmod>${ic('play')} Exécuter EfficienceJours2a5</button></div>
     <pre class="vba-code"></pre>
     <div class="vba-dlg" hidden></div>
     <div class="vba-base"><b>Feuille « base » (lignes 5 à 39)</b><div class="scroll"><table></table></div></div>
   </div>`;
  const paintUF=()=>{const b=$('.uf-b',box);if(S.closed){b.innerHTML=`<p class="small muted" style="margin:0 0 10px">Formulaire fermé par <code>Unload Me</code> : ses variables de module (lig, N) sont remises à zéro.</p><button type="button" class="btn small" data-vopen>Rouvrir UFVG2024</button>`;return}
    b.innerHTML=`<div class="uf-row"><button type="button" class="uf-btn" data-vproc="q1" ${S.busy?'disabled':''}>Question 1</button><span class="uf-lbl" title="Lq1">${esc(S.lq1)||'<i>Lq1</i>'}</span></div>
     <div class="uf-row"><button type="button" class="uf-btn" data-vproc="q2" ${S.busy||!S.en?'disabled':''}>Question 2</button>${S.vis?`<span class="uf-lbl" title="Lq2">${esc(S.lq2)||'&nbsp;'}</span><span class="uf-lbl cpt" title="Lcpt">${esc(String(S.lcpt))}</span>`:'<span class="muted small">(Lq2 et Lcpt invisibles)</span>'}</div>
     <div class="uf-row end"><button type="button" class="uf-btn" data-vproc="quit" ${S.busy?'disabled':''}>Quitter</button></div>`};
  const paintCells=()=>{const f=F22();$('.vba-cells',box).innerHTML=`<div><small>travailVBA!A13 · <b>rang</b></small><b>${esc(String(C.A13??''))}</b></div><div><small>travailVBA!B13 · <b>jour</b></small><b>${esc(String(C.B13??''))}</b></div><div class="wide"><small>travailXL!F22 (question 6)</small><b>${esc(f&&f.err?f.err:String(f??''))}</b></div>`};
  const paintWatch=()=>{const V=S.vars;const rows=Object.keys(V).map(k=>`<tr><td>${esc(k)}</td><td>${esc(typeof V[k]==='number'?XL.fmt(Math.round(V[k]*1000)/1000):String(V[k]))}</td></tr>`).join('');
    $('.vba-watch table',box).innerHTML=rows||'<tr><td colspan="2" class="muted small">Aucune procédure en cours.</td></tr>'};
  const paintCode=()=>{const L=S.code==='uf'?VBA_UF:VBA_MOD;$('.vba-code',box).innerHTML=L.map((l,k)=>`<span class="vbl${S.line===k+1?' cur':''}"><i>${k+1}</i>${vbaHi(l)||' '}</span>`).join('');
    $$('[data-vc]',box).forEach(b=>b.setAttribute('aria-checked',b.dataset.vc===S.code));$('.vba-run',box).hidden=S.code!=='mod';
    const c=$('.vba-code .cur',box);if(c){const pre=$('.vba-code',box);const t=c.offsetTop-pre.offsetTop;if(t<pre.scrollTop||t>pre.scrollTop+pre.clientHeight-30)pre.scrollTop=t-60}};
  const paintBase=()=>{const cur=S.vars.lig;let h='<thead><tr><th>ligne</th><th>jour (A)</th><th>rang (B)</th><th>réf (C)</th><th>vitesse (G)</th><th>VMC (H)</th><th>efficience</th></tr></thead><tbody>';
    for(let r=5;r<=39;r++){const g=cell(r,7),hh=cell(r,8);const ef=g?100*hh/g:0;h+=`<tr class="${r===cur?'cur':''}${S.seen[r]?(ef>95?' yes':' no'):''}"><td>${r}</td><td>${cell(r,1)}</td><td>${cell(r,2)}</td><td>${cell(r,3)}</td><td>${XL.fmt(g)}</td><td>${XL.fmt(hh)}</td><td>${S.seen[r]?XL.fmt(Math.round(ef*10)/10)+' %':''}</td></tr>`}
    $('.vba-base table',box).innerHTML=h+'</tbody>';const tr=$('.vba-base tr.cur',box);if(tr){const sc=$('.vba-base .scroll',box);const t=tr.offsetTop;if(t<sc.scrollTop+30||t>sc.scrollTop+sc.clientHeight-30)sc.scrollTop=t-80}};
  const paintAll=()=>{paintUF();paintCells();paintWatch();paintCode();paintBase();
    const st=S.busy&&S.step;$('[data-vnext]',box).disabled=!st;$('[data-vcont]',box).disabled=!st;$('[data-vstop]',box).disabled=!S.busy;$('[data-vrunmod]',box).disabled=S.busy};
  const dlg=html=>{const d=$('.vba-dlg',box);d.innerHTML=html;d.hidden=false;return d};
  const ask=(prompt,title,def)=>new Promise(res=>{const d=dlg(`<div class="vbd"><div class="vbd-t">${esc(title)}</div><div class="vbd-b"><p>${esc(prompt)}</p><input type="text" value="${esc(def)}" aria-label="${esc(prompt)}"><div class="row"><span class="spacer"></span><button type="button" class="primary small" data-ok>OK</button><button type="button" class="btn small" data-no>Annuler</button></div></div></div>`);
    const i=$('input',d);setTimeout(()=>{i.focus();i.select()},30);const end=v=>{d.hidden=true;d.innerHTML='';res(v)};$('[data-ok]',d).onclick=()=>end(i.value);$('[data-no]',d).onclick=()=>end('');i.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();end(i.value)}else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();end('')}}});
  const msgBox=(text,title,err)=>new Promise(res=>{const d=dlg(`<div class="vbd${err?' err':''}"><div class="vbd-t">${esc(title)}</div><div class="vbd-b"><p>${esc(text)}</p><div class="row"><span class="spacer"></span><button type="button" class="primary small" data-ok>OK</button></div></div></div>`);const b=$('[data-ok]',d);setTimeout(()=>b.focus(),30);b.onclick=()=>{d.hidden=true;d.innerHTML='';res()}});
  class VErr{constructor(n,m){this.n=n;this.m=m}}
  const cint=v=>{const s=String(v).trim().replace(',','.');if(s===''||isNaN(Number(s)))throw new VErr(13,'Incompatibilité de type : CInt("'+v+'") n’est pas un nombre.');return Math.round(Number(s))};
  function* procQ1(){S.vars={R:'(vide)',J:'(vide)'};yield 7;const R=yield {l:8,ask:['Rang R ?','Question 1','1']};S.vars.R=R===''?'""':R;yield 9;if(R==='')return;
    const J=yield {l:10,ask:['Jour J ?','Question 1','2']};S.vars.J=J===''?'""':J;yield 11;if(J==='')return;
    yield 12;C.A13=cint(R);Store.set('vbaCells',{rang:C.A13,jour:C.B13});yield 13;C.B13=cint(J);Store.set('vbaCells',{rang:C.A13,jour:C.B13});yield 15;
    const f=F22();if(f&&f.err)throw new VErr(13,'Incompatibilité de type : F22 contient l’erreur '+f.err+' (aucune ligne n’a ce rang ce jour-là).');S.lq1=String(f);yield 16}
  function* procQ2(){S.vars={lig:S.lig,N:S.N,effic:0};yield 19;yield 20;yield 21;
    if(S.lig===0){yield 22;S.vis=true;yield 23;yield 24;S.lig=5;S.vars.lig=5;
      for(;;){yield 25;if(!((cell(S.lig,1)??0)<2))break;yield 26;S.lig++;S.vars.lig=S.lig;yield 27}
      yield 28;S.N=0;S.vars.N=0;yield 29;S.lcpt=S.N;yield 30;return}
    yield 33;const ef=100*cell(S.lig,8)/cell(S.lig,7);S.vars.effic=ef;S.seen[S.lig]=1;yield 34;S.lq2=XL.fmt(Math.round(ef*10)/10).replace(/^(\d+)$/,'$1,0')+' %';yield 35;if(ef>95){S.N++;S.vars.N=S.N}
    yield 36;S.lcpt=S.N;yield 37;S.lig++;S.vars.lig=S.lig;yield 39;const a=cell(S.lig,1);if(a===null||a>5)S.en=false;yield 40;yield 41}
  function* procQuit(){S.vars={};yield 44;S.closed=true;yield 45}
  function* procMod(){S.vars={lig:0,N:0,effic:0};S.seen={};let lig,N=0;yield 2;yield 3;lig=5;S.vars.lig=lig;yield 4;
    for(;;){yield 5;if(!((cell(lig,1)??0)<2))break;yield 6;lig++;S.vars.lig=lig;yield 7}
    for(;;){yield 8;const a=cell(lig,1);if(!(a!==null&&a<=5))break;yield 9;const ef=100*cell(lig,8)/cell(lig,7);S.vars.effic=ef;S.seen[lig]=1;yield 10;if(ef>95){N++;S.vars.N=N}yield 11;lig++;S.vars.lig=lig;yield 12}
    yield 13;yield {l:14,msg:'Efficience > 95 % (jours 2 à 5) : '+N+' relevés'};yield 15;
    if(N===14&&!Store.get('vbaLoopOk',false)){Store.set('vbaLoopOk',true);Gam.award(15,'Boucle VBA exécutée')}}
  const finish=()=>{S.busy=false;S.line=0;gen=null;paintAll()};
  const advance=async v=>{if(!gen)return;let r;try{r=gen.next(v)}catch(e){if(e instanceof VErr){await msgBox('Erreur d’exécution « '+e.n+' » : '+e.m,'Microsoft Visual Basic',true);finish();return}throw e}
    if(r.done){finish();return}const y=r.value;const line=typeof y==='number'?y:y.l;S.line=line;paintAll();
    if(y&&y.ask){const ans=await ask(...y.ask);if(!gen)return;return advance(ans)}
    if(y&&y.msg){await msgBox(y.msg,'Microsoft Excel');if(!gen)return;return advance()}
    if(S.step){waitStep=()=>advance();return}
    clearTimeout(timer);timer=setTimeout(()=>advance(),S.code==='mod'?70:140)};
  const start=(code,g)=>{if(S.busy)return;S.code=code;S.busy=true;gen=g;paintAll();advance()};
  box.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.vproc){const k=b.dataset.vproc;start('uf',k==='q1'?procQ1():k==='q2'?procQ2():procQuit())}
    else if('vopen' in b.dataset){S.closed=false;S.lig=0;S.N=0;S.en=true;S.vis=false;S.lq1='';S.lq2='';S.lcpt='';S.seen={};S.vars={};paintAll()}
    else if(b.dataset.vc){if(S.busy)return;S.code=b.dataset.vc;paintAll()}
    else if('vrunmod' in b.dataset)start('mod',procMod());
    else if('vnext' in b.dataset||'vcont' in b.dataset){const w=waitStep;waitStep=null;if('vcont' in b.dataset){S.step=false;$('[data-vstep]',box).checked=false;Store.set('vbaStep',false)}if(w)w()}
    else if('vstop' in b.dataset){clearTimeout(timer);waitStep=null;const d=$('.vba-dlg',box);d.hidden=true;d.innerHTML='';finish()}});
  box.addEventListener('change',e=>{if(e.target.matches('[data-vstep]')){S.step=e.target.checked;Store.set('vbaStep',S.step);if(!S.step&&waitStep){const w=waitStep;waitStep=null;w()}paintAll()}});
  const kb=e=>{if(!document.body.contains(box)){document.removeEventListener('keydown',kb);return}if(e.key==='F8'&&waitStep){e.preventDefault();const w=waitStep;waitStep=null;w()}};
  document.addEventListener('keydown',kb);
  paintAll();
}

/* ===== PM1B : choix des AAp ===== */
const AAP_ALL=[1,2,3,4,5,6,7,8,9,10,11];
function aapSel(){const s=Store.get('aapSel',null);return Array.isArray(s)&&s.length?s.filter(n=>AAP_ALL.includes(n)):AAP_ALL.slice()}
function applyAap(d){if(!d||!d.all)return;const sel=aapSel();const f=d.all.filter(c=>!c.aap||!c.aap.length||c.aap.some(a=>sel.includes(a)));d.chapters=f.length?f:d.all.slice()}
function aapPickerHTML(d){if(!d||!d.aaps)return '';const sel=aapSel();const shown=d.chapters.length,tot=d.all?d.all.length:shown;const has=Array.isArray(planGet().days)&&planGet().days.length>0;
  const hidden=(d.all||[]).filter(c=>!d.chapters.includes(c));
  return `<div class="card aap-pick c-pm1b"><div class="row" style="align-items:flex-start;gap:12px"><div style="flex:1;min-width:220px"><h2 style="margin:0">Tes AAp</h2><p class="muted small" style="margin:4px 0 0">Coche ceux que tu travailles, par exemple ceux à rattraper : la ligne, le planning, la révision et l’examen blanc ne gardent que leurs stations.</p></div>
    <div class="row aap-pre"><button type="button" class="btn small" data-aapp="all">Tous</button><button type="button" class="btn small" data-aapp="ratt">Rattrapage AAp1 à 9</button><button type="button" class="btn small" data-aapp="cc4">CC4 : AAp10 et 11</button></div></div>
    <div class="aap-grid">${d.aaps.map(([n,t,half,cc])=>{const on=sel.includes(n);const st=(d.all||[]).filter(c=>(c.aap||[]).includes(n));const pr=st.length?Math.round(st.reduce((a,c)=>a+chapProgress('pm1b',c),0)/st.length*100):0;
      return `<label class="aap${on?' on':''}"><input type="checkbox" data-aap="${n}" ${on?'checked':''}><span class="aap-n">AAp${n}</span><span class="aap-t">${esc(t)}</span><span class="aap-m">${esc(half)} · ${esc(cc)}${st.length?' · station '+esc(st.map(c=>c.num).join(', ')):''} · ${pr} %</span></label>`}).join('')}</div>
    <div class="row aap-foot"><span class="small muted">${shown} station${shown>1?'s':''} affichée${shown>1?'s':''} sur ${tot}.${hidden.length?' Masquées : '+hidden.map(c=>`<a href="#pm1b-${c.id}">${esc(c.short||c.title)}</a>`).join(', ')+'.':''}</span><span class="spacer"></span>${has?`<button type="button" class="btn small" data-aapplan>${ic('cal')} Mettre mon planning à jour</button>`:`<a class="btn small" href="#planning">${ic('cal')} Créer mon planning</a>`}</div></div>`}
function bindAapPicker(root,u){root.addEventListener('change',e=>{const c=e.target.closest('[data-aap]');if(!c)return;const n=+c.dataset.aap;let s=aapSel();s=c.checked?[...new Set([...s,n])]:s.filter(x=>x!==n);if(!s.length){toast('Garde au moins un AAp');c.checked=true;return}setAap(s)});
  root.addEventListener('click',e=>{const b=e.target.closest('[data-aapp],[data-aapplan]');if(!b)return;
    if(b.dataset.aapp){setAap(b.dataset.aapp==='all'?AAP_ALL:b.dataset.aapp==='ratt'?[1,2,3,4,5,6,7,8,9]:[10,11])}
    else{regenerate(planCfg(),'future');toast('Planning mis à jour à partir d’aujourd’hui avec tes AAp',4000)}})}
function setAap(list){Store.set('aapSel',[...list].sort((a,b)=>a-b));const d=DATA.pm1b;if(d)applyAap(d);const y=window.scrollY;route(true).then(()=>window.scrollTo(0,y))}
function aapIndexHTML(){const A=Polys.data&&Polys.data.aap;const d=DATA.pm1b;if(!A||!A.length)return '';const sel=aapSel();
  return `<div class="aapx"><h3>${ic('target')} Tes AAp dans les polycopiés</h3><p class="small muted">Pour chaque acquis : la station, le passage du cours, les exercices du poly et les copies corrigées des contrôles où il a été évalué.</p><div class="aapx-list">${A.map(a=>{const on=sel.includes(a.n);return `<div class="aapx-row${on?' on':''}"><span class="aap-n">AAp${a.n}</span><span class="aapx-t"><b>${esc(a.t)}</b><small>${esc(a.half)} · ${esc(a.cc)}</small></span><span class="aapx-a">${a.st.map(id=>{const c=d&&(d.all||d.chapters).find(x=>x.id===id);return `<a class="pchip" href="#pm1b-${esc(id)}">${ic('play')}<span>Station ${esc(c?c.num:id)}</span></a>`}).join('')}${a.cours?pchip([a.cours[0],a.cours[1],'Cours'],false):''}${a.exo?pchip([a.exo[0],a.exo[1],'Exercices'],false):''}${a.ccs.length?`<details class="aapx-cc"><summary>${a.ccs.length} copie${a.ccs.length>1?'s':''} ${esc(a.cc)}</summary><div class="pdfchips" style="margin:6px 0 0">${a.ccs.map(c=>pchip(['pm1-cc',c[1],c[0]],true)).join('')}</div></details>`:''}</span></div>`}).join('')}</div></div>`}
/* Mini-interpréteur VBA : repris de ton « Cours VBA interactif », étendu (paramètres, Function, With, Select Case, tableaux, couleurs, formules). */
const VB=(()=>{
const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const KW=new Set("option explicit private public sub end if then else elseif dim as string integer double boolean long single currency byte variant range true false and or not me unload call exit for to step next do loop while until set function byval byref optional with select case is mod const exit debug redim preserve each in nothing new".split(" "));
const hl=src=>src.split("\n").map(l=>l.replace(/("[^"]*"?)|('.*$)|([\p{L}_][\p{L}\d_]*)|([^"'\p{L}_]+)/gu,(m,s,c,w,o)=>s?`<span class="s">${esc(s)}</span>`:c?`<span class="cm">${esc(c)}</span>`:w?(KW.has(w.toLowerCase())?`<span class="k">${w}</span>`:w):esc(o))).join("\n");
const norm=s=>s.toLowerCase().replace(/[\s"“”«»]/g,"").replace(/[’']/g,"'");
const nphrase=s=>s.toLowerCase().trim().replace(/^["«“]|["»”]$/g,"").replace(/\s+/g," ").trim();
class VErr extends Error{constructor(kind,msg,line,num){super(msg);this.kind=kind;this.line=line;this.num=num||0}}
const CONSTS={vbinformation:64,vbcritical:16,vbexclamation:48,vbquestion:32,vbyesno:4,vbokonly:0,vbokcancel:1,vbyesnocancel:3,vbyes:6,vbno:7,vbok:1,vbcancel:2,vbcrlf:"\n",vbnewline:"\n",vblf:"\n",vbtab:"\t",xlup:-4162,xldown:-4121,xltoleft:-4159,xltoright:-4161,vbblack:0,vbred:255,vbgreen:65280,vbblue:16711680,vbyellow:65535,vbwhite:16777215,vbmagenta:16711935,vbcyan:16776960,xlnone:-4142,vbnullstring:""};
const TYPES=["string","integer","long","double","single","boolean","variant","currency","byte","date","object","range","worksheet","control","msforms","textbox","label","commandbutton","optionbutton","checkbox","spinbutton","scrollbar","frame","combobox","listbox","userform","workbook"];
const OBJT=["object","range","worksheet","control","msforms","textbox","label","commandbutton","optionbutton","checkbox","spinbutton","scrollbar","frame","combobox","listbox","userform","workbook"];
const XLF=["range","cells","worksheets","sheets","rows","columns"],XLV=["activesheet","rows","columns","cells","worksheets","sheets"];
function stripC(s){let q=false;for(let i=0;i<s.length;i++){const c=s[i];if(c==='"')q=!q;else if(c==="'"&&!q)return s.slice(0,i)}if(/^\s*rem(\s|$)/i.test(s))return"";return s}
function tok(s,ln){const T=[];let i=0;const re=/\s+|"((?:[^"]|"")*)"|(\d+(?:\.\d+)?)|([\p{L}_][\p{L}\d_]*)|(:=|<>|<=|>=|[=<>&+\-*\/\\^(),.:])/uy;
  while(i<s.length){re.lastIndex=i;const m=re.exec(s);
    if(!m){if(s[i]==='"')throw new VErr("compile","Erreur de syntaxe : il manque le guillemet fermant d'un texte",ln);throw new VErr("compile",`Erreur de syntaxe : caractère « ${s[i]} » inattendu`,ln)}
    i=re.lastIndex;if(m[1]!==undefined)T.push({t:"s",v:m[1].replace(/""/g,'"')});else if(m[2])T.push({t:"n",v:parseFloat(m[2])});else if(m[3])T.push({t:"i",v:m[3],l:m[3].toLowerCase()});else if(m[4])T.push({t:"o",v:m[4]})}
  return T}
let WD=0;
function wsub(T){if(!WD)return T;const o=[];for(let k=0;k<T.length;k++){const t=T[k];if(t.t==="o"&&t.v==="."){const p=o[o.length-1];if(!p||(p.t==="o"&&p.v!==")")||(p.t==="i"&&KW.has(p.l)&&p.l!=="me"))o.push({t:"i",v:"__w"+WD,l:"__w"+WD})}o.push(t)}return o}
function splitTop(T){const parts=[];let cur=[],d=0;for(const t of T){if(t.t==="o"&&t.v==="(")d++;if(t.t==="o"&&t.v===")")d--;if(t.t==="o"&&t.v===","&&d===0){parts.push(cur);cur=[]}else cur.push(t)}parts.push(cur);return parts}
function parseDim(T,s,n,kw="Dim"){const out=[];let p=s;if(p>=T.length)throw new VErr("compile",`Nom de variable attendu après ${kw}`,n);
  while(p<T.length){const id=T[p];if(!id||id.t!=="i")throw new VErr("compile",`Nom de variable attendu après ${kw}`,n);
    if(TYPES.includes(id.l)||["as","dim","if","then","else","end","sub","function","for","next","do","loop","set","with","select","case","const"].includes(id.l))throw new VErr("compile",`« ${id.v} » est un mot réservé, il ne peut pas servir de nom de variable`,n);
    p++;let dims=null;
    if(T[p]&&T[p].v==="("){let d=0,q=p;const inner=[];for(;q<T.length;q++){if(T[q].v==="(")d++;if(T[q].v===")"){d--;if(d===0)break}if(q>p)inner.push(T[q])}
      if(q>=T.length)throw new VErr("compile","Parenthèse fermante « ) » manquante dans la déclaration du tableau",n);
      dims=[];if(inner.length)for(const pt of splitTop(inner)){const ti=pt.findIndex(t=>t.l==="to");dims.push(ti<0?{lo:{k:"lit",v:0},hi:parseExpr(pt,n)}:{lo:parseExpr(pt.slice(0,ti),n),hi:parseExpr(pt.slice(ti+1),n)})}
      p=q+1}
    let type="variant";
    if(T[p]&&T[p].l==="as"){let k=p+1;if(T[k]&&T[k].l==="new")k++;const ty=T[k];if(!ty||!TYPES.includes(ty.l))throw new VErr("compile",`Type « ${ty?ty.v:""} » inconnu (essaie String, Integer, Long, Double, Boolean ou Range)`,n);type=ty.l;k++;
      if(T[k]&&T[k].v==="."&&T[k+1]&&T[k+1].t==="i"){type=TYPES.includes(T[k+1].l)?T[k+1].l:"object";k+=2}p=k}
    if(type==="msforms")type="object";
    const it={name:id.v,l:id.l,type,n,dims};
    if(kw==="Const"){if(!T[p]||T[p].v!=="=")throw new VErr("compile","Forme attendue : Const NOM = valeur",n);let q=p+1,d=0;for(;q<T.length;q++){if(T[q].v==="(")d++;if(T[q].v===")")d--;if(T[q].v===","&&d===0)break}it.init=parseExpr(T.slice(p+1,q),n);it.konst=true;p=q}
    out.push(it);if(p<T.length){if(T[p].v!==",")throw new VErr("compile",`Erreur de syntaxe dans la déclaration (la forme est : ${kw} Nom As Type)`,n);p++}}
  return out}
function procKw(T){let j=0;if(["private","public","static"].includes(T[0].l))j=1;return T[j]&&(T[j].l==="sub"||T[j].l==="function")?j:-1}
function isSubLine(T){return procKw(T)>=0}
function lineKey(T){const a=T[0].l,b=T[1]&&T[1].l;if(a==="end"&&["if","sub","function","with","select"].includes(b))return"end "+b;if(a==="elseif")return"elseif";if(a==="else")return"else";if(a==="next")return"next";if(a==="loop")return"loop";if(a==="case")return"case";if(a==="wend")return"wend";return null}
function parseHeader(T,j,n){const isF=T[j].l==="function";const nm=T[j+1];const kw=isF?"Function":"Sub";
  if(!nm||nm.t!=="i")throw new VErr("compile",`Nom de procédure attendu après ${kw}`,n);
  if(!T[j+2]||T[j+2].v!=="(")throw new VErr("compile",`Il faut des parenthèses après le nom : ${kw} ${nm.v}()`,n);
  let q=j+3,d=1;const inner=[];for(;q<T.length;q++){if(T[q].v==="(")d++;if(T[q].v===")"){d--;if(d===0)break}inner.push(T[q])}
  if(q>=T.length)throw new VErr("compile","Parenthèse fermante « ) » manquante après les paramètres",n);
  const params=[];
  if(inner.length)for(let pt of splitTop(inner)){let byval=false,opt=false;while(pt.length&&["byval","byref","optional"].includes(pt[0].l)){if(pt[0].l==="byval")byval=true;if(pt[0].l==="optional")opt=true;pt=pt.slice(1)}
    if(!pt.length||pt[0].t!=="i")throw new VErr("compile","Nom de paramètre attendu entre les parenthèses",n);
    let def=null;const eq=pt.findIndex(t=>t.v==="=");if(eq>0){def=parseExpr(pt.slice(eq+1),n);pt=pt.slice(0,eq)}
    const arr=pt.some(t=>t.v==="(");const D=parseDim(pt.filter(t=>t.v!=="("&&t.v!==")"),0,n,"Sub");if(D.length!==1)throw new VErr("compile","Sépare les paramètres par des virgules",n);
    params.push({...D[0],dims:null,byval,opt,def,arr})}
  let rtype="variant",k=q+1;if(isF&&T[k]&&T[k].l==="as"){const ty=T[k+1];if(!ty||!TYPES.includes(ty.l))throw new VErr("compile",`Type « ${ty?ty.v:""} » inconnu`,n);rtype=ty.l;k+=2}
  if(k<T.length)throw new VErr("compile",`Erreur de syntaxe après les parenthèses de ${nm.v}`,n);
  return{isF,nm,params,rtype}}
function parseModule(src){
  const raw=String(src).replace(/\r/g,"").split("\n");const L=[];WD=0;
  for(let i=0;i<raw.length;i++){let text=stripC(raw[i]);const n=i+1;while(/\s_\s*$/.test(text)&&i+1<raw.length){text=text.replace(/\s_\s*$/," ")+stripC(raw[++i])}
    const T=tok(text,n);if(!T.length)continue;let cur=[];for(const t of T){if(t.t==="o"&&t.v===":"){if(cur.length)L.push({n,T:cur});cur=[]}else cur.push(t)}if(cur.length)L.push({n,T:cur})}
  const M={explicit:false,globals:[],procs:{},order:[]};let i=0;
  while(i<L.length){const {n,T}=L[i];const k=T[0].l;
    if(k==="option"){if(T[1]&&T[1].l==="explicit"&&T.length===2){if(M.order.length)throw new VErr("compile","Option Explicit doit être écrit tout en haut, avant les procédures",n);M.explicit=true;i++;continue}throw new VErr("compile","Erreur de syntaxe : écris « Option Explicit »",n)}
    const j=procKw(T);
    if(j>=0){const H=parseHeader(T,j,n);const nm=H.nm;const end=H.isF?"end function":"end sub";
      if(M.procs[nm.l])throw new VErr("compile",`Nom ambigu : la procédure ${nm.v} existe deux fois`,n);
      const r=parseBlock(L,i+1,[end]);if(r.term!==end)throw new VErr("compile",`« End ${H.isF?"Function":"Sub"} » manquant pour la procédure ${nm.v}`,n);
      M.procs[nm.l]={name:nm.v,body:r.nodes,line:n,params:H.params,fn:H.isF,rtype:H.rtype};M.order.push(nm.v);i=r.i+1;continue}
    if(k==="const"||((k==="private"||k==="public")&&T[1]&&T[1].l==="const")){M.globals.push(...parseDim(T,k==="const"?1:2,n,"Const"));i++;continue}
    if(k==="dim"||((k==="private"||k==="public"||k==="global")&&T[1]&&T[1].t==="i")){M.globals.push(...parseDim(T,1,n));i++;continue}
    if(k==="end"&&T[1]&&(T[1].l==="sub"||T[1].l==="function"))throw new VErr("compile",`« End ${T[1].v} » sans « ${T[1].v} » correspondant`,n);
    throw new VErr("compile","Instruction incorrecte en dehors d'une procédure : le code doit être entre Sub … et End Sub",n)}
  return M}
function parseBlock(L,i,terms){const nodes=[];
  while(i<L.length){L[i]={n:L[i].n,T:wsub(L[i].T)};const {n,T}=L[i];const key=lineKey(T);
    if(key&&terms.includes(key))return{nodes,i,term:key};
    if(key==="end if")throw new VErr("compile","« End If » sans « If » correspondant",n);
    if(key==="else"||key==="elseif")throw new VErr("compile",`« ${T[0].v} » sans « If » correspondant`,n);
    if(key==="next")throw new VErr("compile","« Next » sans « For » correspondant",n);
    if(key==="loop")throw new VErr("compile","« Loop » sans « Do » correspondant",n);
    if(key==="wend")throw new VErr("compile","« Wend » sans « While » correspondant",n);
    if(key==="case")throw new VErr("compile","« Case » sans « Select Case » correspondant",n);
    if(key==="end with")throw new VErr("compile","« End With » sans « With » correspondant",n);
    if(key==="end select")throw new VErr("compile","« End Select » sans « Select Case » correspondant",n);
    if(key==="end sub"||key==="end function")throw new VErr("compile",`« End ${T[1].v} » trop tôt : il manque sûrement un « End If », un « Next », un « Loop », un « End With » ou un « End Select » avant`,n);
    if(isSubLine(T))throw new VErr("compile","« End Sub » manquant avant cette nouvelle procédure",n);
    if(T[0].l==="if"){const r=parseIf(L,i);nodes.push(r.node);i=r.i+1;continue}
    if(T[0].l==="for"){const r=parseFor(L,i);nodes.push(r.node);i=r.i+1;continue}
    if(T[0].l==="do"){const r=parseDo(L,i);nodes.push(r.node);i=r.i+1;continue}
    if(T[0].l==="while"){if(T.length<2)throw new VErr("compile","Condition attendue après While",n);const c=parseExpr(T.slice(1),n);const r=parseBlock(L,i+1,["wend"]);if(!r.term)throw new VErr("compile",`« Wend » manquant pour le While de la ligne ${n}`,n);nodes.push({k:"do",pre:{until:false,c},post:null,body:r.nodes,n,n2:L[r.i].n});i=r.i+1;continue}
    if(T[0].l==="with"){if(T.length<2)throw new VErr("compile","Objet attendu après With",n);const e=parseExpr(T.slice(1),n);WD++;const d=WD;let r;try{r=parseBlock(L,i+1,["end with"])}finally{WD--}if(!r.term)throw new VErr("compile",`« End With » manquant pour le With de la ligne ${n}`,n);nodes.push({k:"with",e,d,body:r.nodes,n});i=r.i+1;continue}
    if(T[0].l==="select"){const r=parseSelect(L,i);nodes.push(r.node);i=r.i+1;continue}
    nodes.push(parseStmt(T,n));i++}
  return{nodes,i,term:null}}
function parseSelect(L,i){const {n,T}=L[i];if(!T[1]||T[1].l!=="case"||T.length<3)throw new VErr("compile","Forme attendue : Select Case expression",n);
  const e=parseExpr(T.slice(2),n);let j=i+1;const cases=[];let els=null;
  if(j>=L.length)throw new VErr("compile",`« End Select » manquant pour le Select de la ligne ${n}`,n);
  L[j]={n:L[j].n,T:wsub(L[j].T)};let key=lineKey(L[j].T);
  if(key!=="case"&&key!=="end select")throw new VErr("compile","Après Select Case, la ligne suivante doit commencer par Case",L[j].n);
  while(key==="case"){const CT=L[j].T,cn=L[j].n;const r=parseBlock(L,j+1,["case","end select"]);if(!r.term)throw new VErr("compile",`« End Select » manquant pour le Select de la ligne ${n}`,n);
    if(CT[1]&&CT[1].l==="else")els=r.nodes;else cases.push({conds:parseCaseConds(CT.slice(1),cn),b:r.nodes});j=r.i;key=r.term}
  return{node:{k:"select",e,cases,els,n},i:j}}
function parseCaseConds(T,n){if(!T.length)throw new VErr("compile","Valeur attendue après Case",n);
  return splitTop(T).map(pt=>{if(pt[0]&&pt[0].l==="is"){const op=pt[1]&&pt[1].v;if(!["=","<>","<",">","<=",">="].includes(op))throw new VErr("compile","Après Case Is : un comparateur (<, >, =…)",n);return{op,e:parseExpr(pt.slice(2),n)}}
    const ti=pt.findIndex(t=>t.l==="to");if(ti>0)return{lo:parseExpr(pt.slice(0,ti),n),hi:parseExpr(pt.slice(ti+1),n)};return{op:"=",e:parseExpr(pt,n)}})}
function thenIdx(T){for(let k=T.length-1;k>0;k--)if(T[k].l==="then")return k;return -1}
function parseIf(L,i){const {n,T}=L[i];const ti=thenIdx(T);if(ti<0)throw new VErr("compile","« Then » manquant à la fin de la ligne du If",n);
  if(ti===1)throw new VErr("compile","Condition manquante entre If et Then",n);
  const cond=parseExpr(T.slice(1,ti),n);const rest=T.slice(ti+1);
  if(rest.length){let ei=rest.findIndex(t=>t.l==="else");const a=ei<0?rest:rest.slice(0,ei),b=ei<0?null:rest.slice(ei+1);
    if(!a.length)throw new VErr("compile","Instruction attendue après Then",n);
    return{node:{k:"if",br:[{c:cond,b:[parseStmt(a,n)]}],els:b&&b.length?[parseStmt(b,n)]:null,n},i}}
  const br=[];let c=cond,j=i+1;
  while(true){const r=parseBlock(L,j,["elseif","else","end if"]);if(!r.term)throw new VErr("compile",`« End If » manquant pour le If de la ligne ${n}`,n);
    br.push({c,b:r.nodes});const TL=L[r.i];
    if(r.term==="elseif"){const t2=thenIdx(TL.T);if(t2<0)throw new VErr("compile","« Then » manquant à la fin du ElseIf",TL.n);if(t2<TL.T.length-1)throw new VErr("compile","Passe à la ligne après Then",TL.n);c=parseExpr(TL.T.slice(1,t2),TL.n);j=r.i+1;continue}
    if(r.term==="else"){if(TL.T.length>1)throw new VErr("compile",TL.T[1].l==="if"?"Écris « ElseIf » en un seul mot (ou passe à la ligne après Else)":"Passe à la ligne après Else",TL.n);
      const r2=parseBlock(L,r.i+1,["end if"]);if(!r2.term)throw new VErr("compile",`« End If » manquant pour le If de la ligne ${n}`,n);return{node:{k:"if",br,els:r2.nodes,n},i:r2.i}}
    return{node:{k:"if",br,els:null,n},i:r.i}}}
function parseFor(L,i){const {n,T}=L[i];const v=T[1];
  if(!v||v.t!=="i"||!T[2]||T[2].v!=="=")throw new VErr("compile","Forme attendue : For compteur = début To fin",n);
  const ti=T.findIndex((t,k)=>k>2&&t.l==="to");if(ti<0)throw new VErr("compile","« To » manquant dans le For (exemple : For i = 1 To 10)",n);
  const si=T.findIndex((t,k)=>k>ti&&t.l==="step");
  const a=parseExpr(T.slice(3,ti),n),b=parseExpr(T.slice(ti+1,si<0?T.length:si),n),s=si<0?null:parseExpr(T.slice(si+1),n);
  const r=parseBlock(L,i+1,["next"]);if(!r.term)throw new VErr("compile",`« Next » manquant pour le For de la ligne ${n}`,n);
  const NT=L[r.i].T;if(NT[1]&&(NT[1].t!=="i"||NT[1].l!==v.l))throw new VErr("compile",`Ce Next ne correspond pas au compteur : écris Next ${v.v}`,L[r.i].n);
  return{node:{k:"for",v:v.v,l:v.l,a,b,s,body:r.nodes,n},i:r.i}}
function parseDo(L,i){const {n,T}=L[i];let pre=null;
  if(T.length>1){const w=T[1].l;if(w!=="while"&&w!=="until")throw new VErr("compile","Après Do : While ou Until (ou rien)",n);pre={until:w==="until",c:parseExpr(T.slice(2),n)}}
  const r=parseBlock(L,i+1,["loop"]);if(!r.term)throw new VErr("compile",`« Loop » manquant pour le Do de la ligne ${n}`,n);
  const LT=L[r.i].T,n2=L[r.i].n;let post=null;
  if(LT.length>1){const w=LT[1].l;if(w!=="while"&&w!=="until")throw new VErr("compile","Après Loop : While ou Until (ou rien)",n2);if(pre)throw new VErr("compile","Condition à la fois après Do et après Loop : n'en garde qu'une",n2);post={until:w==="until",c:parseExpr(LT.slice(2),n2)}}
  return{node:{k:"do",pre,post,body:r.nodes,n,n2},i:r.i}}
function splitArgs(T,n){const out=[];let cur=[],d=0;for(const t of T){if(t.v==="("&&t.t==="o")d++;if(t.v===")"&&t.t==="o")d--;if(t.t==="o"&&t.v===","&&d===0){out.push(cur);cur=[]}else cur.push(t)}out.push(cur);
  return out.map(a=>!a.length?null:(a[0].t==="i"&&a[1]&&a[1].v===":="?{named:a[0].l,e:parseExpr(a.slice(2),n)}:parseExpr(a,n)))}
function parseStmt(T,n){const a=T[0];
  if(a.l==="dim"||a.l==="static")return{k:"dim",vars:parseDim(T,1,n),n};
  if(a.l==="const")return{k:"dim",vars:parseDim(T,1,n,"Const"),n};
  if(a.l==="redim"){const pr=T[1]&&T[1].l==="preserve";return{k:"redim",vars:parseDim(T,pr?2:1,n,"ReDim"),preserve:pr,n}}
  if(a.l==="end"&&T.length===1)return{k:"end",n};
  if(a.l==="end")throw new VErr("compile",`« End ${T[1]?T[1].v:""} » inattendu ici`,n);
  if(a.l==="exit"){const w=T[1]&&T[1].l;if(w==="sub"||w==="function")return{k:"exit",n};if(w==="for")return{k:"exitfor",n};if(w==="do")return{k:"exitdo",n};throw new VErr("compile","Après Exit : Sub, Function, For ou Do",n)}
  if(a.l==="unload")return{k:"end",n};
  if(a.l==="if")throw new VErr("compile","Un If sur une ligne ne peut pas contenir un autre If",n);
  if(["then","as","to","step"].includes(a.l))throw new VErr("compile",`« ${a.v} » inattendu en début de ligne`,n);
  if(a.l==="call"){if(!T[1]||T[1].t!=="i")throw new VErr("compile","Nom de procédure attendu après Call",n);const P=mkP(T.slice(1),n);const c=P.chain();if(P.p<T.length-1)throw new VErr("compile","Avec Call, mets les arguments entre parenthèses : Call Nom(a, b)",n);
    if(c.k==="var")return{k:"call",v:c.v,args:[],n};if(c.k==="call")return{k:"call",v:c.fn,args:c.args,n};throw new VErr("compile","Nom de procédure attendu après Call",n)}
  if(a.l==="set"){if(!T[1]||T[1].t!=="i"||!T[2]||T[2].v!=="="||T.length<4)throw new VErr("compile","Forme attendue : Set variable = objet (par exemple Set c = Range(\"C1\"))",n);return{k:"setobj",v:T[1].v,l:T[1].l,e:parseExpr(T.slice(3),n),n}}
  if(a.l==="msgbox"&&!(T[1]&&T[1].v==="=")){let R=T.slice(1);if(R.length&&R[0].v==="("&&R[R.length-1].v===")"){let d=0,whole=true;for(let k=0;k<R.length;k++){if(R[k].v==="(")d++;if(R[k].v===")")d--;if(d===0&&k<R.length-1){whole=false;break}}if(whole)R=R.slice(1,-1)}
    if(!R.length)throw new VErr("compile","Message attendu après MsgBox",n);return{k:"msg",args:splitArgs(R,n),n}}
  let eq=-1,d=0;for(let k=0;k<T.length;k++){if(T[k].v==="(")d++;if(T[k].v===")")d--;if(T[k].t==="o"&&T[k].v==="="&&d===0){eq=k;break}}
  const bad="Erreur de syntaxe à gauche du signe = (attendu : Variable = valeur ou Objet.Propriété = valeur)";
  if(eq>0){const left=T.slice(0,eq),right=T.slice(eq+1);if(!right.length)throw new VErr("compile","Valeur attendue après le signe =",n);
    if(left.length===1&&left[0].t==="i"){if(KW.has(left[0].l)&&left[0].l!=="me")throw new VErr("compile",`« ${left[0].v} » est un mot réservé, impossible de lui donner une valeur`,n);return{k:"set",v:left[0].v,l:left[0].l,e:parseExpr(right,n),n}}
    let P,L2;try{P=mkP(left,n);L2=P.chain()}catch(e){throw new VErr("compile",bad,n)}
    if(P.p<left.length)throw new VErr("compile",bad,n);
    if(L2.k==="mem")return{k:"setm",o:L2.o,p:L2.p,pl:L2.pl,args:L2.args,e:parseExpr(right,n),n};
    if(L2.k==="call"&&(L2.f==="range"||L2.f==="cells"))return{k:"setm",o:L2,p:"Value",pl:"value",args:null,e:parseExpr(right,n),n};
    if(L2.k==="call")return{k:"seta",v:L2.fn,l:L2.f,args:L2.args,e:parseExpr(right,n),n};
    throw new VErr("compile",bad,n)}
  if(a.t==="i"){const P=mkP(T,n);const c=P.chain();const rest=T.slice(P.p);
    if(c.k==="var")return{k:"call",v:c.v,args:rest.length?splitArgs(rest,n):[],n};
    if(c.k==="call"&&!rest.length)return{k:"call",v:c.fn,args:c.args,n};
    if(c.k==="mem")return{k:"callm",o:c.o,p:c.p,pl:c.pl,args:(c.args||[]).concat(rest.length?splitArgs(rest,n):[]),n};
    throw new VErr("compile",rest.length?`Erreur de syntaxe près de « ${rest[0].v} »`:"Instruction incomplète : que doit-on faire avec cet objet ?",n)}
  throw new VErr("compile",`Erreur de syntaxe près de « ${a.v} »`,n)}
function mkP(T,n){let p=0;
  const isOp=v=>T[p]&&T[p].t==="o"&&T[p].v===v,isKw=w=>T[p]&&T[p].t==="i"&&T[p].l===w;
  const argl=()=>{const A=[];if(isOp(")")){p++;return A}
    while(true){if(isOp(",")){A.push(null);p++;continue}
      if(T[p]&&T[p].t==="i"&&T[p+1]&&T[p+1].v===":="){const nm=T[p].l;p+=2;A.push({named:nm,e:or()})}else A.push(or());
      if(isOp(",")){p++;if(isOp(")"))A.push(null);continue}break}
    if(!isOp(")"))throw new VErr("compile","Parenthèse fermante « ) » manquante",n);p++;return A};
  const chain=()=>{const t=T[p++];if(!t||t.t!=="i")throw new VErr("compile",`Erreur de syntaxe près de « ${t?t.v:""} »`,n);
    let node;if(isOp("(")){p++;node={k:"call",f:t.l,fn:t.v,args:argl()}}else node={k:"var",v:t.v,l:t.l};
    while(isOp(".")){p++;const pr=T[p++];if(!pr||pr.t!=="i")throw new VErr("compile","Nom de propriété attendu après le point",n);let ar=null;if(isOp("(")){p++;ar=argl()}node={k:"mem",o:node,p:pr.v,pl:pr.l,args:ar}}
    return node};
  const or=()=>{let l=and();while(isKw("or")){p++;l={k:"bin",op:"or",l,r:and()}}return l};
  const and=()=>{let l=not();while(isKw("and")){p++;l={k:"bin",op:"and",l,r:not()}}return l};
  const not=()=>{if(isKw("not")){p++;return{k:"not",e:not()}}return cmp()};
  const cmp=()=>{let l=cat();while(T[p]&&T[p].t==="o"&&["=","<>","<",">","<=",">="].includes(T[p].v)){const op=T[p++].v;l={k:"bin",op,l,r:cat()}}return l};
  const cat=()=>{let l=add();while(isOp("&")){p++;l={k:"bin",op:"&",l,r:add()}}return l};
  const add=()=>{let l=mul();while(isOp("+")||isOp("-")){const op=T[p++].v;l={k:"bin",op,l,r:mul()}}return l};
  const mul=()=>{let l=un();while(isOp("*")||isOp("/")||isOp("\\")||isKw("mod")){const op=T[p].t==="o"?T[p].v:"mod";p++;l={k:"bin",op,l,r:un()}}return l};
  const un=()=>{if(isOp("-")){p++;return{k:"neg",e:un()}}if(isOp("+")){p++;return un()}return pw()};
  const pw=()=>{let l=prim();while(isOp("^")){p++;l={k:"bin",op:"^",l,r:un()}}return l};
  const prim=()=>{const t=T[p];if(!t)throw new VErr("compile","Expression incomplète",n);
    if(t.t==="n"||t.t==="s"){p++;return{k:"lit",v:t.v}}
    if(t.t==="o"&&t.v==="("){p++;const e=or();if(!isOp(")"))throw new VErr("compile","Parenthèse fermante « ) » manquante",n);p++;return e}
    if(t.t==="i"){if(t.l==="true"){p++;return{k:"lit",v:true}}if(t.l==="false"){p++;return{k:"lit",v:false}}
      if(t.l in CONSTS&&!(T[p+1]&&T[p+1].v===".")){p++;return{k:"lit",v:CONSTS[t.l]}}
      if(t.l==="nothing"){p++;return{k:"lit",v:null}}if(["then","else","as","dim","if","end","to","step","next","loop"].includes(t.l))throw new VErr("compile",`« ${t.v} » inattendu dans une expression`,n);
      return chain()}
    throw new VErr("compile",`Erreur de syntaxe près de « ${t.v} »`,n)};
  return{or,chain,get p(){return p}}}
function parseExpr(T,n){if(!T.length)throw new VErr("compile","Expression attendue",n);const P=mkP(T,n);const e=P.or();if(P.p<T.length)throw new VErr("compile",`Erreur de syntaxe près de « ${T[P.p].v} »`,n);return e}
const isNumStr=s=>typeof s==="string"&&/^\s*[+-]?(\d+([.,]\d*)?|[.,]\d+)\s*$/.test(s);
function toNum(v,n){if(typeof v==="number")return v;if(typeof v==="boolean")return v?-1:0;if(v===undefined)return 0;if(isNumStr(v))return parseFloat(v.replace(",","."));throw new VErr("run",`Incompatibilité de type : « ${v} » n'est pas un nombre`,n,13)}
function toStr(v){if(v===undefined||v===null)return"";if(typeof v==="boolean")return v?"Vrai":"Faux";if(typeof v==="number")return String(+v.toFixed(10)).replace(".",",");if(v&&v.xl)return"";return String(v)}
function toBool(v,n){if(typeof v==="boolean")return v;if(typeof v==="number")return v!==0;if(v===undefined)return false;const s=String(v).trim().toLowerCase();if(s==="vrai"||s==="true")return true;if(s==="faux"||s==="false")return false;if(isNumStr(v))return toNum(v,n)!==0;throw new VErr("run",`Incompatibilité de type : « ${v} » n'est ni Vrai ni Faux`,n,13)}
function defVal(t){return t==="string"?"":t==="boolean"?false:["integer","long","double","single","currency","byte"].includes(t)?0:undefined}
const bround=x=>{const r=Math.round(x);return Math.abs(x%1)===0.5&&r%2!==0?r-1:r};
function coerce(t,v,n){switch(t){case"string":return toStr(v);case"boolean":return toBool(v,n);
  case"integer":case"long":case"byte":{const x=bround(toNum(v,n));const lim=t==="integer"?[-32768,32767]:t==="byte"?[0,255]:[-2147483648,2147483647];if(x<lim[0]||x>lim[1])throw new VErr("run",`Dépassement de capacité : ${x} est trop grand pour le type ${t==="integer"?"Integer":t==="byte"?"Byte":"Long"}`,n,6);return x}
  case"double":case"single":case"currency":return toNum(v,n);default:return v}}
function cmpv(a,b,op,n){if(a===undefined)a=typeof b==="number"?0:"";if(b===undefined)b=typeof a==="number"?0:"";if(typeof a==="boolean")a=a?-1:0;if(typeof b==="boolean")b=b?-1:0;
  let x=a,y=b;if(typeof a==="number"||typeof b==="number"){const na=typeof a==="number"||isNumStr(a),nb=typeof b==="number"||isNumStr(b);
    if(na&&nb){x=toNum(a,n);y=toNum(b,n)}else{const lt=typeof a==="number";switch(op){case"=":return false;case"<>":return true;case"<":case"<=":return lt;default:return!lt}}}
  switch(op){case"=":return x===y;case"<>":return x!==y;case"<":return x<y;case">":return x>y;case"<=":return x<=y;case">=":return x>=y}}
const BUILTIN=["ucase","lcase","len","trim","isnumeric","isempty","isdate","val","left","right","mid","instr","cstr","cint","clng","cdbl","csng","cbool","int","fix","abs","round","sqr","sin","cos","tan","atn","exp","log","sgn","rnd","iif","str","chr","asc","space","replace","rgb","format","msgbox","inputbox","lbound","ubound","isarray","isobject","ltrim","rtrim","strreverse"];
const DIV0=n=>new VErr("run","Division par zéro",n,11);
class VRun{constructor(M,host){this.M=M;this.h=host;this.g=new Map();this.depth=0;
    for(const d of M.globals){if(this.g.has(d.l))throw new VErr("compile",`Déclaration en double : ${d.name}`,d.n);this.g.set(d.l,this.mkCell(d,null))}}
  mkCell(d,fr){const c={...d,val:defVal(d.type)};
    if(d.dims)c.val=d.dims.length?this.mkArr(d.dims.map(x=>[Math.round(toNum(this.cv(x.lo,fr,d.n),d.n)),Math.round(toNum(this.cv(x.hi,fr,d.n),d.n))]),d.type,d.n):{arr:true,dyn:true,type:d.type,b:[],data:[]};
    if(d.init!==undefined)c.val=this.cv(d.init,fr,d.n);return c}
  cv(e,fr,n){switch(e.k){case"lit":return e.v;case"neg":return -toNum(this.cv(e.e,fr,n),n);
    case"bin":{const a=this.cv(e.l,fr,n),b=this.cv(e.r,fr,n);switch(e.op){case"+":return typeof a==="string"&&typeof b==="string"?a+b:toNum(a,n)+toNum(b,n);case"-":return toNum(a,n)-toNum(b,n);case"*":return toNum(a,n)*toNum(b,n);case"/":return toNum(a,n)/toNum(b,n);case"&":return toStr(a)+toStr(b);case"^":return Math.pow(toNum(a,n),toNum(b,n))}break}
    case"var":{const c=(fr&&fr.loc.get(e.l))||this.g.get(e.l);if(c&&c.konst)return c.val;if(e.l in CONSTS)return CONSTS[e.l];break}}
    throw new VErr("compile","Valeur constante attendue ici (pour une taille qui dépend d'une variable, utilise ReDim)",n)}
  mkArr(B,type,n){let size=1;for(const [lo,hi] of B){if(hi<lo)throw new VErr("run","Taille de tableau impossible : la borne haute est plus petite que la borne basse",n,9);size*=hi-lo+1}if(size>200000)throw new VErr("run","Tableau trop grand pour ce simulateur",n,7);return{arr:true,type,b:B,data:new Array(size).fill(defVal(type))}}
  aidx(a,idx,nm,n){if(!a.b.length)throw new VErr("run",`L'indice n'appartient pas à la sélection : le tableau ${nm} n'a pas encore de taille (ReDim ${nm}(…))`,n,9);
    if(idx.length!==a.b.length)throw new VErr("run",`L'indice n'appartient pas à la sélection : ${nm} attend ${a.b.length} indice${a.b.length>1?"s":""}`,n,9);
    let k=0,m=1;for(let d=a.b.length-1;d>=0;d--){const [lo,hi]=a.b[d];const i=idx[d];if(i<lo||i>hi)throw new VErr("run",`L'indice n'appartient pas à la sélection : ${nm}(${idx.join(", ")}) sort des bornes (${a.b.map(b=>b[0]+" To "+b[1]).join(", ")})`,n,9);k+=(i-lo)*m;m*=hi-lo+1}return k}
  has(name){return!!this.M.procs[name.toLowerCase()]}
  async call(name){const p=this.M.procs[name.toLowerCase()];if(!p)return false;await this.invoke(p,[],null,p.line);return true}
  async invoke(p,args,cfr,n){if(++this.depth>60){this.depth=0;throw new VErr("run","Espace pile insuffisant : une procédure ou un événement se rappelle en boucle",p.line,28)}
    const fr={loc:new Map(),proc:p};
    try{
      if(args.length>p.params.length)throw new VErr("compile",`Nombre d'arguments incorrect : ${p.name} attend ${p.params.length} argument${p.params.length>1?"s":""}`,n);
      for(let i=0;i<p.params.length;i++){const pa=p.params[i];const a=args[i];
        if(a===null||a===undefined){if(!pa.opt)throw new VErr("compile",`Argument non facultatif : il manque ${pa.name} dans l'appel de ${p.name}`,n);fr.loc.set(pa.l,{...pa,val:pa.def?await this.ev(pa.def,fr,n):defVal(pa.type)});continue}
        if(a.named)throw new VErr("compile","Les arguments nommés (:=) ne sont pas gérés pour tes procédures",n);
        if(!pa.byval&&a.k==="var"&&cfr&&this.isDecl(a.l,cfr)){fr.loc.set(pa.l,cfr.loc.get(a.l)||this.g.get(a.l));continue}
        let v=await this.ev(a,cfr||fr,n);
        if(OBJT.includes(pa.type)){if(!(v&&v.xl))throw new VErr("run",`Incompatibilité de type : le paramètre ${pa.name} attend un objet (un contrôle, une cellule…)`,n,13)}
        else if(v&&v.arr){if(!pa.arr&&pa.type!=="variant")throw new VErr("run",`Incompatibilité de type : ${pa.name} n'est pas un tableau`,n,13)}
        else if(!(v&&v.xl&&pa.type==="variant"))v=coerce(pa.type,this.dv(v,n),n);
        fr.loc.set(pa.l,{...pa,val:v})}
      if(p.fn)fr.loc.set(p.name.toLowerCase(),{name:p.name,l:p.name.toLowerCase(),type:p.rtype,val:defVal(p.rtype),ret:true});
      await this.block(p.body,fr);
    }catch(e){if(!(e&&e.sig==="exit"))throw e}finally{this.depth=Math.max(0,this.depth-1)}
    return p.fn?fr.loc.get(p.name.toLowerCase()).val:undefined}
  async block(nodes,fr){for(const s of nodes)await this.stmt(s,fr)}
  dv(v,n){if(v&&v.xl){if(v.xl==="range"&&this.h.xl)return this.h.xl.get(v,"value",[],n);
      if(v.xl==="ctl"){const dp=this.h.defProp?this.h.defProp(v.name):"Value";return this.h.get(v.name,dp,n)}
      throw new VErr("run","Incompatibilité de type : un objet (feuille, collection) ne peut pas être utilisé comme une valeur",n,13)}
    if(v&&v.arr)throw new VErr("run","Incompatibilité de type : un tableau entier ne peut pas servir de valeur (précise l'indice, par exemple T(1))",n,13);return v}
  isDecl(l,fr){return fr.loc.has(l)||this.g.has(l)}
  async obj(node,fr,n){const v=await this.ev(node,fr,n);if(v&&v.xl)return v;
    throw new VErr("run",`Objet requis : ${node.k==="var"?node.v+" est une variable, pas un objet":"cette expression n'est pas un objet"}`,n,424)}
  async evArgs(args,fr,n){const out=[];for(const a of args||[]){if(a===null){out.push(undefined);continue}if(a.named){out.push({named:a.named,v:await this.ev(a.e,fr,n)});continue}out.push(await this.ev(a,fr,n))}return out}
  async ctlCall(name,p,A,n){const pl=p.toLowerCase();if(["setfocus","repaint"].includes(pl))return;if(pl==="hide")throw{sig:"end"};
    if(this.h.callObj){const r=await this.h.callObj(name,p,A.map(x=>x&&x.named?x.v:this.dv(x,n)),n);if(r!==false)return}
    throw new VErr("compile",`« = » attendu : pour modifier une propriété, écris ${name}.${p} = valeur`,n)}
  async stmt(s,fr){const n=s.n;if(this.h.step)await this.h.step(n);switch(s.k){
    case"dim":for(const d of s.vars){if(fr.loc.has(d.l)&&!fr.loc.get(d.l).ret)throw new VErr("compile",`Déclaration en double : ${d.name} est déjà déclarée`,n);fr.loc.set(d.l,this.mkCell(d,fr))}return;
    case"redim":for(const d of s.vars){const c=this.lookup(d.l,d.name,fr,n);if(!d.dims||!d.dims.length)throw new VErr("compile",`ReDim : précise la taille, par exemple ReDim ${d.name}(1 To n)`,n);
      const B=[];for(const x of d.dims)B.push([Math.round(toNum(this.dv(await this.ev(x.lo,fr,n),n),n)),Math.round(toNum(this.dv(await this.ev(x.hi,fr,n),n),n))]);
      const old=c.val;const na=this.mkArr(B,d.type!=="variant"?d.type:(old&&old.type)||"variant",n);if(s.preserve&&old&&old.arr)for(let k=0;k<Math.min(old.data.length,na.data.length);k++)na.data[k]=old.data[k];c.val=na}return;
    case"set":{if(this.h.isObj(s.l)&&!this.isDecl(s.l,fr))throw new VErr("compile",`${s.v} est un objet : précise la propriété, par exemple ${s.v}.Caption = …`,n);const c=this.lookup(s.l,s.v,fr,n);
      if(c.konst)throw new VErr("compile",`${s.v} est une constante (Const) : impossible de changer sa valeur`,n);
      if(c.val&&c.val.arr)throw new VErr("compile",`${s.v} est un tableau : précise l'indice, par exemple ${s.v}(1) = …`,n);
      let v=await this.ev(s.e,fr,n);
      if(v&&v.xl){if(OBJT.includes(c.type))throw new VErr("run",`Variable objet non définie : pour ranger un objet dans ${s.v}, écris Set ${s.v} = …`,n,91);v=this.dv(v,n)}
      if(v&&v.arr){if(c.type==="variant"){c.val=v;return}throw new VErr("run","Incompatibilité de type : on ne range pas un tableau entier dans une variable simple",n,13)}
      c.val=coerce(c.type,v,n);return}
    case"setobj":{const c=this.lookup(s.l,s.v,fr,n);const v=await this.ev(s.e,fr,n);if(!(v&&v.xl)&&v!==null)throw new VErr("run","Objet requis : Set sert seulement à ranger un objet (une cellule, une plage, une feuille, un contrôle)",n,424);
      if(!OBJT.includes(c.type)&&c.type!=="variant")throw new VErr("compile",`Incompatibilité de type : ${s.v} est déclarée As ${c.type}, il faudrait As Range (ou As Object)`,n);c.val=v;return}
    case"seta":{const c=this.isDecl(s.l,fr)?(fr.loc.get(s.l)||this.g.get(s.l)):null;
      if(c&&c.val&&c.val.arr){const idx=[];for(const a of s.args)idx.push(Math.round(toNum(this.dv(await this.ev(a,fr,n),n),n)));const v=this.dv(await this.ev(s.e,fr,n),n);const k=this.aidx(c.val,idx,s.v,n);c.val.data[k]=coerce(c.val.type,v,n);return}
      throw new VErr("compile",`${s.v}(…) = … : ${s.v} n'est pas un tableau déclaré (Dim ${s.v}(1 To 10) As …)`,n)}
    case"setm":{if(s.o.k==="var"&&this.h.isObj(s.o.l)&&!this.isDecl(s.o.l,fr)){if(s.args)throw new VErr("run",`Propriété ou méthode non gérée par cet objet : ${s.o.v}.${s.p}(…)`,n,438);const v=this.dv(await this.ev(s.e,fr,n),n);await this.h.set(s.o.v,s.p,v,n);return}
      if(s.o.k==="var"&&s.o.l==="application"&&!this.isDecl("application",fr))return;
      if(s.o.k==="var"&&!this.isDecl(s.o.l,fr)&&!(this.h.xl&&XLV.includes(s.o.l)))this.chkObj(s.o.l,s.o.v,fr,n);
      const ob=await this.obj(s.o,fr,n);const A=await this.evArgs(s.args,fr,n);let v=await this.ev(s.e,fr,n);
      if(ob.xl==="ctl"){await this.h.set(ob.name,s.p,this.dv(v,n),n);return}
      v=this.dv(v,n);if(!this.h.xl)throw new VErr("run","Objet requis : pas de classeur Excel dans cet exercice",n,424);await this.h.xl.set(ob,s.pl,A,v,n);return}
    case"callm":{if(s.o.k==="var"&&s.o.l==="debug"&&!this.isDecl("debug",fr)){if(s.pl!=="print")throw new VErr("run",`Debug.${s.p} n'est pas géré ici (utilise Debug.Print)`,n,438);const A=[];for(const a of s.args||[])A.push(a&&!a.named?toStr(this.dv(await this.ev(a,fr,n),n)):"");if(this.h.print)this.h.print(A.join("  "));return}
      if(s.o.k==="var"&&s.o.l==="application"&&!this.isDecl("application",fr))return;
      if(s.o.k==="var"&&this.h.isObj(s.o.l)&&!this.isDecl(s.o.l,fr))return this.ctlCall(s.o.v,s.p,await this.evArgs(s.args,fr,n),n);
      if(s.o.k==="var"&&!this.isDecl(s.o.l,fr)&&!(this.h.xl&&XLV.includes(s.o.l)))this.chkObj(s.o.l,s.o.v,fr,n);
      const ob=await this.obj(s.o,fr,n);const A=await this.evArgs(s.args,fr,n);if(ob.xl==="ctl")return this.ctlCall(ob.name,s.p,A,n);
      if(!this.h.xl)throw new VErr("run","Objet requis : pas de classeur Excel dans cet exercice",n,424);await this.h.xl.call(ob,s.pl,A,n);return}
    case"if":for(const b of s.br){if(toBool(this.dv(await this.ev(b.c,fr,n),n),n)){await this.block(b.b,fr);return}}if(s.els)await this.block(s.els,fr);return;
    case"for":{const c=this.lookup(s.l,s.v,fr,n);const a=toNum(this.dv(await this.ev(s.a,fr,n),n),n),b=toNum(this.dv(await this.ev(s.b,fr,n),n),n),st=s.s?toNum(this.dv(await this.ev(s.s,fr,n),n),n):1;
      if(st===0)throw new VErr("run","Step 0 : la boucle ne finirait jamais",n,5);c.val=coerce(c.type,a,n);let g=0;
      while(st>0?toNum(c.val,n)<=b:toNum(c.val,n)>=b){try{await this.block(s.body,fr)}catch(e){if(e&&e.sig==="exitfor")return;throw e}if(++g>100000)throw new VErr("run","Boucle trop longue (plus de 100 000 tours) : boucle infinie ?",n,0);c.val=coerce(c.type,toNum(c.val,n)+st,n);if(this.h.step)await this.h.step(n)}return}
    case"do":{let g=0;while(true){if(s.pre){const c=toBool(this.dv(await this.ev(s.pre.c,fr,n),n),n);if(s.pre.until?c:!c)break}
        try{await this.block(s.body,fr)}catch(e){if(e&&e.sig==="exitdo")return;throw e}if(this.h.step)await this.h.step(s.n2);
        if(s.post){const c=toBool(this.dv(await this.ev(s.post.c,fr,s.n2),s.n2),s.n2);if(s.post.until?c:!c)break}
        if(++g>100000)throw new VErr("run","Boucle trop longue (plus de 100 000 tours) : la condition ne change jamais ?",n,0);if(this.h.step&&s.pre)await this.h.step(n)}return}
    case"with":{const o=await this.ev(s.e,fr,n);if(!(o&&o.xl))throw new VErr("run","Objet requis : With doit être suivi d'un objet (une feuille, une plage, un contrôle)",n,424);
      const key="__w"+s.d;const prev=fr.loc.get(key);fr.loc.set(key,{name:"With",l:key,type:"object",val:o});try{await this.block(s.body,fr)}finally{if(prev)fr.loc.set(key,prev);else fr.loc.delete(key)}return}
    case"select":{const v=this.dv(await this.ev(s.e,fr,n),n);for(const c of s.cases){for(const cd of c.conds){let hit;
        if(cd.lo){const lo=this.dv(await this.ev(cd.lo,fr,n),n),hi=this.dv(await this.ev(cd.hi,fr,n),n);hit=cmpv(v,lo,">=",n)&&cmpv(v,hi,"<=",n)}else hit=cmpv(v,this.dv(await this.ev(cd.e,fr,n),n),cd.op,n);
        if(hit){await this.block(c.b,fr);return}}}if(s.els)await this.block(s.els,fr);return}
    case"msg":{const a=[];for(const x of s.args)a.push(x&&!x.named?this.dv(await this.ev(x,fr,n),n):undefined);await this.h.msg(toStr(a[0]),a[1]===undefined?0:toNum(a[1],n),a[2]===undefined?"":toStr(a[2]));return}
    case"end":throw{sig:"end"};
    case"exit":throw{sig:"exit"};
    case"exitfor":throw{sig:"exitfor"};
    case"exitdo":throw{sig:"exitdo"};
    case"call":{const p=this.M.procs[s.v.toLowerCase()];if(p){await this.invoke(p,s.args||[],fr,n);return}
      const l=s.v.toLowerCase();if(["randomize","beep","doevents"].includes(l))return;
      if(this.isDecl(l,fr))throw new VErr("compile",`${s.v} est une variable : pour lui donner une valeur, écris ${s.v} = …`,n);
      if(this.h.isObj(l))throw new VErr("compile",`${s.v} est un objet : précise la propriété ou la méthode (${s.v}.Visible = True…)`,n);
      if(BUILTIN.includes(l)){if(l==="inputbox"){const A=[];for(const x of s.args||[])A.push(x?this.dv(await this.ev(x,fr,n),n):undefined);await this.fn({f:l,fn:s.v},A,n);return}throw new VErr("compile",`${s.v} renvoie une valeur : range-la dans une variable (x = ${s.v}(…))`,n)}
      throw new VErr("compile",`Sub ou Function non définie : ${s.v}`,n)}}}
  chkObj(l,name,fr,n){if(this.h.isObj(l))return;if(fr.loc.has(l)||this.g.has(l))throw new VErr("run",`Objet requis : ${name} est une variable, pas un objet du formulaire`,n,424);
    if(this.M.explicit)throw new VErr("compile",`Variable non définie : ${name} (aucun objet ne porte ce nom : vérifie la propriété (Name))`,n);throw new VErr("run",`Objet requis : aucun objet ne s'appelle ${name}`,n,424)}
  lookup(l,name,fr,n){if(fr.loc.has(l))return fr.loc.get(l);if(this.g.has(l))return this.g.get(l);
    if(this.h.isObj(l))throw new VErr("compile",`${name} est un objet : précise la propriété (par exemple ${name}.Text)`,n);
    if(this.M.explicit)throw new VErr("compile",`Variable non définie : ${name}`,n);const c={name,l,type:"variant",val:undefined};fr.loc.set(l,c);return c}
  async ev(e,fr,n){switch(e.k){case"lit":return e.v;
    case"var":{if(this.isDecl(e.l,fr))return this.lookup(e.l,e.v,fr,n).val;
      const p=this.M.procs[e.l];if(p&&p.fn)return this.invoke(p,[],fr,n);
      if(this.h.isObj(e.l))return{xl:"ctl",name:e.v};
      if(this.h.xl&&XLV.includes(e.l))return this.h.xl.glob(e.l,[],n);
      if(e.l==="rnd")return this.h.rnd?this.h.rnd():Math.random();
      if(p&&!p.fn)throw new VErr("compile",`${p.name} est une Sub : elle ne renvoie pas de valeur (il faudrait une Function)`,n);
      return this.lookup(e.l,e.v,fr,n).val}
    case"mem":{if(e.o.k==="var"&&this.h.isObj(e.o.l)&&!this.isDecl(e.o.l,fr)){if(e.pl==="controls"&&e.args&&e.args.length){const a=await this.evArgs(e.args,fr,n);return{xl:"ctl",name:toStr(this.dv(a[0],n))}}if(e.args)throw new VErr("run",`Propriété ou méthode non gérée par cet objet : ${e.o.v}.${e.p}(…)`,n,438);return this.h.get(e.o.v,e.p,n)}
      if(e.o.k==="var"&&e.o.l==="application"&&!this.isDecl("application",fr))throw new VErr("run",`Application.${e.p} n'est pas géré dans ce simulateur`,n,438);
      if(e.o.k==="var"&&!this.isDecl(e.o.l,fr)&&!(this.h.xl&&XLV.includes(e.o.l)))this.chkObj(e.o.l,e.o.v,fr,n);
      const ob=await this.obj(e.o,fr,n);if(ob.xl==="ctl"){if(e.pl==="controls"&&e.args&&e.args.length){const a=await this.evArgs(e.args,fr,n);return{xl:"ctl",name:toStr(this.dv(a[0],n))}}return this.h.get(ob.name,e.p,n)}
      if(!this.h.xl)throw new VErr("run","Objet requis",n,424);return this.h.xl.get(ob,e.pl,await this.evArgs(e.args,fr,n),n)}
    case"neg":return -toNum(this.dv(await this.ev(e.e,fr,n),n),n);
    case"not":return!toBool(this.dv(await this.ev(e.e,fr,n),n),n);
    case"bin":{const a=this.dv(await this.ev(e.l,fr,n),n),b=this.dv(await this.ev(e.r,fr,n),n);switch(e.op){
      case"&":return toStr(a)+toStr(b);case"+":if(typeof a==="string"&&typeof b==="string")return a+b;return toNum(a,n)+toNum(b,n);
      case"-":return toNum(a,n)-toNum(b,n);case"*":return toNum(a,n)*toNum(b,n);
      case"/":{const dv=toNum(b,n);if(dv===0)throw DIV0(n);return toNum(a,n)/dv}
      case"\\":{const d=bround(toNum(b,n));if(d===0)throw DIV0(n);return Math.trunc(bround(toNum(a,n))/d)}
      case"mod":{const d=bround(toNum(b,n));if(d===0)throw DIV0(n);return bround(toNum(a,n))%d}
      case"^":return Math.pow(toNum(a,n),toNum(b,n));
      case"and":return toBool(a,n)&&toBool(b,n);case"or":return toBool(a,n)||toBool(b,n);default:return cmpv(a,b,e.op,n)}}
    case"call":{const l=e.f;
      if(this.isDecl(l,fr)){const c=fr.loc.get(l)||this.g.get(l);if(c.val&&c.val.arr){const idx=[];for(const a of e.args)idx.push(Math.round(toNum(this.dv(await this.ev(a,fr,n),n),n)));return c.val.data[this.aidx(c.val,idx,e.fn,n)]}
        if(!(this.M.procs[l]&&this.M.procs[l].fn))throw new VErr("compile",`${e.fn} n'est pas un tableau : on ne peut pas écrire ${e.fn}(…)`,n)}
      const p=this.M.procs[l];if(p){if(!p.fn)throw new VErr("compile",`${p.name} est une Sub : elle ne renvoie pas de valeur (il faudrait une Function)`,n);return this.invoke(p,e.args,fr,n)}
      if(l==="controls"&&e.args.length){const a=this.dv(await this.ev(e.args[0],fr,n),n);return{xl:"ctl",name:toStr(a)}}
      if(this.h.xl&&XLF.includes(l))return this.h.xl.glob(l,await this.evArgs(e.args,fr,n),n);
      if(l==="lbound"||l==="ubound"){const a=await this.ev(e.args[0],fr,n);if(!(a&&a.arr))throw new VErr("run","Incompatibilité de type : LBound et UBound attendent un tableau",n,13);const d=e.args[1]?Math.round(toNum(this.dv(await this.ev(e.args[1],fr,n),n),n)):1;const b=a.b[d-1];if(!b)throw new VErr("run","L'indice n'appartient pas à la sélection",n,9);return l==="lbound"?b[0]:b[1]}
      if(l==="isarray"){const a=await this.ev(e.args[0],fr,n);return!!(a&&a.arr)}
      if(l==="isobject"){const a=await this.ev(e.args[0],fr,n);return!!(a&&a.xl)}
      const A=[];for(const x of e.args)A.push(x?this.dv(await this.ev(x.named?x.e:x,fr,n),n):undefined);return this.fn(e,A,n)}}}
  async fn(e,A,n){const s=()=>toStr(A[0]),N=k=>toNum(A[k],n);switch(e.f){
    case"ucase":return s().toUpperCase();case"lcase":return s().toLowerCase();case"len":return s().length;case"trim":return s().trim();case"ltrim":return s().replace(/^\s+/,"");case"rtrim":return s().replace(/\s+$/,"");
    case"isnumeric":return typeof A[0]==="number"||isNumStr(A[0]);case"isempty":return A[0]===undefined||A[0]===null;
    case"isdate":{const m=s().trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/);if(!m)return false;const d=+m[1],mo=+m[2],y=+m[3]<100?2000+ +m[3]:+m[3];const D=new Date(y,mo-1,d);return D.getMonth()===mo-1&&D.getDate()===d}
    case"val":{const m=s().trim().replace(/\s/g,"").match(/^[+-]?\d*\.?\d*(e[+-]?\d+)?/i);return parseFloat(m&&m[0])||0}
    case"left":return s().slice(0,N(1));case"right":{const k=N(1);return k?s().slice(-k):""}
    case"mid":{const st=N(1)-1;return A[2]===undefined?s().slice(st):s().substr(st,N(2))}
    case"instr":{if(typeof A[0]==="number"&&A.length>=3){const st=A[0]-1;const i=toStr(A[1]).indexOf(toStr(A[2]),st);return i+1}const i=s().indexOf(toStr(A[1]));return i+1}
    case"replace":return s().split(toStr(A[1])).join(toStr(A[2]));case"strreverse":return s().split("").reverse().join("");
    case"space":return" ".repeat(Math.max(0,N(0)));case"chr":return String.fromCharCode(N(0));case"asc":return s().charCodeAt(0)||0;
    case"cstr":return s();case"str":{const x=N(0);return(x>=0?" ":"")+toStr(x)}
    case"cint":return coerce("integer",A[0],n);case"clng":return coerce("long",A[0],n);case"cdbl":case"csng":return toNum(A[0],n);case"cbool":return toBool(A[0],n);
    case"int":return Math.floor(N(0));case"fix":return Math.trunc(N(0));case"abs":return Math.abs(N(0));case"sgn":return Math.sign(N(0));
    case"sqr":{const x=N(0);if(x<0)throw new VErr("run","Argument ou appel de procédure incorrect : Sqr d'un nombre négatif",n,5);return Math.sqrt(x)}
    case"sin":return Math.sin(N(0));case"cos":return Math.cos(N(0));case"tan":return Math.tan(N(0));case"atn":return Math.atan(N(0));case"exp":return Math.exp(N(0));
    case"log":{const x=N(0);if(x<=0)throw new VErr("run","Argument ou appel de procédure incorrect : Log d'un nombre négatif ou nul",n,5);return Math.log(x)}
    case"rnd":return this.h.rnd?this.h.rnd():Math.random();
    case"iif":return toBool(A[0],n)?A[1]:A[2];
    case"rgb":return Math.round(N(0))+256*Math.round(N(1))+65536*Math.round(N(2));
    case"round":{const d=A[1]===undefined?0:N(1);const f=10**d;return bround(+(N(0)*f).toFixed(8))/f}
    case"format":{const x=A[0],f=toStr(A[1]);if(typeof x!=="number"&&!isNumStr(x))return toStr(x);const v=toNum(x,n);
      if(/^(fixed|standard)$/i.test(f))return v.toFixed(2).replace(".",",");if(/%$/.test(f)){const m=f.match(/\.(0+)/);return(v*100).toFixed(m?m[1].length:0).replace(".",",")+" %"}
      const m=f.match(/0(?:[.,](0+))?/);if(m)return v.toFixed(m[1]?m[1].length:0).replace(".",",");return toStr(v)}
    case"msgbox":return this.h.msg(toStr(A[0]),A[1]===undefined?0:N(1),A[2]===undefined?"":toStr(A[2]));
    case"inputbox":if(this.h.input)return this.h.input(toStr(A[0]),A[1]===undefined?"":toStr(A[1]),A[2]===undefined?"":toStr(A[2]));break}
    if(["range","cells","worksheets","sheets"].includes(e.f))throw new VErr("run",`${e.fn}(…) : pas de classeur Excel dans cet exercice`,n,0);
    throw new VErr("compile",`Sub ou Function non définie : ${e.fn}`,n)}}
/* ---------- modèle Excel ---------- */
const XMR=1048576,XMC=16384;
const colN=s=>{let n=0;for(const ch of String(s).toUpperCase())n=n*26+ch.charCodeAt(0)-64;return n};
const colL=n=>{let s="";while(n>0){const m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=Math.floor((n-1)/26)}return s};
const fmtX=v=>v===undefined||v===null?"":v&&v.err?v.err:typeof v==="boolean"?(v?"VRAI":"FAUX"):typeof v==="number"?toStr(v):String(v);
class XBook{constructor(data,active){this.sh={};this.order=[];this.st=new Map();this.fx=null;data=data||{};if(!Object.keys(data).length)data={Feuil1:{}};
    for(const [name,cells] of Object.entries(data)){this.sh[name]=new Map();this.order.push(name);for(const [ad,v] of Object.entries(cells)){const m=ad.match(/^([A-Z]+)(\d+)$/);this.sh[name].set(+m[2]+","+colN(m[1]),v)}}
    this.active=active&&this.sh[active]?active:this.order[0];this.sel={sh:this.active,r1:1,c1:1,r2:1,c2:1};this.changed=new Set();this.onview=null}
  g(sh,r,c){const v=this.sh[sh].get(r+","+c);if(typeof v==="string"&&v.charAt(0)==="="&&this.fx)return this.fx(sh,r,c,v);return v}
  raw(sh,r,c){return this.sh[sh].get(r+","+c)}
  style(sh,r,c){return this.st.get(sh+"!"+r+","+c)}
  s(sh,r,c,v,mark=true){this.v=(this.v||0)+1;const k=r+","+c;if(v===undefined||v==="")this.sh[sh].delete(k);else this.sh[sh].set(k,v);if(mark)this.changed.add(sh+"!"+k)}
  empty(sh,r,c){const v=this.g(sh,r,c);return v===undefined||v===""}
  rng(sh,r1,c1,r2,c2){return{xl:"range",sh,r1:Math.min(r1,r2),c1:Math.min(c1,c2),r2:Math.max(r1,r2),c2:Math.max(c1,c2)}}
  dvx(v){return v&&v.xl==="range"?this.g(v.sh,v.r1,v.c1):v}
  pos(A){return(A||[]).filter(a=>!(a&&a.named))}
  parse(sh,a,n){const s=String(a).replace(/\$/g,"").trim().toUpperCase();const m=s.match(/^([A-Z]{1,3})(\d+)(?::([A-Z]{1,3})(\d+))?$/);
    if(!m)throw new VErr("run",`La méthode Range a échoué : « ${a} » n'est pas une adresse valide (exemples : "A1", "B2:D5")`,n,1004);
    const r1=+m[2],c1=colN(m[1]),r2=m[3]?+m[4]:r1,c2=m[3]?colN(m[3]):c1;if(r1<1||r2<1||r1>XMR||r2>XMR||c1>XMC||c2>XMC)throw new VErr("run",`La méthode Range a échoué : « ${a} » sort de la feuille`,n,1004);return this.rng(sh,r1,c1,r2,c2)}
  cell(sh,r,c,n){r=this.dvx(r);c=this.dvx(c);r=Math.round(toNum(r,n));c=typeof c==="string"&&!isNumStr(c)?colN(c):Math.round(toNum(c,n));
    if(r<1||c<1||r>XMR||c>XMC)throw new VErr("run",`Cells(${r}, ${c}) n'existe pas : la ligne et la colonne commencent à 1`,n,1004);return this.rng(sh,r,c,r,c)}
  sheet(k,n){k=this.dvx(k);if(typeof k==="number"||isNumStr(k)){const i=Math.round(toNum(k,n));if(i<1||i>this.order.length)throw new VErr("run",`L'indice n'appartient pas à la sélection : il n'y a pas de feuille n°${i}`,n,9);return{xl:"sheet",sh:this.order[i-1]}}
    const nm=this.order.find(x=>x.toLowerCase()===String(k).toLowerCase());if(!nm)throw new VErr("run",`L'indice n'appartient pas à la sélection : aucune feuille ne s'appelle « ${k} » (feuilles : ${this.order.join(", ")})`,n,9);return{xl:"sheet",sh:nm}}
  rangeArgs(sh,A,n){const P=this.pos(A);const one=x=>x&&x.xl==="range"?x:this.parse(sh,toStr(x),n);
    if(P.length===1)return one(P[0]);if(P.length===2){const a=one(P[0]),b=one(P[1]);return this.rng(sh,Math.min(a.r1,b.r1),Math.min(a.c1,b.c1),Math.max(a.r2,b.r2),Math.max(a.c2,b.c2))}
    throw new VErr("compile",'Range attend une adresse : Range("A1") ou Range("A1:D7")',n)}
  cellsArgs(sh,A,n){const P=this.pos(A);if(!P.length)return this.rng(sh,1,1,XMR,XMC);if(P.length===2)return this.cell(sh,P[0],P[1],n);throw new VErr("compile","Cells attend deux nombres : Cells(ligne, colonne)",n)}
  line(sh,k,n,col){const i=Math.round(toNum(this.dvx(k),n));if(i<1)throw new VErr("run","Les numéros commencent à 1",n,1004);return col?this.rng(sh,1,i,XMR,i):this.rng(sh,i,1,i,XMC)}
  glob(f,A,n){const sh=this.active,P=this.pos(A);switch(f){case"range":return this.rangeArgs(sh,A,n);case"cells":return this.cellsArgs(sh,A,n);
    case"worksheets":case"sheets":return P.length?this.sheet(P[0],n):{xl:"sheets"};
    case"rows":return P.length?this.line(sh,P[0],n,false):{xl:"rows",base:this.rng(sh,1,1,XMR,XMC)};
    case"columns":return P.length?this.line(sh,P[0],n,true):{xl:"cols",base:this.rng(sh,1,1,XMR,XMC)};
    case"activesheet":return{xl:"sheet",sh}}}
  get(o,p,A,n){const P=this.pos(A);
    if(o.xl==="range")switch(p){
      case"value":case"value2":return this.g(o.sh,o.r1,o.c1);
      case"formula":case"formulalocal":{const v=this.raw(o.sh,o.r1,o.c1);return v===undefined?"":v}
      case"interior":case"font":return{xl:"fmt",kind:p,rng:o};
      case"text":return fmtX(this.g(o.sh,o.r1,o.c1));
      case"row":return o.r1;case"column":return o.c1;case"count":return(o.r2-o.r1+1)*(o.c2-o.c1+1);
      case"address":return"$"+colL(o.c1)+"$"+o.r1+(o.r2>o.r1||o.c2>o.c1?":$"+colL(o.c2)+"$"+o.r2:"");
      case"cells":{if(!P.length)return o;if(P.length===1){const k=Math.round(toNum(this.dvx(P[0]),n))-1,w=o.c2-o.c1+1,r=o.r1+Math.floor(k/w),c=o.c1+k%w;return this.rng(o.sh,r,c,r,c)}
        const c=this.cell(o.sh,P[0],P[1],n);return this.rng(o.sh,o.r1+c.r1-1,o.c1+c.c1-1,o.r1+c.r1-1,o.c1+c.c1-1)}
      case"rows":{if(!P.length)return{xl:"rows",base:o};const k=Math.round(toNum(this.dvx(P[0]),n));return this.rng(o.sh,o.r1+k-1,o.c1,o.r1+k-1,o.c2)}
      case"columns":{if(!P.length)return{xl:"cols",base:o};const k=Math.round(toNum(this.dvx(P[0]),n));return this.rng(o.sh,o.r1,o.c1+k-1,o.r2,o.c1+k-1)}
      case"offset":{const dr=P[0]===undefined?0:Math.round(toNum(this.dvx(P[0]),n)),dc=P[1]===undefined?0:Math.round(toNum(this.dvx(P[1]),n));if(o.r1+dr<1||o.c1+dc<1)throw new VErr("run","Offset sort de la feuille (ligne ou colonne < 1)",n,1004);return this.rng(o.sh,o.r1+dr,o.c1+dc,o.r2+dr,o.c2+dc)}
      case"end":return this.endX(o,Math.round(toNum(this.dvx(P[0]),n)),n);
      case"currentregion":return this.region(o);
      case"worksheet":case"parent":return{xl:"sheet",sh:o.sh}}
    if(o.xl==="sheet")switch(p){case"name":return o.sh;case"index":return this.order.indexOf(o.sh)+1;case"range":return this.rangeArgs(o.sh,A,n);case"cells":return this.cellsArgs(o.sh,A,n);
      case"rows":return P.length?this.line(o.sh,P[0],n,false):{xl:"rows",base:this.rng(o.sh,1,1,XMR,XMC)};case"columns":return P.length?this.line(o.sh,P[0],n,true):{xl:"cols",base:this.rng(o.sh,1,1,XMR,XMC)}}
    if(o.xl==="fmt"){const st=this.style(o.rng.sh,o.rng.r1,o.rng.c1)||{};if(p==="color")return o.kind==="interior"?(st.bg??16777215):(st.fg??0);if(p==="bold")return!!st.b;if(p==="colorindex")return st.ci??-4142;throw new VErr("run",`Propriété non gérée : ${o.kind==="interior"?"Interior":"Font"}.${p}`,n,438)}
    if(p==="count"){if(o.xl==="rows")return o.base.r2-o.base.r1+1;if(o.xl==="cols")return o.base.c2-o.base.c1+1;if(o.xl==="sheets")return this.order.length}
    if(["select","activate","clearcontents","clear","copy","delete"].includes(p)){this.call(o,p,A,n);return undefined}
    throw new VErr("run",`Propriété ou méthode non gérée par cet objet : ${this.nm(o)}.${p}`,n,438)}
  nm(o){return o.xl==="range"?"Range":o.xl==="sheet"?"Worksheet":o.xl==="rows"?"Rows":o.xl==="cols"?"Columns":"Worksheets"}
  set(o,p,A,v,n){
    if(o.xl==="fmt"){const CI={1:0,2:16777215,3:255,4:65280,5:16711680,6:65535,7:16711935,8:16776960,15:12632256,16:8421504,43:52377,44:52479,45:39423};
      for(let r=o.rng.r1;r<=o.rng.r2;r++)for(let c=o.rng.c1;c<=o.rng.c2;c++){const k=o.rng.sh+"!"+r+","+c;const st={...(this.st.get(k)||{})};
        if(p==="color"){const x=Math.round(toNum(v,n));if(o.kind==="interior"){if(x===-4142)delete st.bg;else st.bg=x}else st.fg=x}
        else if(p==="colorindex"){const x=Math.round(toNum(v,n));if(x===-4142||x===0){if(o.kind==="interior")delete st.bg;st.ci=-4142}else{if(!(x in CI))throw new VErr("run",`ColorIndex ${x} non géré ici (essaie 3 rouge, 4 vert, 5 bleu, 6 jaune)`,n,9);if(o.kind==="interior")st.bg=CI[x];else st.fg=CI[x];st.ci=x}}
        else if(p==="bold"&&o.kind==="font")st.b=toBool(v,n);
        else throw new VErr("run",`Propriété non gérée : ${o.kind==="interior"?"Interior":"Font"}.${p}`,n,438);
        this.st.set(k,st);this.changed.add(o.rng.sh+"!"+r+","+c)}return}
    if(o.xl==="range"&&["value","value2","formula","formulalocal"].includes(p)){const cnt=(o.r2-o.r1+1)*(o.c2-o.c1+1);if(cnt>20000)throw new VErr("run","Plage trop grande pour ce simulateur (plus de 20 000 cellules)",n,0);
      let x=v;if(typeof x==="string"&&isNumStr(x))x=parseFloat(x.replace(",","."));for(let r=o.r1;r<=o.r2;r++)for(let c=o.c1;c<=o.c2;c++)this.s(o.sh,r,c,x);return}
    if(o.xl==="range"&&["cells","rows","columns","offset"].includes(p))return this.set(this.get(o,p,A,n),"value",[],v,n);
    if(o.xl==="sheet"&&["range","cells"].includes(p))return this.set(this.get(o,p,A,n),"value",[],v,n);
    throw new VErr("run",`Impossible de modifier ${this.nm(o)}.${p} dans ce simulateur`,n,438)}
  call(o,p,A,n){const view=()=>{if(this.onview)this.onview()};
    if(o.xl==="range")switch(p){
      case"select":this.active=o.sh;this.sel={...o};view();return;
      case"activate":this.active=o.sh;this.sel={...o,r2:o.r1,c2:o.c1};view();return;
      case"clearcontents":case"clear":case"delete":this.v=(this.v||0)+1;if(p!=="clearcontents")for(let r=o.r1;r<=Math.min(o.r2,2000);r++)for(let c=o.c1;c<=Math.min(o.c2,200);c++)this.st.delete(o.sh+"!"+r+","+c);for(const k of [...this.sh[o.sh].keys()]){const [r,c]=k.split(",").map(Number);if(r>=o.r1&&r<=o.r2&&c>=o.c1&&c<=o.c2){this.sh[o.sh].delete(k);this.changed.add(o.sh+"!"+k)}}return;
      case"copy":{const dn=A.find(a=>a&&a.named==="destination");const d=dn?dn.v:this.pos(A)[0];if(!d||!d.xl)throw new VErr("run",'Copy : précise la destination, par exemple Range("A1").Copy Destination:=Range("E1")',n,0);
        const vals=[];for(let r=o.r1;r<=o.r2;r++)for(let c=o.c1;c<=o.c2;c++)vals.push([r-o.r1,c-o.c1,this.g(o.sh,r,c)]);for(const [dr,dc,v] of vals)this.s(d.sh,d.r1+dr,d.c1+dc,v);return}}
    if(o.xl==="sheet"&&(p==="activate"||p==="select")){this.active=o.sh;this.sel={sh:o.sh,r1:1,c1:1,r2:1,c2:1};view();return}
    if(["value","text","row","column","count","address","name","cells","rows","columns","offset","end","currentregion"].includes(p))throw new VErr("compile",`Utilisation incorrecte de propriété : ${p} n'est pas une action. Pour écrire, utilise = (par exemple Range("A1").Value = 12)`,n);
    throw new VErr("run",`Méthode non gérée par cet objet : ${this.nm(o)}.${p}`,n,438)}
  endX(o,d,n){const sh=o.sh;let r=o.r1,c=o.c1;const dr=d===-4162?-1:d===-4121?1:0,dc=d===-4159?-1:d===-4161?1:0;if(!dr&&!dc)throw new VErr("run","End attend xlUp, xlDown, xlToLeft ou xlToRight",n,5);
    const inb=(r,c)=>r>=1&&r<=XMR&&c>=1&&c<=XMC;
    if(!this.empty(sh,r,c)&&inb(r+dr,c+dc)&&!this.empty(sh,r+dr,c+dc)){while(inb(r+dr,c+dc)&&!this.empty(sh,r+dr,c+dc)){r+=dr;c+=dc}}
    else{while(inb(r+dr,c+dc)){r+=dr;c+=dc;if(!this.empty(sh,r,c))break}}
    return this.rng(sh,r,c,r,c)}
  region(o){const sh=o.sh;let r1=o.r1,c1=o.c1,r2=o.r2,c2=o.c2;const K=[...this.sh[sh].keys()].map(k=>k.split(",").map(Number)).filter(([r,c])=>!this.empty(sh,r,c));
    let ch=true;while(ch){ch=false;for(const [r,c] of K){if(r>=r1-1&&r<=r2+1&&c>=c1-1&&c<=c2+1&&(r<r1||r>r2||c<c1||c>c2)){r1=Math.min(r1,r);r2=Math.max(r2,r);c1=Math.min(c1,c);c2=Math.max(c2,c);ch=true}}}
    return this.rng(sh,r1,c1,r2,c2)}}
return {VErr,parseModule,VRun,XBook,toStr,toNum,toBool,isNumStr,fmtX,colN,colL,hl,KW,stripC,tok,parseExpr,esc};
})();

/* ===== Entraînement IF1B : moteur commun (formules, grille, dialogues, éditeur) ===== */
const LabE=(()=>{
const {XBook,VErr,toStr,fmtX,colN,colL,isNumStr,hl}=VB;
/* ---------- formules Excel sur un classeur XBook ---------- */
const XLB=Object.assign(Object.create(XL),{wb:{names:{},sheets:{}},trace:[],book:null,cache:new Map(),stack:new Set(),bv:-1,rowsC:new Map(),
  ALIAS:{...XL.ALIAS,HLOOKUP:'RECHERCHEH',SQRT:'RACINE',POWER:'PUISSANCE',ROUNDUP:'ARRONDI.SUP',ROUNDDOWN:'ARRONDI.INF',COUNTBLANK:'NB.VIDE',CHOOSE:'CHOISIR',UPPER:'MAJUSCULE',LOWER:'MINUSCULE',LEFT:'GAUCHE',RIGHT:'DROITE',LEN:'NBCAR',ISNUMBER:'ESTNUM',ISERROR:'ESTERREUR',IFERROR:'SIERREUR',RAND:'ALEA',RANDBETWEEN:'ALEA.ENTRE.BORNES'},
  use(book){if(this.book!==book||this.bv!==book.v){this.book=book;this.bv=book.v;this.cache=new Map();this.rowsC=new Map()}},
  sheet(name){const b=this.book;if(!b)return null;const k=b.order.find(x=>x.toLowerCase()===String(name).toLowerCase());if(!k)return null;
    let r=this.rowsC.get(k);if(r==null){r=1;for(const key of b.sh[k].keys()){const x=+key.split(',')[0];if(x>r)r=x}this.rowsC.set(k,r)}return{k,s:{rows:r}}},
  raw(sh,r,c){const S=this.sheet(sh);if(!S)return{err:'#REF!'};const v=this.book.raw(S.k,r,c);if(v===undefined||v==='')return null;if(typeof v==='string'&&v.charAt(0)==='=')return this.calc(S.k,r,c,v);return v},
  calc(sh,r,c,f){const key=sh+'!'+r+','+c;if(this.cache.has(key))return this.cache.get(key);if(this.stack.has(key))return{err:'#REF!',circ:true};
    this.stack.add(key);let v;this.trace=[];try{v=this.evalStr(f,sh)}catch(e){v={err:e.xl||'#VALEUR!',msg:e.msg}}this.stack.delete(key);
    if(v&&v.t==='rng')v=this.scal(v);if(Array.isArray(v))v=v.length?v[0]:null;if(typeof v==='number'&&!isFinite(v))v={err:'#NOMBRE!'};if(v===null)v=0;this.cache.set(key,v);return v},
  fn(F,args,dflt){F=this.ALIAS[F]||F;const S=a=>this.scal(this.ev(a,dflt)),N=a=>this.num(S(a)),M1=(a,f)=>this.map1(S(a),x=>f(this.num(x)));
    switch(F){
      case 'RECHERCHEH':{if(args.length<3)throw {xl:'#VALEUR!',msg:'RECHERCHEH attend 3 arguments : valeur ; tableau ; numéro de ligne'};const v=S(args[0]);const R=this.ev(args[1],dflt);const row=Math.trunc(N(args[2]));const approx=args[3]&&args[3].k!=='miss'?!!N(args[3]):true;
        if(!R||R.t!=='rng')return {err:'#VALEUR!'};if(row<1||row>R.r2-R.r1+1)return {err:'#REF!'};let hit=-1;
        for(let c=R.c1;c<=R.c2;c++){const x=this.raw(R.sh,R.r1,c);if(!approx){if(this.eq(x,v)){hit=c;break}}else if(typeof x===typeof v&&x<=v)hit=c}
        return hit<0?{err:'#N/A'}:this.raw(R.sh,R.r1+row-1,hit)}
      case 'SIN':return M1(args[0],Math.sin);case 'COS':return M1(args[0],Math.cos);case 'TAN':return M1(args[0],Math.tan);case 'EXP':return M1(args[0],Math.exp);
      case 'LN':return M1(args[0],x=>x>0?Math.log(x):{err:'#NOMBRE!'});case 'RACINE':return M1(args[0],x=>x>=0?Math.sqrt(x):{err:'#NOMBRE!'});
      case 'PI':return Math.PI;case 'PUISSANCE':return Math.pow(N(args[0]),N(args[1]));
      case 'MOD':{const a=N(args[0]),b=N(args[1]);if(b===0)return {err:'#DIV/0!'};return a-b*Math.floor(a/b)}
      case 'ARRONDI.SUP':case 'ARRONDI.INF':{const d=args[1]?N(args[1]):0;const p=10**d;const x=N(args[0]);const a=Math.abs(x)*p;return Math.sign(x)*(F==='ARRONDI.SUP'?Math.ceil(a-1e-9):Math.floor(a+1e-9))/p}
      case 'NB.VIDE':return this.flat(this.ev(args[0],dflt)).filter(x=>x===null||x==='').length;
      case 'CHOISIR':{const k=Math.trunc(N(args[0]));if(k<1||k>=args.length)return {err:'#VALEUR!'};return S(args[k])}
      case 'MAJUSCULE':return String(S(args[0])??'').toUpperCase();case 'MINUSCULE':return String(S(args[0])??'').toLowerCase();
      case 'GAUCHE':return String(S(args[0])??'').slice(0,args[1]?N(args[1]):1);
      case 'DROITE':{const s=String(S(args[0])??'');const k=args[1]?N(args[1]):1;return k?s.slice(-k):''}
      case 'NBCAR':return String(S(args[0])??'').length;
      case 'RANG':case 'RANK':{const x=N(args[0]);const v=this.nums([args[1]],dflt);if(!v.some(y=>Math.abs(y-x)<1e-12))return {err:'#N/A'};const asc=args[2]&&args[2].k!=='miss'&&N(args[2])!==0;return 1+v.filter(y=>asc?y<x-1e-12:y>x+1e-12).length}
      case 'ESTNUM':return typeof S(args[0])==='number';
      case 'ESTERREUR':{let v;try{v=S(args[0])}catch(e){return true}return !!(v&&v.err)}
      case 'ALEA':case 'ALEA.ENTRE.BORNES':throw {xl:'#NOM?',msg:'les nombres aléatoires changent à chaque calcul : pas utilisables ici'};
    }
    return XL.fn.call(this,F,args,dflt)}
});
function newBook(data,active){const b=new XBook(JSON.parse(JSON.stringify(data||{})),active);b.fx=(sh,r,c,f)=>{XLB.use(b);const v=XLB.calc(sh,r,c,f);return v&&v.err?v.err:v};return b}
function evalIn(book,f,sh){XLB.use(book);XLB.trace=[];try{let v=XLB.evalStr(f,sh);if(v&&v.t==='rng')v=XLB.scal(v);if(Array.isArray(v))v=v[0];return v}catch(e){return {err:e.xl||'#VALEUR!',msg:e.msg}}}
function errMsg(book,sh,r,c){const f=book.raw(sh,r,c);if(typeof f!=='string'||f[0]!=='=')return '';XLB.use(book);const key=sh+'!'+r+','+c;const v=XLB.cache.get(key);return v&&v.msg?v.msg:''}
/* adresse → {sh,r,c} */
function addr(a,dsh){const m=String(a).match(/^(?:(.+)!)?\$?([A-Z]{1,3})\$?(\d+)$/i);if(!m)throw new Error('adresse '+a);return {sh:m[1]||dsh,r:+m[3],c:colN(m[2].toUpperCase())}}
function cellsOf(a,b,dsh){const A=addr(a,dsh),B=b?addr(b,A.sh):A;const o=[];for(let r=Math.min(A.r,B.r);r<=Math.max(A.r,B.r);r++)for(let c=Math.min(A.c,B.c);c<=Math.max(A.c,B.c);c++)o.push({sh:A.sh,r,c});return o}
/* recopie d'une formule (références relatives / absolues) */
function shiftF(f,dr,dc){let out='',i=0;const s=String(f);
  while(i<s.length){if(s[i]==='"'){const j=s.indexOf('"',i+1);const e=j<0?s.length:j+1;out+=s.slice(i,e);i=e;continue}
    const m=s.slice(i).match(/^(\$?)([A-Za-z]{1,3})(\$?)(\d+)(?![\w(])/);const prev=out.slice(-1);
    if(m&&!/[A-Za-z0-9_.À-ÿ]/.test(prev)){let col=colN(m[2].toUpperCase()),row=+m[4];if(!m[1])col+=dc;if(!m[3])row+=dr;if(col<1||row<1)return '=#REF!';out+=m[1]+colL(col)+m[3]+row;i+=m[0].length;continue}
    const w=s.slice(i).match(/^[A-Za-zÀ-ÿ_][\wÀ-ÿ.]*/);if(w){out+=w[0];i+=w[0].length;continue}
    out+=s[i];i++}
  return out}
/* valeurs égales (nombres à 1e-6 près, textes sans casse) */
function same(a,b){if(typeof a==='number'&&typeof b==='number')return Math.abs(a-b)<=1e-6*Math.max(1,Math.abs(b));if(a==null||a==='')a='';if(b==null||b==='')b='';if(typeof a==='boolean'||typeof b==='boolean')return a===b;return String(a).trim().toLowerCase()===String(b).trim().toLowerCase()}
const show=v=>{if(v===undefined||v===null||v==='')return '(vide)';if(typeof v==='number')return toStr(+v.toFixed(6));if(typeof v==='boolean')return v?'VRAI':'FAUX';return '« '+v+' »'};
/* ---------- grille Excel ---------- */
const numShow=v=>typeof v==='number'?toStr(Math.abs(v)>=1e9||Number.isInteger(v)?v:+v.toPrecision(10)):fmtX(v);
const css=x=>'#'+[x&255,(x>>8)&255,(x>>16)&255].map(k=>k.toString(16).padStart(2,'0')).join('');
class Grid{constructor(host,o){this.h=host;this.o=o;this.sel={r1:1,c1:1,r2:1,c2:1,ar:1,ac:1};this.down=false;this.render();
    host.addEventListener('pointerdown',ev=>{const td=ev.target.closest('td[data-r],th[data-ch],th[data-rh]');if(!td)return;ev.preventDefault();
      if(td.dataset.ch){const c=+td.dataset.ch;this.setSel(1,c,this.rows(),c,{col:true});this.o.onPick&&this.o.onPick(this.sel,true);return}
      if(td.dataset.rh){const r=+td.dataset.rh;this.setSel(r,1,r,this.cols(),{row:true});this.o.onPick&&this.o.onPick(this.sel,true);return}
      this.down=true;this.a=[+td.dataset.r,+td.dataset.c];this.setSel(this.a[0],this.a[1],this.a[0],this.a[1]);this.o.onPick&&this.o.onPick(this.sel,false);try{host.setPointerCapture(ev.pointerId)}catch(e){}});
    host.addEventListener('pointermove',ev=>{if(!this.down)return;const el=document.elementFromPoint(ev.clientX,ev.clientY);const td=el&&el.closest&&el.closest('td[data-r]');if(td&&host.contains(td)){this.setSel(this.a[0],this.a[1],+td.dataset.r,+td.dataset.c);this.o.onPick&&this.o.onPick(this.sel,false)}});
    const up=()=>{if(!this.down)return;this.down=false;this.o.onSel&&this.o.onSel(this.sel)};host.addEventListener('pointerup',up);host.addEventListener('pointercancel',up);
    host.tabIndex=0;host.addEventListener('keydown',ev=>{if(ev.target!==host)return;const s=this.sel;let r=s.ar,c=s.ac;
      if(ev.key==='ArrowDown')r++;else if(ev.key==='ArrowUp')r--;else if(ev.key==='ArrowLeft')c--;else if(ev.key==='ArrowRight'||ev.key==='Tab')c++;else if(ev.key==='Enter'){this.o.onEnter&&this.o.onEnter();ev.preventDefault();return}
      else if(ev.key==='Delete'||ev.key==='Backspace'){this.o.onDel&&this.o.onDel(this.sel);ev.preventDefault();return}
      else if(ev.key.length===1&&!ev.ctrlKey&&!ev.metaKey){this.o.onType&&this.o.onType(ev.key);ev.preventDefault();return}else return;
      ev.preventDefault();r=Math.max(1,r);c=Math.max(1,c);this.setSel(r,c,r,c);this.o.onSel&&this.o.onSel(this.sel);const td=host.querySelector(`td[data-r="${r}"][data-c="${c}"]`);if(td)td.scrollIntoView({block:'nearest',inline:'nearest'})})}
  rows(){return this._R||12}cols(){return this._C||8}
  dims(){let R=this.o.rows||12,C=this.o.cols||8;const b=this.o.book();const sh=this.o.sheet();if(b&&b.sh[sh]){for(const k of b.sh[sh].keys()){const [r,c]=k.split(',').map(Number);if(r<=200)R=Math.max(R,r+1);if(c<=30)C=Math.max(C,c+1)}}return [Math.min(R,200),Math.min(C,30)]}
  render(){const [R,C]=this.dims();this._R=R;this._C=C;const b=this.o.book(),sh=this.o.sheet();const W=this.o.widths||{};
    let t=`<table class="lb-xg"><thead><tr><th class="lb-corner"></th>${Array.from({length:C},(_,i)=>`<th data-ch="${i+1}" style="${W[colL(i+1)]?'min-width:'+W[colL(i+1)]+'px':''}">${colL(i+1)}${this.o.nums?`<small>${i+1}</small>`:''}</th>`).join('')}</tr></thead><tbody>`;
    for(let r=1;r<=R;r++){t+=`<tr><th data-rh="${r}">${r}</th>`;for(let c=1;c<=C;c++){const raw=b.raw(sh,r,c);const v=raw===undefined?undefined:b.g(sh,r,c);const st=b.style(sh,r,c);const chg=b.changed.has(sh+'!'+r+','+c);
        const isF=typeof raw==='string'&&raw[0]==='=';const err=typeof v==='string'&&/^#/.test(v)&&isF;
        let sty='';if(st){if(st.bg!=null)sty+=`background:${css(st.bg)};`;if(st.fg!=null)sty+=`color:${css(st.fg)};`;if(st.b)sty+='font-weight:700;'}
        const hd=this.o.head&&this.o.head(sh,r,c);
        t+=`<td data-r="${r}" data-c="${c}" class="${typeof v==='number'?'num':''}${chg?' chg':''}${isF?' fx':''}${err?' err':''}${hd?' hd':''}" style="${sty}" title="${esc(isF?raw:numShow(v))}">${esc(numShow(v))}</td>`}t+='</tr>'}
    this.h.innerHTML=t+'</tbody></table>';this.paint()}
  setSel(r1,c1,r2,c2,x={}){this.sel={r1:Math.min(r1,r2),c1:Math.min(c1,c2),r2:Math.max(r1,r2),c2:Math.max(c1,c2),ar:r1,ac:c1,...x};this.paint()}
  paint(){const s=this.sel;const ar=s.ar??s.r1,ac=s.ac??s.c1;this.h.querySelectorAll('td[data-r]').forEach(td=>{const r=+td.dataset.r,c=+td.dataset.c;const i=r>=s.r1&&r<=s.r2&&c>=s.c1&&c<=s.c2;td.classList.toggle('s',i&&!(r===ar&&c===ac));td.classList.toggle('a',r===ar&&c===ac)});
    this.h.querySelectorAll('th[data-ch]').forEach(th=>{const c=+th.dataset.ch;th.classList.toggle('hs',c>=s.c1&&c<=s.c2)});this.h.querySelectorAll('th[data-rh]').forEach(th=>{const r=+th.dataset.rh;th.classList.toggle('hs',r>=s.r1&&r<=s.r2)})}}
const selAddr=s=>s.col?colL(s.c1)+':'+colL(s.c2):s.row?s.r1+':'+s.r2:(s.r1===s.r2&&s.c1===s.c2?colL(s.c1)+s.r1:colL(s.c1)+s.r1+':'+colL(s.c2)+s.r2);
/* ---------- boîtes de dialogue Windows (MsgBox, InputBox, erreurs) ---------- */
let dlgRes=null;
function dlgRoot(){let d=document.getElementById('lb-dlg');if(!d){d=document.createElement('div');d.id='lb-dlg';d.className='lb-dlg';d.innerHTML='<div class="lb-box" role="dialog" aria-modal="true" aria-labelledby="lb-dt"><div class="lb-bt" id="lb-dt"></div><div class="lb-bm" id="lb-dm"></div><div class="lb-bb" id="lb-db"></div></div>';cxHost().appendChild(d);
    d.querySelector('#lb-db').addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;closeDlg(+b.dataset.r)});
    d.addEventListener('keydown',ev=>{if(ev.key==='Escape'){ev.preventDefault();const bs=[...d.querySelectorAll('#lb-db button')];const c=bs.find(b=>['2','7'].includes(b.dataset.r))||bs[bs.length-1];closeDlg(+c.dataset.r)}
      if(ev.key==='Enter'&&ev.target.matches('input')){ev.preventDefault();closeDlg(1)}})}return d}
function closeDlg(r){const d=document.getElementById('lb-dlg');if(!d||!dlgRes)return;const inp=d.querySelector('#lb-in');const v=inp?inp.value:null;d.classList.remove('show');const f=dlgRes;dlgRes=null;f(inp?(r===1?v:''):r)}
function dlg(title,msg,icon,btns,input,def){const d=dlgRoot();if(dlgRes){const f=dlgRes;dlgRes=null;f(input?'':2)}
  return new Promise(res=>{dlgRes=res;d.querySelector('#lb-dt').textContent=title||'Microsoft Excel';
    const ic={16:['✕','#c62828'],32:['?','#1565c0'],48:['!','#e0a000'],64:['i','#1565c0']}[icon];
    d.querySelector('#lb-dm').innerHTML=(ic?`<span class="lb-ico" style="background:${ic[1]}">${ic[0]}</span>`:'')+`<span class="lb-msg">${esc(msg)}${input?`<input id="lb-in" autocomplete="off" spellcheck="false" value="${esc(def||'')}">`:''}</span>`;
    d.querySelector('#lb-db').innerHTML=btns.map(b=>`<button type="button" data-r="${b[1]}">${b[0]}</button>`).join('');d.classList.add('show');
    setTimeout(()=>{const x=input?d.querySelector('#lb-in'):d.querySelector('#lb-db button');if(x){x.focus();if(input)x.select()}},0)})}
function cancelDlg(){if(dlgRes)closeDlg(2)}
const msgBtns=b=>{const k=b&7;return k===4?[['Oui',6],['Non',7]]:k===3?[['Oui',6],['Non',7],['Annuler',2]]:k===1?[['OK',1],['Annuler',2]]:k===5?[['Réessayer',4],['Annuler',2]]:[['OK',1]]};
async function showErr(e,where){if(e.kind==='compile'){await dlg('Microsoft Visual Basic pour Applications','Erreur de compilation :\n\n'+e.message,48,[['OK',1]]);return 1}
  return dlg('Microsoft Visual Basic pour Applications',`Erreur d'exécution '${e.num}' :\n\n${e.message}`,16,[['Fin',1],['Débogage',2]])}
/* ---------- éditeur de code ---------- */
function edKeys(ta,lc,onChange){ta.addEventListener('keydown',ev=>{if(ev.key==='Tab'&&!ev.shiftKey){ev.preventDefault();const s=ta.selectionStart,e=ta.selectionEnd;ta.setRangeText('    ',s,e,'end');ta.dispatchEvent(new Event('input'))}
    if(ev.key==='Enter'&&!ev.ctrlKey){const s=ta.selectionStart;const ls=ta.value.lastIndexOf('\n',s-1)+1;const ind=(ta.value.slice(ls,s).match(/^\s*/)||[''])[0];ev.preventDefault();ta.setRangeText('\n'+ind,s,ta.selectionEnd,'end');ta.dispatchEvent(new Event('input'))}});
  const up=()=>{const s=ta.selectionStart;const before=ta.value.slice(0,s);const ln=before.split('\n').length;const col=s-before.lastIndexOf('\n');if(lc)lc.textContent=`Ln ${ln}, Col ${col}`};
  ['keyup','click','input','focus'].forEach(t=>ta.addEventListener(t,up));if(onChange)ta.addEventListener('input',onChange)}
function selectLine(ta,line){const L=ta.value.split('\n');let s=0;for(let i=0;i<line-1&&i<L.length;i++)s+=L[i].length+1;const e=s+(L[line-1]||'').length;ta.focus();ta.setSelectionRange(s,e);const lh=parseFloat(getComputedStyle(ta).lineHeight)||21;ta.scrollTop=Math.max(0,(line-4)*lh)}
function codeView(cv,src,line){const L=String(src).split('\n');cv.innerHTML=L.map((l,i)=>`<div class="${i+1===line?'cur':''}"><span class="lnum">${i+1}</span>${hl(l)||' '}</div>`).join('');const c=cv.querySelector('.cur');if(c)c.scrollIntoView({block:'nearest'})}
/* hasard reproductible pour les tests */
function seeded(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
/* courbe (tracé de fonctions) */
function chartSVG(series,xs,opt={}){const W=560,H=260,P={l:42,r:12,t:12,b:28};const ys=series.flatMap(s=>s.v).filter(v=>typeof v==='number');const xv=xs.filter(v=>typeof v==='number');
  if(xv.length<2||!ys.length)return `<div class="lb-chart-empty">${esc(opt.empty||'Le graphique apparaîtra quand les colonnes seront remplies.')}</div>`;
  let x0=Math.min(...xv),x1=Math.max(...xv),y0=Math.min(...ys),y1=Math.max(...ys);if(y0===y1){y0-=1;y1+=1}const pad=(y1-y0)*.08;y0-=pad;y1+=pad;
  const X=x=>P.l+(x-x0)/(x1-x0||1)*(W-P.l-P.r),Y=y=>P.t+(y1-y)/(y1-y0)*(H-P.t-P.b);const COL=['#217346','#d6409f','#1565c0','#e0a000'];
  const ticks=n=>Array.from({length:n+1},(_,k)=>y0+(y1-y0)*k/n);
  let g=`<svg viewBox="0 0 ${W} ${H}" class="lb-chart" role="img" aria-label="${esc(opt.label||'Courbe')}"><rect x="${P.l}" y="${P.t}" width="${W-P.l-P.r}" height="${H-P.t-P.b}" fill="#fff" stroke="#c8c8c8"/>`;
  for(const t of ticks(4)){g+=`<line x1="${P.l}" x2="${W-P.r}" y1="${Y(t)}" y2="${Y(t)}" stroke="#eee"/><text x="${P.l-4}" y="${Y(t)+4}" font-size="10" text-anchor="end" fill="#555">${toStr(+t.toFixed(2))}</text>`}
  if(y0<0&&y1>0)g+=`<line x1="${P.l}" x2="${W-P.r}" y1="${Y(0)}" y2="${Y(0)}" stroke="#999"/>`;
  for(let k=0;k<=4;k++){const x=x0+(x1-x0)*k/4;g+=`<text x="${X(x)}" y="${H-10}" font-size="10" text-anchor="middle" fill="#555">${toStr(+x.toFixed(2))}</text>`}
  series.forEach((s,i)=>{const pts=[];s.v.forEach((y,k)=>{if(typeof y==='number'&&typeof xs[k]==='number')pts.push(X(xs[k]).toFixed(1)+','+Y(y).toFixed(1))});if(pts.length>1)g+=`<polyline fill="none" stroke="${COL[i%4]}" stroke-width="2" points="${pts.join(' ')}"/>`});
  g+='</svg>';return g+`<div class="lb-legend">${series.map((s,i)=>`<span><i style="background:${COL[i%4]}"></i>${esc(s.name)}</span>`).join('')}</div>`}
return {XLB,newBook,evalIn,errMsg,addr,cellsOf,shiftF,same,show,Grid,selAddr,dlg,cancelDlg,msgBtns,showErr,edKeys,selectLine,codeView,seeded,chartSVG,numShow,css}
})();

/* ===== Entraînement IF1B : les trois postes de travail (Excel, module VBA, UserForm) ===== */
const LabW=(()=>{
const {parseModule,VRun,VErr,toStr,toNum,toBool,fmtX,colN,colL,hl}=VB;
const {newBook,evalIn,errMsg,addr,cellsOf,shiftF,same,show,Grid,selAddr,dlg,cancelDlg,msgBtns,showErr,edKeys,selectLine,codeView,seeded,chartSVG}=LabE;
const q=(s,r)=>r.querySelector(s),qa=(s,r)=>[...r.querySelectorAll(s)];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const info=(el,t,d,cls='')=>{if(el)el.innerHTML=`<b class="${cls}">${esc(t)}</b>${d?`<p>${esc(d)}</p>`:''}`};
const chkList=(res,intro)=>{const n=res.filter(r=>r.ok).length;return `<p class="lb-sum">${n} / ${res.length} vérification${res.length>1?'s':''} réussie${n>1?'s':''} ${n===res.length?'🎉':''}</p>${intro?`<p class="small muted" style="margin:0 0 8px">${esc(intro)}</p>`:''}<ul class="lb-chk">${res.map(r=>`<li class="${r.ok?'ok':'ko'}"><span class="ck">${r.ok?'✓':'✕'}</span><span>${esc(r.t)}${r.d?`<small>${esc(r.d)}</small>`:''}</span></li>`).join('')}</ul>`};
const sheetRef=s=>/^[A-Za-z_][\w.]*$/.test(s)?s:`'${s}'`;
/* parse une valeur tapée dans la barre de formule */
function typed(v){v=String(v);if(v==='')return undefined;if(v[0]==='=')return v;if(/^\s*[+-]?(\d+([.,]\d*)?|[.,]\d+)\s*$/.test(v))return parseFloat(v.replace(',','.'));if(/^vrai$/i.test(v))return true;if(/^faux$/i.test(v))return false;return v}
/* fenêtre Excel réutilisable */
function xwinHTML(file,edit,tools){return `<div class="lb-xwin"><div class="lb-xt"><span>${esc(file||'Classeur1.xlsm')} - Excel</span><span aria-hidden="true">–□✕</span></div>
  <div class="lb-fx"><span class="lb-nb">A1</span><i>fx</i><input class="lb-fxin" ${edit?'':'readonly'} aria-label="${edit?'Barre de formule : tape une valeur ou une formule commençant par =, puis Entrée':'Contenu de la cellule'}" autocomplete="off" spellcheck="false">${edit?'<button type="button" class="lb-okb" title="Valider (Entrée)" aria-label="Valider">✓</button>':''}</div>
  ${tools||''}<div class="lb-xgw"></div><div class="lb-xtabs" role="tablist"></div></div>`}
function bindXwin(root,o){/* o: book(), sheet(), setSheet(s), edit, onCommit(sh,r,c,v), rows, cols, widths */
  const fx=q('.lb-fxin',root),nb=q('.lb-nb',root),tabs=q('.lb-xtabs',root);let editC={r:1,c:1},editSh=o.sheet(),pointing=null,downFocus=false;
  const showCell=()=>{const b=o.book(),sh=o.sheet();nb.textContent=colL(editC.c)+editC.r;const raw=b.raw(sh,editC.r,editC.c);fx.value=raw===undefined?'':typeof raw==='string'&&raw[0]==='='?raw:typeof raw==='number'?toStr(raw):fmtX(raw)};
  const grid=new Grid(q('.lb-xgw',root),{book:o.book,sheet:o.sheet,rows:o.rows,cols:o.cols,widths:o.widths,nums:o.nums,head:o.head,
    onPick:(s,whole)=>{if(o.edit&&document.activeElement===fx&&/^=/.test(fx.value)){const ref=(o.sheet()!==editSh?sheetRef(o.sheet())+'!':'')+selAddr(s);if(!pointing){const p=fx.selectionStart;pointing={a:p,b:fx.selectionEnd}}fx.setRangeText(ref,pointing.a,pointing.b,'end');pointing.b=pointing.a+ref.length;if(whole)pointing=null;return}
      pointing=null;editC={r:s.ar,c:s.ac};editSh=o.sheet();showCell();o.onSelect&&o.onSelect(s)},
    onSel:s=>{if(pointing){pointing=null;fx.focus();return}},
    onEnter:()=>{if(o.edit){fx.focus();fx.setSelectionRange(fx.value.length,fx.value.length)}},
    onType:k=>{if(!o.edit)return;fx.value=k;fx.focus();fx.setSelectionRange(1,1)},
    onDel:s=>{if(!o.edit)return;for(let r=s.r1;r<=Math.min(s.r2,200);r++)for(let c=s.c1;c<=Math.min(s.c2,30);c++)o.onCommit(o.sheet(),r,c,undefined);o.refresh&&o.refresh();showCell()}});
  const commit=()=>{if(!o.edit)return;const sh=editSh;o.onCommit(sh,editC.r,editC.c,typed(fx.value));if(o.sheet()!==sh)o.setSheet(sh);const s=grid.sel;const multi=s.r2>s.r1||s.c2>s.c1;
    if(!multi){const r=editC.r+1;grid.setSel(r,editC.c,r,editC.c);editC={r,c:editC.c}}o.refresh&&o.refresh();showCell();q('.lb-xgw',root).focus()};
  if(o.edit){fx.addEventListener('keydown',ev=>{if(ev.key==='Enter'){ev.preventDefault();pointing=null;commit()}if(ev.key==='Escape'){pointing=null;showCell();q('.lb-xgw',root).focus()}});
    fx.addEventListener('input',()=>{pointing=null});const ok=q('.lb-okb',root);if(ok)ok.addEventListener('pointerdown',ev=>{ev.preventDefault();commit()})}
  const drawTabs=()=>{const b=o.book();tabs.innerHTML=b.order.map(s=>`<button type="button" role="tab" data-s="${esc(s)}" class="${s===o.sheet()?'on':''}">${esc(s)}</button>`).join('')};
  tabs.addEventListener('pointerdown',ev=>{const b=ev.target.closest('[data-s]');if(!b)return;ev.preventDefault();o.setSheet(b.dataset.s);drawTabs();grid.render();if(!(document.activeElement===fx&&/^=/.test(fx.value))){grid.setSel(1,1,1,1);editC={r:1,c:1};editSh=o.sheet();showCell()}});
  drawTabs();showCell();
  return{grid,showCell,drawTabs,fx,sel:(sh,r,c,r2,c2)=>{if(sh&&sh!==o.sheet()){o.setSheet(sh);drawTabs();grid.render()}grid.setSel(r,c,r2||r,c2||c);editC={r,c};editSh=o.sheet();showCell()},cur:()=>({sh:editSh,...editC})}}

/* vérification des formules (aussi utilisée par les tests automatiques) */
function xlChecker(P,cells,live){
  const solFill=(b)=>{for(const t of P.tasks){const cs=cellsOf(t.cell,t.fill,P.active);const a0=cs[0];cs.forEach(x=>b.s(x.sh,x.r,x.c,typeof t.sol==='string'&&t.sol[0]==='='?shiftF(t.sol,x.r-a0.r,x.c-a0.c):t.sol,false))}return b};
  const apply=(b,V)=>{for(const [sh,cl] of Object.entries(V||{}))for(const [a,v] of Object.entries(cl)){const x=addr(a,sh);b.s(sh,x.r,x.c,v,false)}return b};
  const stuBook=V=>{const b=newBook(P.data,P.active);for(const [k,v] of Object.entries(cells())){const a=addr(k);if(b.sh[a.sh])b.s(a.sh,a.r,a.c,v,false)}return apply(b,V)};
  function checkOn(t,bk,sb){const cs=cellsOf(t.cell,t.fill,P.active);const lbl=x=>(x.sh!==P.active?x.sh+'!':'')+colL(x.c)+x.r;const span=cs.length>1?lbl(cs[0])+':'+lbl(cs[cs.length-1]):'';
    for(const x of cs){const raw=bk.raw(x.sh,x.r,x.c);
      if(raw===undefined||raw==='')return cs.length>1?`${lbl(x)} est vide : il faut remplir toute la plage ${span} (tape la formule dans ${lbl(cs[0])}, sélectionne ${span} puis « Recopier »).`:`${lbl(x)} est vide.`;
      if(t.formula!==false&&!(typeof raw==='string'&&raw[0]==='='))return `${lbl(x)} contient une valeur tapée à la main (${show(raw)}) : il faut une formule qui commence par =.`;
      const got=bk.g(x.sh,x.r,x.c),exp=sb.g(x.sh,x.r,x.c);
      if(typeof got==='string'&&/^#/.test(got)&&!(typeof exp==='string'&&exp===got)){const m=errMsg(bk,x.sh,x.r,x.c);return `${lbl(x)} affiche ${got}${m?' : '+m:''}.`}
      if(!same(got,exp))return `${lbl(x)} donne ${show(got)} au lieu de ${show(exp)}.`}
    if(t.must){const f=String(bk.raw(cs[0].sh,cs[0].r,cs[0].c)).toUpperCase();if(!t.must.test(f))return t.mustMsg||'La formule doit utiliser la fonction demandée.'}
    return null}
  function checkTask(t){const r=checkOn(t,live?live():stuBook(),solFill(newBook(P.data,P.active)));if(r)return {ok:false,d:r};
    for(const V of P.vary||[]){const r2=checkOn(t,stuBook(V.set),apply(solFill(newBook(P.data,P.active)),V.set));if(r2)return {ok:false,d:`Bon résultat avec les données de départ, mais pas si ${V.label} : ${r2} Ta formule contient sûrement un nombre tapé à la main au lieu d’une référence, ou il manque des $ pour la recopie.`}}
    return {ok:true}}
  return{checkTask,solFill,apply}}
/* =====================================================================
   1. POSTE EXCEL (formules)
   ===================================================================== */
function wsXL(root,ctx){const P=ctx.part,st=ctx.st;st.cells=st.cells||{};st.ok=st.ok||{};
  let book;const load=()=>{book=newBook(P.data,P.active);for(const [k,v] of Object.entries(st.cells)){const a=addr(k);if(book.sh[a.sh])book.s(a.sh,a.r,a.c,v,false)}book.changed.clear()};load();
  let sheet=P.active||book.order[0];
  root.innerHTML=`<div class="lb-xlws">${xwinHTML(P.file,true,`<div class="lb-xtool"><button type="button" data-a="fill" title="Copie la formule de la 1re ligne de la sélection dans les lignes en dessous, en décalant les références (comme la poignée de recopie)">⤓ Recopier vers le bas</button><button type="button" data-a="fillr" title="Copie la formule de la 1re colonne de la sélection vers la droite">⇥ Recopier à droite</button><button type="button" data-a="clr">Effacer la sélection</button><span class="sp"></span><button type="button" data-a="reset">Remettre les données</button></div>`)}
   ${P.chart?'<div class="lb-chartbox"></div>':''}
   <h3 class="lb-h">Tes formules à écrire</h3><ol class="lb-miss"></ol>
   <div class="lb-row"><button type="button" class="btn" data-a="check">${ic('check')} Vérifier mes formules</button><span class="small muted">Chaque formule est aussi testée avec d'autres données, comme le ferait le prof.</span></div>
   <div class="lb-out" aria-live="polite"></div></div>`;
  const X=bindXwin(root,{book:()=>book,sheet:()=>sheet,setSheet:s=>{sheet=s},edit:true,rows:P.rows,cols:P.cols,widths:P.widths,nums:P.nums,
    onCommit:(sh,r,c,v)=>{book.s(sh,r,c,v);const key=sh+'!'+colL(c)+r;const d0=(P.data[sh]||{})[colL(c)+r];if(v===undefined&&d0===undefined||v===d0)delete st.cells[key];else st.cells[key]=v===undefined?'':v;ctx.save();liveCheck(sh,r,c)},
    refresh:()=>{X.grid.render();chart()}});
  const {checkTask}=xlChecker(P,()=>st.cells,()=>book);
  const miss=q('.lb-miss',root),out=q('.lb-out',root);
  function drawMiss(){miss.innerHTML=P.tasks.map((t,i)=>{const ok=!!st.ok[t.id];return `<li class="${ok?'ok':''}" data-t="${i}"><div class="mh"><span class="ck">${ok?'✓':i+1}</span><button type="button" class="lb-tq" data-go="${i}"><b>${esc(t.cell.replace(/^.*!/,''))}${t.fill?' → '+esc(t.fill):''}</b> ${esc(t.q)}</button></div>
     <div class="lb-tx">${t.hint?`<details><summary>Indice</summary><p>${esc(t.hint)}</p></details>`:''}<details><summary>Voir une formule possible</summary><pre class="lb-pre">${esc(t.sol)}</pre>${t.why?`<p class="small">${esc(t.why)}</p>`:''}</details></div></li>`}).join('')}
  function liveCheck(sh,r,c){let hit=false;for(const t of P.tasks){if(!cellsOf(t.cell,t.fill,P.active).some(x=>x.sh===sh&&x.r===r&&x.c===c))continue;hit=true;const res=checkTask(t);const was=!!st.ok[t.id];if(res.ok){st.ok[t.id]=1;if(!was)toast('Formule juste : '+t.cell.replace(/^.*!/,''))}else delete st.ok[t.id]}
    if(hit){ctx.save();drawMiss();if(P.tasks.every(t=>st.ok[t.id]))ctx.done(true)}}
  miss.addEventListener('click',ev=>{const b=ev.target.closest('[data-go]');if(!b)return;const t=P.tasks[+b.dataset.go];const cs=cellsOf(t.cell,t.fill,P.active);const a=cs[0],z=cs[cs.length-1];X.sel(a.sh,a.r,a.c,z.r,z.c);X.fx.focus();X.fx.setSelectionRange(X.fx.value.length,X.fx.value.length)});
  root.addEventListener('click',ev=>{const b=ev.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;const s=X.grid.sel;
    if(a==='fill'||a==='fillr'){const down=a==='fill';if(down?s.r2===s.r1:s.c2===s.c1){toast(down?'Sélectionne d’abord la cellule de départ ET les cellules en dessous (fais glisser sur la grille).':'Sélectionne d’abord la cellule de départ ET les cellules à droite.');return}
      const sh=sheet;let n=0;if(down){for(let c=s.c1;c<=s.c2;c++){const src=book.raw(sh,s.r1,c);if(src===undefined)continue;for(let r=s.r1+1;r<=s.r2;r++){const v=typeof src==='string'&&src[0]==='='?shiftF(src,r-s.r1,0):src;book.s(sh,r,c,v);st.cells[sh+'!'+colL(c)+r]=v;n++}}}
      else{for(let r=s.r1;r<=s.r2;r++){const src=book.raw(sh,r,s.c1);if(src===undefined)continue;for(let c=s.c1+1;c<=s.c2;c++){const v=typeof src==='string'&&src[0]==='='?shiftF(src,0,c-s.c1):src;book.s(sh,r,c,v);st.cells[sh+'!'+colL(c)+r]=v;n++}}}
      ctx.save();X.grid.render();chart();X.showCell();toast(n?`${n} cellule${n>1?'s':''} remplie${n>1?'s':''} : regarde comment les références ont été décalées`:'Rien à recopier : la première ligne de la sélection est vide.');
      for(const t of P.tasks){const cs=cellsOf(t.cell,t.fill,P.active);if(cs.some(x=>x.sh===sh&&x.r>=s.r1&&x.r<=s.r2&&x.c>=s.c1&&x.c<=s.c2))liveCheck(cs[cs.length-1].sh,cs[cs.length-1].r,cs[cs.length-1].c)}return}
    if(a==='clr'){for(let r=s.r1;r<=Math.min(s.r2,200);r++)for(let c=s.c1;c<=Math.min(s.c2,30);c++){const d0=(P.data[sheet]||{})[colL(c)+r];book.s(sheet,r,c,undefined);if(d0===undefined)delete st.cells[sheet+'!'+colL(c)+r];else st.cells[sheet+'!'+colL(c)+r]=''}ctx.save();X.grid.render();chart();X.showCell();return}
    if(a==='reset'){if(!confirmBox('Remettre le classeur comme au départ ? Tes formules seront effacées.'))return;st.cells={};st.ok={};ctx.save();load();X.grid.render();X.drawTabs();chart();X.showCell();drawMiss();out.innerHTML='';return}
    if(a==='check'){const res=P.tasks.map(t=>{const r=checkTask(t);if(r.ok)st.ok[t.id]=1;else delete st.ok[t.id];return {ok:r.ok,t:`${t.cell.replace(/^.*!/,'')}${t.fill?' → '+t.fill:''} : ${t.q}`,d:r.ok?'':r.d}});ctx.save();drawMiss();
      out.innerHTML=chkList(res,'On a recalculé tes formules avec les données de départ puis avec des données modifiées.');if(res.every(r=>r.ok))ctx.done(true);out.scrollIntoView({block:'nearest',behavior:reduce()?'auto':'smooth'});return}});
  function chart(){if(!P.chart)return;const C=P.chart;const vals=rg=>cellsOf(...rg.split(':'),C.sheet||P.active).map(x=>{const v=book.g(x.sh,x.r,x.c);return typeof v==='number'?v:null});
    q('.lb-chartbox',root).innerHTML=`<div class="lb-cht"><b>${esc(C.title||'Graphique')}</b><span class="small muted">${esc(C.sub||'')}</span></div>`+chartSVG(C.ys.map(y=>({name:y.name,v:vals(y.r)})),vals(C.x),{label:C.title})}
  drawMiss();chart();
  if(P.focus){const a=addr(P.focus,P.active);X.sel(a.sh,a.r,a.c)}
  return{}}
function confirmBox(m){return window.confirm(m)}

/* =====================================================================
   2. POSTE MODULE VBA (+ feuille Excel)
   ===================================================================== */
async function runMod(code,P,t){const M=parseModule(code);const book=newBook(t.data||P.data,P.active);const msgs=[],prints=[],btns=[];const inputs=[...(t.inputs||[])],answers=[...(t.answers||[])];
  const rnd=t.seed!=null?seeded(t.seed):P.seed!=null?seeded(P.seed):Math.random;
  const host={isObj:()=>false,xl:book,msg:async(m,b)=>{msgs.push(m);btns.push(b);return answers.length?answers.shift():((b&7)===4||(b&7)===3?6:1)},input:async(pr)=>{msgs.push('[InputBox] '+pr);return inputs.length?String(inputs.shift()):''},print:x=>prints.push(x),rnd};
  const vm=new VRun(M,host);let ended=false;
  for(const s of t.steps||[{proc:P.proc}]){if(s.proc){if(!vm.has(s.proc))throw new VErr('compile',`La procédure ${s.proc} est introuvable : garde exactement le nom Sub ${s.proc}()`,1);if(ended)break;try{await vm.call(s.proc)}catch(e){if(e&&e.sig==='end'){ended=true;continue}throw e}}
    if(s.set)for(const [a,v] of Object.entries(s.set)){const x=addr(a,book.active);book.s(x.sh,x.r,x.c,v,false)}}
  return{book,msgs,prints,btns,ended,vm,v:(a,sh)=>{const x=addr(a,sh||P.active);return book.g(x.sh,x.r,x.c)},style:(a,sh)=>{const x=addr(a,sh||P.active);return book.style(x.sh,x.r,x.c)||{}},glob:n=>{const c=vm.g.get(n.toLowerCase());return c?c.val:undefined}}}
function procsOf(code){try{const M=parseModule(code);return M.order.filter(n=>!M.procs[n.toLowerCase()].params.length&&!M.procs[n.toLowerCase()].fn)}catch(e){return null}}
function wsMOD(root,ctx){const P=ctx.part,st=ctx.st;if(st.code==null)st.code=P.start;
  let book=newBook(P.data,P.active),view=book.active,running=false,abort=false,ta,cv,keep=null;/* comme sous Excel : les variables du module gardent leur valeur d’une exécution à l’autre, tant que le code ne change pas */
  root.innerHTML=`<div class="lb-xs2"><div class="lb-vbe"><div class="lb-ttl"><span>${esc(P.file||'Classeur1.xlsm')} - Module1 (Code)</span><i aria-hidden="true">–□✕</i></div>
    <div class="lb-tools"><button type="button" data-a="run" title="Exécuter la macro choisie (F5)">▶ Exécuter</button><select class="lb-proc" aria-label="Macro à exécuter"></select><button type="button" data-a="slow" title="Exécute ligne par ligne, au ralenti">Pas à pas</button><button type="button" data-a="stop" disabled>■ Arrêter</button><span class="sep"></span><button type="button" data-a="rd">Remettre les données</button></div>
    <div class="lb-cwin"><textarea class="lb-ced" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Fenêtre de code VBA (Module1)" rows="${Math.max(14,String(st.code).split('\n').length+3)}"></textarea><div class="lb-codev" hidden></div><div class="lb-cstat"><span>F5 = Exécuter · Tab = 4 espaces</span><span class="lb-lc">Ln 1, Col 1</span></div></div></div>
    ${xwinHTML(P.file,true)}</div>
    <div class="lb-imm" hidden><div class="lb-ph">Fenêtre Exécution (Debug.Print)</div><div class="lb-log" aria-live="polite"></div></div>
    <div class="lb-vinfo"><b>Prêt</b><p>Écris ton code, choisis la macro dans la liste, puis ▶ Exécuter. « Pas à pas » montre chaque ligne exécutée.</p></div>
    <div class="lb-row"><button type="button" class="btn" data-a="check">${ic('check')} Vérifier mon code</button><button type="button" class="btn ghost" data-a="resetc">Remettre le code de départ</button></div>
    <div class="lb-out" aria-live="polite"></div>`;
  ta=q('.lb-ced',root);cv=q('.lb-codev',root);ta.value=st.code;const vinfo=q('.lb-vinfo',root),out=q('.lb-out',root),log=q('.lb-log',root),imm=q('.lb-imm',root),sel=q('.lb-proc',root);
  const X=bindXwin(root,{book:()=>book,sheet:()=>view,setSheet:s=>{view=s},edit:true,rows:P.rows,cols:P.cols,widths:P.widths,onCommit:(sh,r,c,v)=>{book.s(sh,r,c,v,false)},refresh:()=>X.grid.render()});
  const procs=()=>{const L=procsOf(ta.value);const cur=sel.value;if(L){sel.innerHTML=L.map(n=>`<option>${esc(n)}</option>`).join('')||'<option value="">(aucune Sub)</option>';if(L.includes(cur))sel.value=cur;else if(P.proc&&L.includes(P.proc))sel.value=P.proc}};
  let tmr;edKeys(ta,q('.lb-lc',root),()=>{st.code=ta.value;ctx.save();clearTimeout(tmr);tmr=setTimeout(procs,400)});procs();
  const setRun=on=>{running=on;q('[data-a=run]',root).disabled=on;q('[data-a=slow]',root).disabled=on;q('[data-a=stop]',root).disabled=!on;sel.disabled=on;ta.hidden=on;cv.hidden=!on};
  async function run(slow){if(running)return;let M;try{M=parseModule(ta.value)}catch(e){if(e instanceof VErr){await showErr(e);selectLine(ta,e.line);info(vinfo,'Erreur de compilation, ligne '+e.line,e.message,'bad');return}throw e}
    const name=sel.value;if(!name||!M.procs[name.toLowerCase()]){info(vinfo,'Rien à exécuter','Écris une procédure Sub NomDeLaMacro() … End Sub, puis choisis-la dans la liste.');return}
    abort=false;book.changed.clear();setRun(true);codeView(cv,ta.value,0);X.grid.render();log.innerHTML='';
    const host={isObj:()=>false,xl:book,rnd:Math.random,
      msg:async(m,b,t)=>{if(abort)throw{sig:'end'};X.grid.render();const r=await dlg(t||'Microsoft Excel',m,b&0x70,msgBtns(b));if(abort)throw{sig:'end'};return r},
      input:async(pr,t,d)=>{if(abort)throw{sig:'end'};X.grid.render();const r=await dlg(t||'Microsoft Excel',pr,0,[['OK',1],['Annuler',2]],true,d);if(abort)throw{sig:'end'};return r},
      print:t=>{imm.hidden=false;const d=document.createElement('div');d.textContent=t;log.appendChild(d);log.scrollTop=log.scrollHeight},
      step:async n=>{if(abort)throw{sig:'end'};if(slow){codeView(cv,ta.value,n);X.grid.render();await sleep(reduce()?120:480)}else if(++host._k%400===0)await sleep(0)},_k:0};
    info(vinfo,slow?'Exécution pas à pas…':'Exécution…','Macro '+name+'.');let msg=null;
    try{let vm;if(keep&&keep.code===ta.value){vm=keep.vm;vm.h=host;vm.depth=0}else{vm=new VRun(M,host);keep={code:ta.value,vm}}await vm.call(name)}catch(e){keep=null;if(e&&e.sig==='end')msg=['Programme arrêté',abort?'Tu as cliqué sur Arrêter (les variables du module sont remises à zéro).':'Instruction End (les variables du module sont remises à zéro).'];
      else if(e instanceof VErr){setRun(false);X.grid.render();const r=await showErr(e);if(r===2||e.kind==='compile')selectLine(ta,e.line);info(vinfo,(e.kind==='compile'?'Erreur de compilation':'Erreur d’exécution')+', ligne '+e.line,e.message,'bad');view=book.active;X.drawTabs();X.grid.render();return}
      else{console.error(e);msg=['Erreur du simulateur',String(e&&e.message||e)]}}
    finally{if(running)setRun(false)}
    view=book.active;X.drawTabs();X.grid.render();X.showCell();const nc=book.changed.size;
    if(msg)info(vinfo,msg[0],msg[1]);else info(vinfo,'Terminé',nc?`${nc} cellule${nc>1?'s':''} modifiée${nc>1?'s':''} (en vert). Clique dessus pour voir leur contenu.`:'Aucune cellule modifiée.')}
  root.addEventListener('click',async ev=>{const b=ev.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
    if(a==='run')run(false);if(a==='slow')run(true);if(a==='stop'){abort=true;cancelDlg()}
    if(a==='rd'&&!running){book=newBook(P.data,P.active);view=book.active;X.drawTabs();X.grid.render();X.showCell();info(vinfo,'Données remises','La feuille est revenue à son état de départ (ton code est gardé).')}
    if(a==='resetc'&&!running){if(!confirmBox('Remettre le code de départ ? Ton code actuel sera effacé.'))return;ta.value=P.start;st.code=P.start;ctx.save();procs();out.innerHTML=''}
    if(a==='check'&&!running){out.innerHTML='<p class="muted">Tests en cours…</p>';const res=[];
      for(const t of P.tests){try{const R=await runMod(ta.value,P,t);const f=t.check(R);res.push({ok:!f,t:t.label,d:f||''})}catch(e){if(e instanceof VErr){res.push({ok:false,t:t.label,d:`${e.kind==='compile'?'Erreur de compilation':'Erreur d’exécution'} ligne ${e.line} : ${e.message}`});if(e.kind==='compile'){selectLine(ta,e.line);break}}else{console.error(e);res.push({ok:false,t:t.label,d:String(e&&e.message||e)})}}}
      out.innerHTML=chkList(res,'Ton code a été exécuté sur des feuilles neuves, avec plusieurs jeux de données.');if(res.every(r=>r.ok))ctx.done(true);out.scrollIntoView({block:'nearest',behavior:reduce()?'auto':'smooth'})}});
  root.addEventListener('keydown',ev=>{if(ev.key==='F5'){ev.preventDefault();run(false)}});
  return{}}

/* =====================================================================
   3. POSTE USERFORM (formulaire + code, avec ou sans feuille)
   ===================================================================== */
const TN={lbl:['Label','Intitulé'],txt:['TextBox','Zone de texte'],cmd:['CommandButton','Bouton de commande'],frm:['Frame','Cadre'],opt:['OptionButton','Bouton d’option'],chk:['CheckBox','Case à cocher'],tgl:['ToggleButton','Bouton bascule'],scr:['ScrollBar','Barre de défilement'],spn:['SpinButton','Toupie'],cmb:['ComboBox','Zone de liste modifiable'],lst:['ListBox','Zone de liste']};
const EVS={UserForm:['Initialize','Activate','Click'],lbl:['Click'],txt:['Change','AfterUpdate','Enter','Exit'],cmd:['Click'],opt:['Click','Change'],chk:['Click','Change'],tgl:['Click','Change'],frm:['Click'],scr:['Change','Scroll'],spn:['Change','SpinUp','SpinDown'],cmb:['Change','Click'],lst:['Click','Change']};
const DEFEV={lbl:'Click',txt:'Change',cmd:'Click',opt:'Click',chk:'Click',tgl:'Click',frm:'Click',scr:'Change',spn:'Change',cmb:'Change',lst:'Click'};
function defaultProps(t,name){const P={Enabled:true,Visible:true};
  if(['lbl','cmd','frm','opt','chk','tgl'].includes(t))P.Caption=name;
  if(t==='txt')Object.assign(P,{Text:'',MaxLength:0,PasswordChar:'',Locked:false});
  if(['opt','chk','tgl'].includes(t))P.Value=false;
  if(t==='scr')Object.assign(P,{Min:0,Max:32767,SmallChange:1,LargeChange:1,Value:0});
  if(t==='spn')Object.assign(P,{Min:0,Max:100,SmallChange:1,Value:0});
  if(t==='cmb'||t==='lst')Object.assign(P,{Text:'',ListIndex:-1,List:[]});
  return P}
const BOOLP=['Enabled','Visible','Locked'],NUMP=['MaxLength','Min','Max','SmallChange','LargeChange','ListIndex'];
const kindOf=(t,p)=>BOOLP.includes(p)?'b':NUMP.includes(p)?'n':p==='PasswordChar'?'c':p==='Value'?(['opt','chk','tgl'].includes(t)?'b':'n'):p==='List'?'l':'s';
function prevHTML(t,p){const c=esc(p.Caption??'');const inv=p.Visible===false?' inv':'';
  switch(t){case'lbl':return `<div class="lb-pv lbl${inv}">${c}</div>`;
  case'txt':{const tx=p.Text||'';return `<div class="lb-pv txt${inv}">${esc(p.PasswordChar?p.PasswordChar.repeat(tx.length):tx)}</div>`}
  case'cmd':return `<div class="lb-pv cmd${inv}">${c}</div>`;case'tgl':return `<div class="lb-pv cmd${p.Value?' on':''}${inv}">${c}</div>`;
  case'frm':return `<div class="lb-pv frm${inv}"><span>${c}</span></div>`;
  case'opt':return `<div class="lb-pv optn${inv}"><i class="r${p.Value?' on':''}"></i>${c}</div>`;case'chk':return `<div class="lb-pv optn${inv}"><i class="c${p.Value?' on':''}"></i>${c}</div>`;
  case'scr':return `<div class="lb-pv scr${inv}"><b>◀</b><s></s><b>▶</b></div>`;case'spn':return `<div class="lb-pv spn${inv}"><b>▲</b><b>▼</b></div>`;
  case'cmb':return `<div class="lb-pv cmbx${inv}"><span>${esc(p.Text||'')}</span><b>▼</b></div>`;case'lst':return `<div class="lb-pv lst${inv}">${(p.List||[]).map(x=>`<div>${esc(x)}</div>`).join('')}</div>`}return ''}
function parentOf(list,c){if(c.type==='frm')return null;const cx=c.x+c.w/2,cy=c.y+c.h/2;const f=list.filter(f=>f.type==='frm'&&cx>f.x&&cx<f.x+f.w&&cy>f.y&&cy<f.y+f.h);return f.length?f[f.length-1].name:null}
const clone=o=>JSON.parse(JSON.stringify(o));
/* hôte VBA d'un formulaire en exécution (R = état d'exécution) */
function mkHost(R){
  const objOf=(o,n)=>{const l=String(o).toLowerCase();if(R.dead)throw{sig:'end'};if(l==='me'||l===R.form.name.toLowerCase()||l==='userform')return 'form';const c=R.byL[l];if(!c)throw new VErr('run',`Objet requis : aucun contrôle ne s'appelle ${o}`,n,424);return c};
  const vis=c=>{if(!c.p.Visible)return false;if(c.par){const f=R.byL[c.par.toLowerCase()];return f?vis(f):true}return true};
  const en=c=>{if(!c.p.Enabled)return false;if(c.par){const f=R.byL[c.par.toLowerCase()];return f?en(f):true}return true};
  R.vis=vis;R.en=en;
  const get=(o,p,n)=>{const c=objOf(o,n);const pl=p.toLowerCase();
    if(c==='form'){if(pl==='caption')return R.form.caption;if(pl==='name')return R.form.name;throw new VErr('run',`Propriété ou méthode non gérée par cet objet : ${o}.${p}`,n,438)}
    if(pl==='name')return c.name;if(c.type==='txt'&&pl==='value')return c.p.Text;
    if(c.type==='cmb'||c.type==='lst'){if(pl==='value'||pl==='text')return c.p.Text;if(pl==='listcount')return c.p.List.length;if(pl==='listindex')return c.p.ListIndex}
    const key=Object.keys(c.p).find(k=>k.toLowerCase()===pl);
    if(!key||key==='List')throw new VErr('run',`Propriété ou méthode non gérée par cet objet : ${o}.${p}${pl==='text'?' (seules les zones de texte et de liste ont une propriété Text)':pl==='caption'&&c.type==='txt'?' (une zone de texte n’a pas de Caption : utilise Text)':''}`,n,438);return c.p[key]};
  const set=async(o,p,v,n)=>{const c=objOf(o,n);const pl=p.toLowerCase();
    if(c==='form'){if(pl==='caption'){R.form.caption=toStr(v);R.paint&&R.paint();return}throw new VErr('run',`Impossible de modifier ${o}.${p} pendant l'exécution`,n,382)}
    if(pl==='name')throw new VErr('run','Impossible de modifier Name pendant l’exécution',n,382);
    if(c.type==='cmb'||c.type==='lst'){if(pl==='value'||pl==='text'){const t=toStr(v);const old=c.p.Text;c.p.Text=t;c.p.ListIndex=c.p.List.findIndex(x=>x===t);R.paint&&R.paint();if(old!==t)await R.ev(c,'Change');return}
      if(pl==='listindex'){const i=Math.round(toNum(v,n));if(i<-1||i>=c.p.List.length)throw new VErr('run',`Valeur de propriété non valide : ListIndex doit être entre -1 et ${c.p.List.length-1}`,n,380);const old=c.p.Text;c.p.ListIndex=i;c.p.Text=i<0?'':c.p.List[i];R.paint&&R.paint();if(old!==c.p.Text)await R.ev(c,'Change');return}}
    const key=c.type==='txt'&&pl==='value'?'Text':Object.keys(c.p).find(k=>k.toLowerCase()===pl);
    if(!key||key==='List')throw new VErr('run',`Propriété ou méthode non gérée par cet objet : ${o}.${p}${pl==='text'?' (seules les zones de texte ont une propriété Text)':pl==='caption'&&c.type==='txt'?' (une zone de texte n’a pas de Caption : utilise Text)':''}`,n,438);
    const kd=kindOf(c.type,key);let nv=kd==='b'?toBool(v,n):kd==='n'?Math.round(toNum(v,n)):kd==='c'?toStr(v).slice(0,1):toStr(v);
    if((c.type==='scr'||c.type==='spn')&&key==='Value'&&(nv<c.p.Min||nv>c.p.Max))throw new VErr('run',`Valeur de propriété non valide : ${c.name}.Value doit rester entre Min (${c.p.Min}) et Max (${c.p.Max})`,n,380);
    if(c.type==='txt'&&key==='Text'&&c.p.MaxLength>0)nv=nv.slice(0,c.p.MaxLength);
    const old=c.p[key];c.p[key]=nv;
    if(c.type==='opt'&&key==='Value'&&nv===true){for(const o2 of R.ctls)if(o2!==c&&o2.type==='opt'&&o2.par===c.par&&o2.p.Value){o2.p.Value=false;R.paint&&R.paint();await R.ev(o2,'Change')}}
    R.paint&&R.paint();
    if(old!==nv&&(key==='Text'||key==='Value')){await R.ev(c,'Change');if(c.type==='opt'&&nv===true)await R.ev(c,'Click')}};
  const callObj=async(o,m,A,n)=>{const c=objOf(o,n);const ml=m.toLowerCase();if(c==='form'){if(ml==='hide'||ml==='show')throw{sig:'end'};return false}
    if(c.type==='cmb'||c.type==='lst'){if(ml==='additem'){c.p.List.push(toStr(A[0]));R.paint&&R.paint();return}if(ml==='clear'){c.p.List=[];c.p.ListIndex=-1;c.p.Text='';R.paint&&R.paint();return}if(ml==='removeitem'){const i=Math.round(toNum(A[0],n));if(i<0||i>=c.p.List.length)throw new VErr('run','Argument non valide pour RemoveItem',n,5);c.p.List.splice(i,1);R.paint&&R.paint();return}}
    return false};
  const defProp=o=>{const c=R.byL[String(o).toLowerCase()];if(!c)return 'Caption';return c.type==='txt'||c.type==='cmb'||c.type==='lst'?'Text':c.type==='lbl'||c.type==='cmd'||c.type==='frm'?'Caption':'Value'};
  return{isObj:l=>l==='me'||l===R.form.name.toLowerCase()||l in R.byL,get,set,callObj,defProp,xl:R.book||undefined,rnd:R.rnd||Math.random,
    msg:async(m,b,t)=>{if(R.dead)throw{sig:'end'};R.msgs.push(m);R.btns.push(b);if(R.headless)return R.answers.length?R.answers.shift():((b&7)===4||(b&7)===3?6:1);R.paint&&R.paint();const r=await dlg(t||'Microsoft Excel',m,b&0x70,msgBtns(b));if(R.dead)throw{sig:'end'};return r},
    input:async(pr,t,d)=>{if(R.dead)throw{sig:'end'};R.msgs.push('[InputBox] '+pr);if(R.headless)return R.inputs.length?String(R.inputs.shift()):'';const r=await dlg(t||'Microsoft Excel',pr,0,[['OK',1],['Annuler',2]],true,d);if(R.dead)throw{sig:'end'};return r},
    print:t=>{R.prints.push(t);R.onPrint&&R.onPrint(t)}}}
function newRT(P,A,code,o={}){const M=parseModule(code);const R={form:{...A.form},ctls:clone(A.ctls),M,msgs:[],btns:[],prints:[],answers:[],inputs:[],ended:false,dead:false,headless:!!o.headless,book:P.data?(o.book||newBook(P.data,P.active)):null,rnd:o.rnd};
  R.byL=Object.fromEntries(R.ctls.map(c=>[c.name.toLowerCase(),c]));for(const c of R.ctls)c.par=parentOf(R.ctls,c);
  R.host=mkHost(R);R.vm=new VRun(M,R.host);
  R.ev=async(c,ev)=>{if(R.dead||R.ended)return;const nm=(c?c.name:'UserForm')+'_'+ev;if(!R.vm.has(nm))return;try{await R.vm.call(nm)}catch(e){if(e&&e.sig==='end'){R.ended=true;R.dead=true;return}throw e}};
  return R}
/* scénarios automatiques (comme si on cliquait) */
function mkT(P,A,code,res){let R=null;const T={
  async start(o={}){R=newRT(P,A,code,{headless:true,rnd:seeded(o.seed??7)});T.R=R;await R.ev(null,'Initialize')},
  c:n=>{const c=R.byL[String(n).toLowerCase()];if(!c)throw new Error('contrôle '+n+' absent');return c},
  p:(n,p)=>T.c(n).p[p],vis:n=>R.vis(T.c(n)),en:n=>R.en(T.c(n)),
  async type(n,text){const c=T.c(n);if(!R.vis(c)||!R.en(c)||c.p.Locked)return false;await R.ev(c,'Enter');if(c.p.Text!==''){c.p.Text='';await R.ev(c,'Change')}
    for(const ch of String(text)){if(c.p.MaxLength>0&&c.p.Text.length>=c.p.MaxLength)break;c.p.Text+=ch;await R.ev(c,'Change');if(R.ended)return true}await R.ev(c,'AfterUpdate');await R.ev(c,'Exit');return true},
  async click(n){const c=T.c(n);if(R.ended||!R.vis(c)||!R.en(c))return false;
    if(c.type==='opt'){if(!c.p.Value){for(const o of R.ctls)if(o!==c&&o.type==='opt'&&o.par===c.par&&o.p.Value){o.p.Value=false;await R.ev(o,'Change')}c.p.Value=true;await R.ev(c,'Change')}}
    else if(c.type==='chk'||c.type==='tgl'){c.p.Value=!c.p.Value;await R.ev(c,'Change')}
    await R.ev(c,'Click');return true},
  async spin(n,d){const c=T.c(n);if(!R.vis(c)||!R.en(c))return false;const v=d>0?Math.min(c.p.Max,c.p.Value+(c.p.SmallChange||1)):Math.max(c.p.Min,c.p.Value-(c.p.SmallChange||1));await R.ev(c,d>0?'SpinUp':'SpinDown');if(v!==c.p.Value){c.p.Value=v;await R.ev(c,'Change')}return true},
  async scroll(n,v){const c=T.c(n);if(!R.vis(c)||!R.en(c))return false;v=Math.min(Math.max(v,c.p.Min),c.p.Max);if(v!==c.p.Value){c.p.Value=v;await R.ev(c,'Change')}return true},
  async pick(n,text){const c=T.c(n);if(!R.vis(c)||!R.en(c))return false;const i=c.p.List.findIndex(x=>String(x).toLowerCase()===String(text).toLowerCase());if(i<0)return false;c.p.ListIndex=i;c.p.Text=c.p.List[i];await R.ev(c,'Change');await R.ev(c,'Click');return true},
  msgs:()=>R.msgs,since:k=>R.msgs.slice(k),get n(){return R.msgs.length},ended:()=>R.ended,
  answer:(...v)=>R.answers.push(...v),input:(...v)=>R.inputs.push(...v),
  cell:(a,sh)=>{const x=addr(a,sh||P.active);return R.book.g(x.sh,x.r,x.c)},glob:n=>{const c=R.vm.g.get(n.toLowerCase());return c?c.val:undefined},
  ok:(t,c,okd,kod)=>res.push({ok:!!c,t,d:c?(okd||''):(kod||'')}),
  q:a=>a.length?'« '+a.join(' » puis « ')+' »':'aucun message'};return T}
function wsUF(root,ctx){const P=ctx.part,st=ctx.st;if(st.code==null)st.code=P.start;st.props=st.props||{};
  const fw=P.form.w||440,fh=P.form.h||300;
  const build=()=>({form:{name:P.form.name,caption:(st.props.__form||{}).Caption??P.form.caption},ctls:P.ctls.map(c=>({...c,p:{...defaultProps(c.type,c.name),...clone(c.p||{}),...(st.props[c.name]||{})}}))});
  let A=build(),sel='form',aview=P.startView||'design',RT=null,book=P.data?newBook(P.data,P.active):null,view=book?book.active:null,X=null,acEvs=null;
  root.innerHTML=`<div class="lb-vbe lb-atl"><div class="lb-ttl"><span>${esc(P.file||'Classeur1.xlsm')} - [${esc(P.form.name)} (UserForm)]</span><i aria-hidden="true">–□✕</i></div>
    <div class="lb-tools"><button type="button" data-a="obj" title="Afficher le formulaire (Maj+F7)">▭ Objet</button><button type="button" data-a="code" title="Afficher le code (F7)">≡ Code</button><span class="sep"></span><button type="button" data-a="run" title="Exécuter le formulaire (F5)">▶ Exécuter</button><button type="button" data-a="stop" disabled title="Réinitialiser">■ Réinitialiser</button></div>
    <div class="lb-ws"><div class="lb-side"><div class="lb-pane"><div class="lb-ph"><span class="lb-pn">Propriétés</span></div><select class="lb-osel" aria-label="Objet sélectionné"></select><div class="lb-ptab"></div></div></div><div class="lb-main"></div></div></div>
    ${book?`<div class="lb-under"><p class="small muted" style="margin:10px 0 6px">La feuille du classeur : elle se met à jour pendant que ton formulaire tourne.</p>${xwinHTML(P.file,false)}</div>`:''}
    <div class="lb-imm" hidden><div class="lb-ph">Fenêtre Exécution (Debug.Print)</div><div class="lb-log"></div></div>
    <div class="lb-vinfo"><b>Prêt</b><p>${esc(P.tip||'Clique sur un objet du formulaire pour voir ses propriétés, double-clique pour écrire son code, puis ▶ Exécuter.')}</p></div>
    <div class="lb-row"><button type="button" class="btn" data-a="check">${ic('check')} Vérifier mon programme</button><button type="button" class="btn ghost" data-a="resetc">Remettre le code de départ</button></div>
    <div class="lb-out" aria-live="polite"></div>`;
  const vinfo=q('.lb-vinfo',root),out=q('.lb-out',root),main=q('.lb-main',root),imm=q('.lb-imm',root),log=q('.lb-log',root);
  if(book)X=bindXwin(q('.lb-under',root),{book:()=>RT&&RT.book?RT.book:book,sheet:()=>view,setSheet:s=>{view=s},edit:false,rows:P.rows,cols:P.cols,widths:P.widths});
  const saveProps=()=>{st.props={};for(const c of A.ctls){const base={...defaultProps(c.type,c.name),...(P.ctls.find(x=>x.name===c.name).p||{})};const d={};for(const [k,v] of Object.entries(c.p))if(JSON.stringify(v)!==JSON.stringify(base[k]))d[k]=v;if(Object.keys(d).length)st.props[c.name]=d}if(A.form.caption!==P.form.caption)st.props.__form={Caption:A.form.caption};ctx.save()};
  function renderProps(){const pane=q('.lb-pane',root);pane.classList.toggle('dis',!!RT);const c=sel==='form'?null:A.ctls.find(x=>x.name===sel);
    q('.lb-pn',root).textContent='Propriétés - '+(c?c.name:A.form.name);
    q('.lb-osel',root).innerHTML=[`<option value="form">${esc(A.form.name)} UserForm</option>`,...A.ctls.map(x=>`<option value="${esc(x.name)}">${esc(x.name)} ${TN[x.type][0]}</option>`)].join('');q('.lb-osel',root).value=sel;
    const key=P.keyProps||[];const rows=c?[['Name',c.name,'ro'],...Object.keys(c.p).filter(k=>k!=='List').sort().map(k=>[k,c.p[k],kindOf(c.type,k)])]:[['Name',A.form.name,'ro'],['Caption',A.form.caption,'s']];
    q('.lb-ptab',root).innerHTML=rows.map(([k,v,kd])=>`<div class="lb-pr${key.includes(k)?' key':''}"><span>${k==='Name'?'(Name)':k}</span>${kd==='ro'?`<span class="ro">${esc(v)}</span>`:kd==='b'?`<select data-ap="${k}"><option${v?' selected':''}>True</option><option${!v?' selected':''}>False</option></select>`:`<input data-ap="${k}" value="${esc(v)}" ${kd==='c'?'maxlength="1"':''} spellcheck="false" autocomplete="off">`}</div>`).join('')}
  async function applyProp(inp){const k=inp.dataset.ap;const c=sel==='form'?null:A.ctls.find(x=>x.name===sel);let v=inp.value;const kd=c?kindOf(c.type,k):'s';const old=c?c.p[k]:A.form.caption;
    if(kd==='b')v=v==='True';else if(kd==='n'){if(!/^-?\d+$/.test(v.trim())){await dlg('Microsoft Visual Basic pour Applications','Valeur de propriété non valide : un nombre entier est attendu.',48,[['OK',1]]);inp.value=old;return}v=+v;
      if(c&&(c.type==='scr'||c.type==='spn')){const Q={...c.p,[k]:v};if(Q.Value<Q.Min||Q.Value>Q.Max){if(k==='Value'){await dlg('Microsoft Visual Basic pour Applications',`Valeur de propriété non valide : Value doit être entre Min (${Q.Min}) et Max (${Q.Max}).`,48,[['OK',1]]);inp.value=old;return}c.p.Value=Math.min(Math.max(Q.Value,Q.Min),Q.Max)}}}
    else if(kd==='c')v=v.slice(0,1);
    if(c){c.p[k]=v;if(k==='Value'&&c.type==='opt'&&v===true)for(const o of A.ctls)if(o!==c&&o.type==='opt'&&parentOf(A.ctls,o)===parentOf(A.ctls,c))o.p.Value=false}else A.form.caption=v;
    saveProps();renderAll();info(vinfo,'Propriété modifiée',`${c?c.name:A.form.name}.${k} = ${typeof v==='boolean'?(v?'True':'False'):v}`)}
  function renderMain(){
    if(RT){main.innerHTML=`<div class="lb-dwin"><div class="lb-ph"><span class="lb-rcap">${esc(RT.form.caption)}</span><span>✕</span></div><div class="lb-rsurf" style="width:${fw}px;height:${fh}px"><span class="lb-runbadge">▶ en exécution</span></div></div>`;buildRun();return}
    if(aview==='code'){const objs=['(Général)','UserForm',...A.ctls.map(c=>c.name)];
      main.innerHTML=`<div class="lb-cwin lb-cw2"><div class="lb-cbar"><select class="lb-co" aria-label="Liste des objets">${objs.map(o=>`<option>${esc(o)}</option>`).join('')}</select><select class="lb-ce" aria-label="Liste des événements"></select></div><textarea class="lb-ced" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Code du formulaire ${esc(P.form.name)}" rows="18"></textarea><div class="lb-cstat"><span>Tab = 4 espaces · Entrée garde l'indentation</span><span class="lb-lc">Ln 1, Col 1</span></div></div>`;
      const ta=q('.lb-ced',main);ta.value=st.code;edKeys(ta,q('.lb-lc',main),()=>{st.code=ta.value;ctx.save()});
      const evs=acEvs=()=>{const o=q('.lb-co',main).value;const t=o==='UserForm'?'UserForm':o==='(Général)'?null:(A.ctls.find(c=>c.name===o)||{}).type;q('.lb-ce',main).innerHTML=t?EVS[t].map(e=>`<option>${e}</option>`).join(''):'<option>(Déclarations)</option>'};
      q('.lb-co',main).addEventListener('change',()=>{evs();const o=q('.lb-co',main).value;if(o==='(Général)'){ta.focus();ta.setSelectionRange(0,0);return}const c=A.ctls.find(x=>x.name===o);addProc(o==='UserForm'?'UserForm':c.name,o==='UserForm'?'Initialize':DEFEV[c.type])});
      q('.lb-ce',main).addEventListener('change',()=>{const o=q('.lb-co',main).value;if(o!=='(Général)')addProc(o,q('.lb-ce',main).value)});evs();return}
    main.innerHTML=`<div class="lb-dwin"><div class="lb-ph"><span>${esc(P.file||'Classeur1.xlsm')} - ${esc(A.form.name)} (UserForm)</span></div><div class="lb-dform"><div class="lb-ft${sel==='form'?' sel':''}" data-n="form"><span>${esc(A.form.caption)}</span><span>✕</span></div>
      <div class="lb-dsurf" style="width:${fw}px;height:${fh}px">${A.ctls.slice().sort((a,b)=>(a.type==='frm'?0:1)-(b.type==='frm'?0:1)).map(c=>`<div class="lb-ctl k-${c.type}${sel===c.name?' sel':''}" data-n="${esc(c.name)}" title="${esc(c.name)}" style="left:${c.x}px;top:${c.y}px;width:${c.w}px;height:${c.h}px">${prevHTML(c.type,c.p)}</div>`).join('')}</div></div></div>`}
  function addProc(obj,ev){const name=`${obj}_${ev}`;const ta=q('.lb-ced',main);let code=st.code;const re=new RegExp(`Sub\\s+${name}\\s*\\(`,'i');let pos;
    if(re.test(code)){const i=code.search(re);const nl=code.indexOf('\n',i);pos=nl<0?code.length:nl+1;const m=code.slice(pos).match(/^[ \t]*/);pos+=m?m[0].length:0;info(vinfo,'Procédure déjà présente',`${name} existe déjà : le curseur y est placé.`)}
    else{const base=code.replace(/\s+$/,'');const proc=`Private Sub ${name}()\n    \nEnd Sub\n`;const start=base?base.length+2:0;code=(base?base+'\n\n':'')+proc;pos=start+proc.indexOf('\n')+5;st.code=code;ctx.save();
      info(vinfo,'Procédure créée : '+name,`Elle s'exécutera ${ev==='Click'?'au clic sur '+obj:ev==='Initialize'?'au démarrage du formulaire':ev==='Change'?'à chaque modification de '+obj:ev==='AfterUpdate'?'quand la saisie dans '+obj+' sera terminée':'lors de l’événement '+ev}. Écris tes instructions entre les deux lignes.`)}
    ta.value=st.code;const os=q('.lb-co',main),es=q('.lb-ce',main);if(os){os.value=obj;if(acEvs)acEvs();if(es)es.value=ev}
    ta.focus();ta.setSelectionRange(pos,pos);const line=st.code.slice(0,pos).split('\n').length;const lh=parseFloat(getComputedStyle(ta).lineHeight)||21;ta.scrollTop=Math.max(0,(line-4)*lh)}
  function renderAll(){renderProps();renderMain();q('[data-a=obj]',root).classList.toggle('on',aview==='design'&&!RT);q('[data-a=code]',root).classList.toggle('on',aview==='code'&&!RT);
    q('[data-a=run]',root).disabled=!!RT;q('[data-a=stop]',root).disabled=!RT;q('[data-a=obj]',root).disabled=!!RT;q('[data-a=code]',root).disabled=!!RT}
  /* --- exécution réelle --- */
  function buildRun(){const s=q('.lb-rsurf',main);for(const c of RT.ctls.slice().sort((a,b)=>(a.type==='frm'?0:1)-(b.type==='frm'?0:1))){const d=document.createElement('div');d.className='lb-rc k-'+c.type;d.style.cssText=`left:${c.x}px;top:${c.y}px;width:${c.w}px;height:${c.h}px`;c.el=d;
      if(c.type==='lbl'){d.innerHTML='<span></span>';d.addEventListener('click',()=>fire(c,'Click'))}
      else if(c.type==='txt'){const i=document.createElement('input');i.autocomplete='off';i.spellcheck=false;i.setAttribute('aria-label',c.name);d.appendChild(i);c.in=i;
        i.addEventListener('focus',()=>{c.dirty=false;fire(c,'Enter')});
        i.addEventListener('input',()=>{const pw=c.p.PasswordChar;let real=c.p.Text;const v=i.value;if(pw){if(v.length<real.length)real=real.slice(0,v.length);else real+=v.slice(real.length)}else real=v;if(c.p.MaxLength>0)real=real.slice(0,c.p.MaxLength);
          if(real!==c.p.Text){c.p.Text=real;c.dirty=true;paint();fire(c,'Change')}else paint()});
        i.addEventListener('keydown',ev=>{if(ev.key==='Enter'){ev.preventDefault();const f=[...s.querySelectorAll('input,button,select')].filter(x=>!x.disabled&&x.offsetParent);const k=f.indexOf(i);(f[k+1]||f[0]).focus()}});
        i.addEventListener('blur',async()=>{if(c.dirty){c.dirty=false;await fire(c,'AfterUpdate')}if(RT)fire(c,'Exit')})}
      else if(c.type==='cmd'||c.type==='tgl'){const b=document.createElement('button');b.type='button';b.className='cmd';d.appendChild(b);c.in=b;b.addEventListener('click',async()=>{if(c.type==='tgl'){c.p.Value=!c.p.Value;paint();await fire(c,'Change')}await fire(c,'Click')})}
      else if(c.type==='frm'){d.innerHTML='<div class="lb-pv frm" style="position:absolute;inset:0"><span></span></div>'}
      else if(c.type==='opt'||c.type==='chk'){d.innerHTML=`<label><input type="${c.type==='opt'?'radio':'checkbox'}"><span></span></label>`;c.in=d.querySelector('input');
        c.in.addEventListener('click',async()=>{setTimeout(paint,0);if(c.type==='opt'){if(c.p.Value){await fire(c,'Click');return}for(const o of RT.ctls)if(o!==c&&o.type==='opt'&&o.par===c.par&&o.p.Value){o.p.Value=false;paint();await fire(o,'Change')}c.p.Value=true}else c.p.Value=!c.p.Value;paint();await fire(c,'Change');await fire(c,'Click')})}
      else if(c.type==='scr'){const r=document.createElement('input');r.type='range';r.setAttribute('aria-label',c.name);d.appendChild(r);c.in=r;r.addEventListener('input',async()=>{const v=+r.value;if(v!==c.p.Value){c.p.Value=v;await fire(c,'Change')}})}
      else if(c.type==='spn'){d.innerHTML=`<div class="lb-spin"><button type="button" aria-label="${esc(c.name)} : flèche haut">▲</button><button type="button" aria-label="${esc(c.name)} : flèche bas">▼</button></div>`;const [u,dn]=d.querySelectorAll('button');c.in=u;c.in2=dn;
        u.addEventListener('click',async()=>{const v=Math.min(c.p.Max,c.p.Value+(c.p.SmallChange||1));await fire(c,'SpinUp');if(RT&&v!==c.p.Value){c.p.Value=v;await fire(c,'Change')}});
        dn.addEventListener('click',async()=>{const v=Math.max(c.p.Min,c.p.Value-(c.p.SmallChange||1));await fire(c,'SpinDown');if(RT&&v!==c.p.Value){c.p.Value=v;await fire(c,'Change')}})}
      else if(c.type==='cmb'||c.type==='lst'){const se=document.createElement('select');se.setAttribute('aria-label',c.name);if(c.type==='lst')se.size=4;d.appendChild(se);c.in=se;se.addEventListener('change',async()=>{const i=se.selectedIndex-(c.type==='cmb'?1:0);c.p.ListIndex=i;c.p.Text=i<0?'':c.p.List[i];await fire(c,'Change');await fire(c,'Click')})}
      s.appendChild(d)}paint()}
  function paint(){if(!RT)return;const cap=q('.lb-rcap',main);if(cap)cap.textContent=RT.form.caption;
    for(const c of RT.ctls){if(!c.el)continue;const vis=RT.vis(c),en=RT.en(c);c.el.style.display=vis?'':'none';
      if(c.type==='lbl'){c.el.firstChild.textContent=c.p.Caption;c.el.classList.toggle('dis',!en)}
      if(c.type==='txt'){const i=c.in;i.disabled=!en;i.readOnly=!!c.p.Locked;if(c.p.MaxLength>0)i.maxLength=c.p.MaxLength;else i.removeAttribute('maxlength');const disp=c.p.PasswordChar?c.p.PasswordChar.repeat(c.p.Text.length):c.p.Text;if(i.value!==disp)i.value=disp}
      if(c.type==='cmd'||c.type==='tgl'){c.in.textContent=c.p.Caption;c.in.disabled=!en;if(c.type==='tgl')c.in.classList.toggle('on',!!c.p.Value)}
      if(c.type==='frm')c.el.querySelector('span').textContent=c.p.Caption;
      if(c.type==='opt'||c.type==='chk'){c.in.checked=!!c.p.Value;c.in.disabled=!en;c.el.querySelector('span').textContent=c.p.Caption;c.el.classList.toggle('dis',!en)}
      if(c.type==='scr'){c.in.min=c.p.Min;c.in.max=c.p.Max;c.in.step=c.p.SmallChange||1;c.in.value=c.p.Value;c.in.disabled=!en}
      if(c.type==='spn'){c.in.disabled=c.in2.disabled=!en}
      if(c.type==='cmb'||c.type==='lst'){const se=c.in;const opts=(c.type==='cmb'?['']:[]).concat(c.p.List);if(se.options.length!==opts.length||[...se.options].some((o,k)=>o.text!==opts[k]))se.innerHTML=opts.map(x=>`<option>${esc(x)}</option>`).join('');se.selectedIndex=c.p.ListIndex+(c.type==='cmb'?1:0);se.disabled=!en}}
    if(X&&RT.book){X.grid.render();X.showCell()}}
  async function fire(c,ev){if(!RT)return;try{await RT.ev(c,ev)}catch(e){await handleErr(e);return}if(!RT)return;paint();if(RT.ended)stopRun('Le programme s’est arrêté (instruction End ou Unload Me).')}
  async function handleErr(e){if(e instanceof VErr){const R0=RT;stopRun(null);const r=await showErr(e);if(r===2||e.kind==='compile')gotoLine(e.line);info(vinfo,(e.kind==='compile'?'Erreur de compilation':'Erreur d’exécution')+', ligne '+e.line,e.message+' — La ligne est sélectionnée dans la fenêtre de code.','bad');return}
    stopRun(null);console.error(e);info(vinfo,'Erreur inattendue du simulateur',String(e&&e.message||e),'bad')}
  function gotoLine(n){aview='code';renderAll();if(n)selectLine(q('.lb-ced',main),n)}
  async function startRun(){let R;try{R=newRT(P,A,st.code,{book:book?newBook(P.data,P.active):null})}catch(e){if(e instanceof VErr){const r=await showErr(e);gotoLine(e.line);info(vinfo,'Erreur de compilation, ligne '+e.line,e.message,'bad');return}throw e}
    RT=R;RT.paint=paint;log.innerHTML='';RT.onPrint=t=>{imm.hidden=false;const d=document.createElement('div');d.textContent=t;log.appendChild(d)};if(RT.book)view=RT.book.active;renderAll();info(vinfo,'Exécution','Le formulaire tourne avec TON code. ■ Réinitialiser pour revenir au mode création.');
    try{await RT.ev(null,'Initialize')}catch(e){await handleErr(e);return}if(RT){paint();if(RT.ended)stopRun('Le programme s’est arrêté (End).')}}
  function stopRun(m){if(!RT)return;RT.dead=true;const R0=RT;RT=null;cancelDlg();if(R0.book){book=R0.book}renderAll();if(X){X.drawTabs();X.grid.render()}if(m)info(vinfo,'Programme terminé',m)}
  /* --- clics --- */
  main.addEventListener('click',ev=>{if(RT||aview!=='design')return;const t=ev.target.closest('[data-n]');if(!t)return;sel=t.dataset.n;renderAll();const c=A.ctls.find(x=>x.name===sel);info(vinfo,c?`${c.name} sélectionné (${TN[c.type][0]} = ${TN[c.type][1]})`:'Formulaire sélectionné',c?'Ses propriétés sont à gauche. Double-clique dessus pour écrire son code.':'(Name) sert dans le code, Caption est le texte de la barre de titre.')});
  main.addEventListener('dblclick',ev=>{if(RT||aview!=='design')return;const t=ev.target.closest('[data-n]');if(!t)return;const c=A.ctls.find(x=>x.name===t.dataset.n);aview='code';renderAll();addProc(c?c.name:'UserForm',c?DEFEV[c.type]:'Initialize')});
  q('.lb-ptab',root).addEventListener('change',ev=>{const i=ev.target.closest('[data-ap]');if(i)applyProp(i)});
  q('.lb-ptab',root).addEventListener('keydown',ev=>{if(ev.key==='Enter'&&ev.target.matches('input[data-ap]')){ev.preventDefault();ev.target.blur()}});
  q('.lb-osel',root).addEventListener('change',e=>{sel=e.target.value;renderAll()});
  root.addEventListener('keydown',ev=>{if(!q('.lb-vbe',root).contains(ev.target))return;if(ev.key==='F5'){ev.preventDefault();if(!RT)startRun()}if(ev.key==='F7'){ev.preventDefault();if(!RT){aview='code';renderAll()}}});
  root.addEventListener('click',async ev=>{const b=ev.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
    if(a==='obj'){aview='design';renderAll()}if(a==='code'){aview='code';renderAll();q('.lb-ced',main).focus()}
    if(a==='run')startRun();if(a==='stop')stopRun('Programme réinitialisé : retour au mode création.');
    if(a==='resetc'){if(!confirmBox('Remettre le code et les propriétés de départ ? Ton travail actuel sera effacé.'))return;stopRun(null);st.code=P.start;st.props={};A=build();ctx.save();renderAll();out.innerHTML=''}
    if(a==='check'){if(RT)stopRun(null);out.innerHTML='<p class="muted">On lance ton programme plusieurs fois…</p>';const res=[];
      try{parseModule(st.code)}catch(e){if(e instanceof VErr){out.innerHTML=chkList([{ok:false,t:'Le code se compile',d:`Ligne ${e.line} : ${e.message}`}]);gotoLine(e.line);return}throw e}
      for(const sc of P.verify){const T=mkT(P,A,st.code,res);try{await sc.run(T)}catch(e){if(e instanceof VErr)res.push({ok:false,t:sc.label,d:`${e.kind==='compile'?'Erreur de compilation':'Erreur d’exécution'} ligne ${e.line} : ${e.message}`});else if(!(e&&e.sig)){console.error(e);res.push({ok:false,t:sc.label,d:String(e&&e.message||e)})}}}
      out.innerHTML=chkList(res,'Ton formulaire a été lancé et « cliqué » automatiquement, comme le ferait le prof (bons et mauvais cas).');if(res.length&&res.every(r=>r.ok))ctx.done(true);out.scrollIntoView({block:'nearest',behavior:reduce()?'auto':'smooth'})}});
  renderAll();
  return{}}
return {wsXL,wsMOD,wsUF,runMod,mkT,newRT,defaultProps,prevHTML,parentOf,TN,xlChecker,procsOf}
})();

/* ===== Entraînement IF1B : les exercices de ta fiche « Révisions Partiel B » ===== */
const LAB_MOODLE='https://moodle.utbm.fr/';
const LabD=(()=>{
const M=(p)=>LAB_MOODLE+p;
const rows=(sh,start,arr)=>{const o={};arr.forEach((r,i)=>r.forEach((v,j)=>{if(v!==null&&v!==undefined&&v!=='')o[String.fromCharCode(65+j)+(start+i)]=v}));return o};
const has=(a,re)=>a.some(m=>re.test(m));
const firstMsg=(a,re)=>a.find(m=>re.test(m));
const txt=v=>String(v??'').trim();
const num=v=>typeof v==='number'?v:parseFloat(String(v??'').replace(/\s/g,'').replace(',','.'));
/* ---------------- CHAPITRE 4 : EXCEL ---------------- */
const PAUL={Notes:{...rows('Notes',1,[
  ['UE','Médian','TP','Projet','Final','Moyenne'],
  ['MT1D',12,14,11,9.5],['PS1B',8,11,9,10],['PM1B',15,16,12,13.5],['IF1B',17,18,16,14],['GE00',10,7,9,8],['CM1B',11.5,14,13,12],
  ['Moyenne devoir']]),
  ...rows('Notes',1,[[,,,,,,,'Recherche'],[,,,,,,,'UE :','PS1B'],[,,,,,,,'Devoir :','TP'],[,,,,,,,'Note (INDEX + EQUIV) :'],[,,,,,,,'Note (RECHERCHEV + EQUIV) :'],[,,,,,,,'UE la mieux réussie :'],[,,,,,,,'UE validées (≥ 10) :']])}};
const FILMS={Programme:{...rows('Programme',1,[
  ['Film','Les Glaciers','Mission Mars','Le Dernier Train','Cache-cache'],
  ['N°',1,2,3,4],[],
  ['Séance \\ film n°',1,2,3,4],
  ['10:00',82,120,45,96],['11:30',60,0,38,110],['13:00',14,97,0,75],['14:30',33,58,21,0],['16:00',0,44,67,12],
  ['17:30',27,0,90,64],['19:00',5,31,8,0],['20:30',0,12,0,0],['21:45',48,0,26,0],['23:00',101,66,0,0]]),
  ...rows('Programme',1,[[,,,,,,'Film choisi :','Mission Mars'],[,,,,,,'N° du film :'],[,,,,,,'Séance :','19:00'],[,,,,,,'Places libres :'],[,,,,,,'Places voulues :',4],[,,,,,,'Réservation :'],[,,,,,,'Séances complètes (0 place) :']])}};
const TRACE={Courbe:{A1:'Pas :',B1:0.1,D1:'t va de 0 à 6,2 (63 valeurs)',A3:'t',B3:'sin(t)',C3:'sin(t) + sin(3t)/3',D3:'… + sin(5t)/5',A4:0}};
const TARIF=[[2019,6,141.6,0.1555],[2019,9,168.0,0.1561],[2019,12,195.4,0.1567],[2020,6,145.9,0.1582],[2020,9,173.4,0.1589],[2020,12,201.7,0.1596],
  [2021,6,149.2,0.1603],[2021,9,177.6,0.1610],[2021,12,206.6,0.1617],[2022,6,151.8,0.1661],[2022,9,180.9,0.1668],[2022,12,210.5,0.1675],
  [2023,6,165.3,0.2056],[2023,9,197.1,0.2062],[2023,12,229.0,0.2069],[2024,6,180.2,0.2516],[2024,9,214.8,0.2523],[2024,12,249.6,0.2531],
  [2025,6,173.9,0.2012],[2025,9,207.3,0.2018],[2025,12,240.8,0.2025],[2026,6,176.5,0.1952],[2026,9,210.4,0.1958],[2026,12,244.4,0.1965]];
const TARIFS={Tarifs:{...rows('Tarifs',1,[['Année','Puissance (kVA)','Abonnement (€/an)','Prix du kWh (€)'],...TARIF]),
  ...rows('Tarifs',1,[[,,,,,'Recherche'],[,,,,,'Année :',2024],[,,,,,'Puissance (kVA) :',9],[,,,,,'Consommation (kWh/an) :',4500],[,,,,,'Prix du kWh :'],[,,,,,'Abonnement :'],[,,,,,'Coût annuel :'],[,,,,,'Année du kWh le plus cher :'],[,,,,,'Années où l’abonnement > 200 € :']])}};
const JUGES=[[8,7.5,9,6,8.5],[7,9,8.5,8,7.5],[6.5,7,8,9.5,7],[9,8,8.5,7,9.5]];
const candSheet=(nom,dec)=>({...rows('x',1,[['Candidat :',nom],[],['Épreuve','Juge 1','Juge 2','Juge 3','Juge 4','Juge 5','Moyenne'],...['Technique','Artistique','Expression','Présentation'].map((e,i)=>[e,...JUGES[i].map(v=>Math.max(0,Math.min(10,v+dec[i])))])])});
const CONCOURS={Candidat1:candSheet('Lina',[0,0,0,0]),Candidat2:candSheet('Hugo',[1,-0.5,0.5,0]),Candidat3:candSheet('Maëlle',[-1,1,0,0.5]),
  Bilan:rows('Bilan',1,[['Bilan du concours'],[],['Candidat','Total','Rang'],['Lina'],['Hugo'],['Maëlle']])};
const NOTES={Notes:{...rows('Notes',1,[['Étudiant','Note /20','Mention'],['Inès',13.5],['Théo',8],['Camille',16.5],['Yanis',11],['Léa',14],['Nathan',9.75],['Sarah',12],['Lucas',17.25],['Emma',10],['Noah',15]]),
  ...rows('Notes',1,[[,,,,'Seuil','Mention','Effectif'],[,,,,0,'Ajourné'],[,,,,10,'Passable'],[,,,,12,'Assez bien'],[,,,,14,'Bien'],[,,,,16,'Très bien']]),
  A13:'Moyenne de la promo',A14:'Meilleure note',A15:'Major de promo'}};
/* ---------------- CHAPITRE 6 : données ---------------- */
const ACIER_T={Tarif:rows('Tarif',1,[['Diamètre (mm)','Masse (kg/m)',null,'Masse commandée à partir de (kg)','Prix (€/kg)'],[6,0.222,null,0,1.8],[8,0.395,null,50,1.6],[10,0.617,null,200,1.45],[12,0.888,null,500,1.3],[16,1.578,null,1000,1.15],[20,2.466]]),
  Commande:rows('Commande',1,[['Bon de commande : barres d’acier'],[],['Diamètre (mm)',12],['Longueur d’une barre (m)',6],['Nombre de barres',40],['Masse totale (kg)'],['Prix au kg (€)'],['Montant HT (€)'],['TVA 20 % (€)'],['Montant TTC (€)']])};
const ACIER_SOL={'Commande!B6':'=RECHERCHEV(B3;Tarif!A2:B7;2;FAUX)*B4*B5','Commande!B7':'=RECHERCHEV(B6;Tarif!D2:E6;2;VRAI)','Commande!B8':'=B6*B7','Commande!B9':'=B8*0,2','Commande!B10':'=B8+B9'};
const PARC_ROWS=[['AB-123-CD',42000,55800],['CD-456-EF',30500,61000],['EF-789-GH',12000,25400],['GH-012-IJ',88000,102500],['IJ-345-KL',5000,9800],['KL-678-MN',64000,78700],['MN-901-OP',21000,22500],['OP-234-QR',47500,63000]];
const PARC={Parc:{...rows('Parc',1,[['Intervalle de vidange (km) :',null,15000],['Alerte (km avant l’échéance) :',null,1000],[],['Immatriculation','Km dernière vidange','Km actuel','Km depuis la vidange','État'],...PARC_ROWS]),
  G3:'Prochaine vidange si l’intervalle est de :',G4:'Immatriculation',H4:10000,I4:15000,J4:20000,...Object.fromEntries(PARC_ROWS.map((r,i)=>['G'+(5+i),r[0]]))}};
const PARC_SOL={'Parc!D5':'=C5-B5','Parc!E5':'=SI(D5>=$C$1;"Vidange !";SI(D5>=$C$1-$C$2;"Bientôt";"OK"))','Parc!H5':'=$B5+H$4'};
const withSol=(data,sol,fills)=>{const d=JSON.parse(JSON.stringify(data));for(const [k,f] of Object.entries(sol)){const [sh,a]=k.split('!');const m=a.match(/^([A-Z]+)(\d+)$/);const fill=(fills||{})[k];
    if(!fill){d[sh][a]=f;continue}const m2=fill.match(/^([A-Z]+)(\d+)$/);const c1=VB.colN(m[1]),r1=+m[2],c2=VB.colN(m2[1]),r2=+m2[2];
    for(let r=r1;r<=r2;r++)for(let c=c1;c<=c2;c++)d[sh][VB.colL(c)+r]=LabE.shiftF(f,r-r1,c-c1)}return d};
const CINE={Tarifs:rows('Tarifs',1,[['Catégorie','Prix (€)'],['Normal',11.5],['Réduit',8.5],['Enfant',6],['Supplément 3D (par place)',2],['Pop-corn',5.5]]),
  Facture:rows('Facture',1,[['Tarif','Places','Prix unitaire','Options','Montant']]),
  Compta:rows('Compta',1,[['Comptabilité de la journée'],['Recette totale (€)',0],['Places vendues',0]])};
const HISTO={Historique:rows('Historique',1,[['Opération','Montant','Devise'],['crédité',50,'euros'],['débité',20,'livres']])};
/* ---------------- les exercices ---------------- */
const EX=[
/* ===== CHAPITRE 4 ===== */
{id:'paul',ch:4,title:'UEs de Paul',file:'UVsdePAUL.xls',poly:'poly IF1, chapitre 4',
 obj:'Calculer des moyennes, puis extraire la note d’une UE à un devoir donné avec INDEX + EQUIV.',skills:['MOYENNE','INDEX','EQUIV','RECHERCHEV','NB.SI','recopie'],
 links:[['Aide « Fonctions d’extraction »',M('mod/book/view.php?id=126448')]],dl:[['UVsdePAUL.xls',M('pluginfile.php/225859/mod_folder/content/0/UVsdePAUL.xls')]],
 intro:`<p>Le tableau donne les notes de Paul dans 6 UE, pour 4 devoirs. Les données sont un exemple sur le modèle du fichier <code>UVsdePAUL.xls</code>.</p><ol><li>Calcule la moyenne de chaque UE (colonne F), puis la moyenne de chaque devoir (ligne 8). Écris une seule formule et <b>recopie-la</b>.</li><li>En I4, extrais la note de l’UE choisie en I2 au devoir choisi en I3, avec <code>INDEX</code> et deux <code>EQUIV</code>.</li><li>En I5, obtiens la même note avec <code>RECHERCHEV</code> (le numéro de colonne vient d’un <code>EQUIV</code>).</li><li>En I6, affiche le nom de l’UE qui a la meilleure moyenne ; en I7, le nombre d’UE validées (moyenne ≥ 10).</li></ol><p>Change ensuite I2 ou I3 : tes formules doivent suivre.</p>`,
 parts:[{kind:'xl',file:'UVsdePAUL.xlsx',active:'Notes',data:PAUL,cols:9,rows:9,widths:{A:110,H:190},focus:'F2',
  tasks:[
   {id:'moy',cell:'F2',fill:'F7',q:'Moyenne de chaque UE (les 4 devoirs ont le même poids).',sol:'=MOYENNE(B2:E2)',hint:'Tape la formule en F2, puis sélectionne F2:F7 et clique sur « Recopier vers le bas ». Les références B2:E2 deviennent B3:E3, B4:E4…'},
   {id:'dev',cell:'B8',fill:'E8',q:'Moyenne de chaque devoir sur les 6 UE.',sol:'=MOYENNE(B2:B7)',hint:'Même idée, mais en recopiant vers la droite (sélectionne B8:E8, puis « Recopier à droite »).'},
   {id:'idx',cell:'I4',q:'Note de l’UE (I2) au devoir (I3) avec INDEX et EQUIV.',sol:'=INDEX(B2:E7;EQUIV(I2;A2:A7;0);EQUIV(I3;B1:E1;0))',must:/INDEX\(.*EQUIV\(.*EQUIV\(/,mustMsg:'Utilise INDEX avec deux EQUIV (un pour la ligne, un pour la colonne).',hint:'INDEX(tableau ; n° de ligne ; n° de colonne). Le n° de ligne, c’est la position de I2 dans A2:A7 : EQUIV(I2;A2:A7;0). Le 0 veut dire « valeur exacte ».',why:'EQUIV donne une position, INDEX va chercher la case à l’intersection.'},
   {id:'rv',cell:'I5',q:'Même note avec RECHERCHEV (n° de colonne calculé par EQUIV).',sol:'=RECHERCHEV(I2;A2:E7;EQUIV(I3;A1:E1;0);FAUX)',must:/RECHERCHEV\(/,mustMsg:'Utilise RECHERCHEV ici.',hint:'RECHERCHEV(valeur ; tableau qui COMMENCE par la colonne des UE ; n° de colonne ; FAUX). Attention : le n° de colonne se compte depuis la colonne A, d’où EQUIV(I3;A1:E1;0).'},
   {id:'best',cell:'I6',q:'Nom de l’UE qui a la meilleure moyenne.',sol:'=INDEX(A2:A7;EQUIV(MAX(F2:F7);F2:F7;0))',hint:'MAX(F2:F7) donne la meilleure moyenne ; EQUIV trouve sa position ; INDEX lit le nom de l’UE à cette position.'},
   {id:'val',cell:'I7',q:'Nombre d’UE validées (moyenne ≥ 10).',sol:'=NB.SI(F2:F7;">=10")',hint:'NB.SI(plage ; critère). Le critère est un texte entre guillemets : ">=10".'}],
  vary:[{label:'on cherche IF1B au devoir Final',set:{Notes:{I2:'IF1B',I3:'Final'}}},{label:'les notes changent',set:{Notes:{E5:2,B3:16,C7:6}}}]}]},
{id:'films',ch:4,title:'Films',file:'films.xls',poly:'poly IF1, chapitre 4',
 obj:'Retrouver le numéro d’un film avec RECHERCHEH, puis les places disponibles à une séance.',skills:['RECHERCHEH','INDEX','EQUIV','SI','NB.SI'],
 links:[['Aide « Recherches »',M('mod/book/view.php?id=126375')]],dl:[['films.xls',M('pluginfile.php/225859/mod_folder/content/0/films.xls')]],
 intro:`<p>Un cinéma passe 4 films. La ligne 1 donne les titres, la ligne 2 leur numéro ; le tableau des séances (10 horaires × 4 films) donne les places encore libres. Le vrai fichier contient 6 tableaux de ce type : on en travaille un, les données sont un exemple.</p><ol><li>En H2, retrouve le numéro du film choisi en H1 avec <code>RECHERCHEH</code> (recherche horizontale).</li><li>En H4, les places libres pour ce film à la séance choisie en H3.</li><li>En H6, affiche « Oui » si on peut réserver le nombre de places voulu (H5), sinon « Complet ».</li><li>En H7, compte les séances complètes (0 place) de toute la journée.</li></ol>`,
 parts:[{kind:'xl',file:'films.xlsx',active:'Programme',data:FILMS,cols:8,rows:15,widths:{A:110,B:96,C:96,D:120,E:96,G:190},focus:'H2',
  tasks:[
   {id:'num',cell:'H2',q:'Numéro du film choisi en H1 (RECHERCHEH).',sol:'=RECHERCHEH(H1;B1:E2;2;FAUX)',must:/RECHERCHEH\(|HLOOKUP\(/,mustMsg:'Utilise RECHERCHEH (la recherche horizontale).',hint:'RECHERCHEH(valeur cherchée ; tableau dont la 1re LIGNE contient les titres ; n° de ligne à renvoyer ; FAUX). Ici le tableau est B1:E2 et le numéro est sur la 2e ligne.'},
   {id:'pl',cell:'H4',q:'Places libres pour ce film à la séance H3.',sol:'=INDEX(B5:E14;EQUIV(H3;A5:A14;0);H2)',hint:'La ligne : position de l’horaire H3 dans A5:A14 (EQUIV). La colonne : le numéro du film, déjà calculé en H2.',why:'Autre solution : =RECHERCHEV(H3;A5:E14;H2+1;FAUX).'},
   {id:'ok',cell:'H6',q:'« Oui » si H4 ≥ places voulues (H5), sinon « Complet ».',sol:'=SI(H4>=H5;"Oui";"Complet")',hint:'SI(test ; valeur si vrai ; valeur si faux). Les textes s’écrivent entre guillemets.'},
   {id:'cpl',cell:'H7',q:'Nombre de séances complètes (0 place) dans tout le tableau.',sol:'=NB.SI(B5:E14;0)',hint:'NB.SI fonctionne aussi sur un tableau à plusieurs colonnes.'}],
  vary:[{label:'on choisit « Cache-cache » à 14:30 pour 50 places',set:{Programme:{H1:'Cache-cache',H3:'14:30',H5:50}}},{label:'les places changent',set:{Programme:{C11:0,E5:0,D12:30}}}]}]},
{id:'trace',ch:4,title:'Tracé de fonctions',file:'nouveau classeur',poly:'poly IF1, chapitre 4 (exercice III-2)',
 obj:'Générer une colonne de valeurs de t avec un pas, calculer des fonctions et tracer les courbes (illustration de Fourier).',skills:['références absolues $','recopie','SIN','graphique'],
 links:[['Tuto « Tracé de fonctions et représentation graphique »',M('mod/book/view.php?id=117752')]],dl:[],
 intro:`<p>On approche un signal carré par une somme de sinus (série de Fourier) : sin(t), puis sin(t) + sin(3t)/3, puis on ajoute sin(5t)/5. Plus on ajoute de termes, plus la courbe ressemble à un créneau.</p><ol><li>Le pas est en B1. A4 vaut 0. En A5, écris une formule qui ajoute le pas à la valeur du dessus, avec une <b>référence absolue</b> au pas ($B$1), puis recopie jusqu’en A66.</li><li>Colonne B : sin(t). Colonne C : sin(t) + sin(3t)/3. Colonne D : la colonne C + sin(5t)/5. Une formule par colonne, recopiée de la ligne 4 à la ligne 66.</li><li>Regarde le graphique se dessiner, puis change le pas en B1 : tout doit se recalculer.</li></ol>`,
 parts:[{kind:'xl',file:'Fourier.xlsx',active:'Courbe',data:TRACE,cols:5,rows:66,widths:{B:110,C:130,D:130},focus:'A5',
  chart:{x:'A4:A66',ys:[{r:'B4:B66',name:'sin(t)'},{r:'C4:C66',name:'+ sin(3t)/3'},{r:'D4:D66',name:'+ sin(5t)/5'}],title:'Courbes en fonction de t',sub:'se met à jour à chaque formule'},
  tasks:[
   {id:'t',cell:'A5',fill:'A66',q:'t = valeur du dessus + le pas (référence absolue $B$1).',sol:'=A4+$B$1',hint:'Sans les $, la recopie décalerait B1 en B2, B3… (cases vides). Avec $B$1, la référence reste bloquée sur le pas.'},
   {id:'s1',cell:'B4',fill:'B66',q:'sin(t).',sol:'=SIN(A4)'},
   {id:'s3',cell:'C4',fill:'C66',q:'sin(t) + sin(3t)/3.',sol:'=SIN(A4)+SIN(3*A4)/3',hint:'Le produit s’écrit avec * : SIN(3*A4).'},
   {id:'s5',cell:'D4',fill:'D66',q:'Colonne C + sin(5t)/5.',sol:'=C4+SIN(5*A4)/5'}],
  vary:[{label:'le pas devient 0,05',set:{Courbe:{B1:0.05}}}]}]},
{id:'extraction',ch:4,title:'Fonctions d’extraction',file:'tarifs_Enedis_base_2012_2026.xlsm',poly:'poly IF1, chapitre 4, § II.4 et IV.5',
 obj:'Extractions simples et recherche à plusieurs critères dans une table de tarifs.',skills:['SOMME.SI.ENS','MAX.SI.ENS','NB.SI.ENS','INDEX','EQUIV'],
 links:[['Page « Fonctions d’extraction »',M('mod/book/view.php?id=126448')]],dl:[['tarifs_Enedis_base_2012_2026.xlsm',M('pluginfile.php/334252/mod_book/chapter/14521/tarifs_Enedis_base_2012_2026.xlsm')]],
 intro:`<p>La table donne, pour chaque année et chaque puissance d’abonnement, le prix de l’abonnement et du kWh. <b>Les valeurs sont des exemples</b> (pas les vrais tarifs Enedis) : seule la méthode compte.</p><p>Une même année apparaît 3 fois (une par puissance) : pour trouver une ligne, il faut donc <b>deux critères</b> (année ET puissance), comme dans le § IV.5 du poly.</p><ol><li>En G5, le prix du kWh pour l’année G2 et la puissance G3.</li><li>En G6, l’abonnement pour la même année et la même puissance.</li><li>En G7, le coût annuel : abonnement + consommation (G4) × prix du kWh.</li><li>En G8, l’année où le kWh a été le plus cher pour la puissance G3.</li><li>En G9, le nombre d’années où l’abonnement de la puissance G3 a dépassé 200 €.</li></ol>`,
 parts:[{kind:'xl',file:'tarifs_Enedis_base_2012_2026.xlsm',active:'Tarifs',data:TARIFS,cols:7,rows:25,widths:{B:110,C:130,D:110,F:200},focus:'G5',
  tasks:[
   {id:'kwh',cell:'G5',q:'Prix du kWh pour l’année G2 et la puissance G3.',sol:'=SOMME.SI.ENS(D2:D25;A2:A25;G2;B2:B25;G3)',hint:'Il n’y a qu’une ligne qui vérifie les deux critères : SOMME.SI.ENS(colonne du prix ; colonne des années ; G2 ; colonne des puissances ; G3) renvoie donc exactement son prix.',why:'Autres solutions : MAX.SI.ENS(…) avec les mêmes critères, ou INDEX(D2:D25;SOMMEPROD((A2:A25=G2)*(B2:B25=G3)*(LIGNE(A2:A25)-1))).'},
   {id:'abo',cell:'G6',q:'Abonnement pour la même année et la même puissance.',sol:'=SOMME.SI.ENS(C2:C25;A2:A25;G2;B2:B25;G3)'},
   {id:'cout',cell:'G7',q:'Coût annuel = abonnement + consommation × prix du kWh.',sol:'=G6+G4*G5'},
   {id:'max',cell:'G8',q:'Année où le kWh a été le plus cher pour la puissance G3.',sol:'=INDEX(A2:A25;EQUIV(MAX.SI.ENS(D2:D25;B2:B25;G3);D2:D25;0))',hint:'MAX.SI.ENS(prix ; puissances ; G3) donne le prix maximal pour cette puissance ; EQUIV le retrouve dans la colonne D ; INDEX lit l’année sur la même ligne.'},
   {id:'nb',cell:'G9',q:'Nombre d’années où l’abonnement de la puissance G3 a dépassé 200 €.',sol:'=NB.SI.ENS(B2:B25;G3;C2:C25;">200")'}],
  vary:[{label:'on cherche 2020 en 12 kVA pour 3 000 kWh',set:{Tarifs:{F2:'Année :',G2:2020,G3:12,G4:3000}}},{label:'des prix changent',set:{Tarifs:{D12:0.29,C9:205}}}]}]},
{id:'macro',ch:4,title:'Première macro',file:'nouveau classeur',poly:'poly IF1, chapitre 4, § IV.3',
 obj:'Tableau de notation d’un concours (moyenne sans la note la plus haute ni la plus basse), 3 feuilles candidats, une feuille bilan, puis une macro.',skills:['MAX','MIN','références à une autre feuille','RANG','première macro'],
 links:[['Page « Première macro »',M('mod/book/view.php?id=133352')],['Vidéo « Première macro »',M('mod/resource/view.php?id=110200')]],dl:[],
 intro:`<p>Trois candidats passent 4 épreuves notées sur 10 par 5 juges. Pour être juste, la note d’une épreuve est la moyenne des juges <b>sans la note la plus haute ni la plus basse</b>.</p><p><b>Partie Excel.</b></p><ol><li>Sur chaque feuille candidat, colonne G : la moyenne sans le max ni le min (somme − max − min, divisée par 3).</li><li>Sur la feuille Bilan : le total de chaque candidat (somme de ses 4 moyennes, en allant chercher la feuille du candidat), puis son rang avec <code>RANG</code>.</li></ol><p><b>Partie macro.</b> Écris deux macros : <code>NouveauConcours</code> efface toutes les notes des juges sur les 3 feuilles (sans toucher aux formules), et <code>Podium</code> écrit le nom du gagnant en Bilan!E4 et colorie sa ligne du bilan en vert.</p>`,
 parts:[{kind:'xl',label:'Partie Excel',file:'Concours.xlsx',active:'Candidat1',data:CONCOURS,cols:7,rows:8,widths:{A:110},focus:'G4',
  tasks:[
   {id:'c1',cell:'Candidat1!G4',fill:'G7',q:'Candidat 1 : moyenne sans la note max ni la note min.',sol:'=(SOMME(B4:F4)-MAX(B4:F4)-MIN(B4:F4))/3',hint:'On enlève les deux notes extrêmes, il en reste 3 : (SOMME − MAX − MIN) / 3. Attention aux parenthèses !'},
   {id:'c2',cell:'Candidat2!G4',fill:'G7',q:'Même formule sur la feuille Candidat2.',sol:'=(SOMME(B4:F4)-MAX(B4:F4)-MIN(B4:F4))/3',hint:'Clique sur l’onglet Candidat2 en bas de la fenêtre.'},
   {id:'c3',cell:'Candidat3!G4',fill:'G7',q:'Même formule sur la feuille Candidat3.',sol:'=(SOMME(B4:F4)-MAX(B4:F4)-MIN(B4:F4))/3'},
   {id:'t1',cell:'Bilan!B4',q:'Total du candidat 1 (somme de ses moyennes, sur sa feuille).',sol:'=SOMME(Candidat1!G4:G7)',hint:'Une référence à une autre feuille s’écrit NomFeuille!Plage. Astuce : tape =SOMME( puis clique sur l’onglet Candidat1 et sélectionne G4:G7.'},
   {id:'t2',cell:'Bilan!B5',q:'Total du candidat 2.',sol:'=SOMME(Candidat2!G4:G7)'},
   {id:'t3',cell:'Bilan!B6',q:'Total du candidat 3.',sol:'=SOMME(Candidat3!G4:G7)'},
   {id:'rg',cell:'Bilan!C4',fill:'C6',q:'Rang de chaque candidat (1 = meilleur total).',sol:'=RANG(B4;$B$4:$B$6)',hint:'RANG(nombre ; plage). Bloque la plage avec des $ avant de recopier.'}],
  vary:[{label:'un juge change ses notes',set:{Candidat2:{C4:10,D5:3},Candidat3:{B6:10}}}]},
  {kind:'mod',label:'Partie macro',file:'Concours.xlsm',active:'Bilan',proc:'NouveauConcours',cols:7,rows:8,widths:{A:110},
   data:withSol(CONCOURS,{'Candidat1!G4':'=(SOMME(B4:F4)-MAX(B4:F4)-MIN(B4:F4))/3','Candidat2!G4':'=(SOMME(B4:F4)-MAX(B4:F4)-MIN(B4:F4))/3','Candidat3!G4':'=(SOMME(B4:F4)-MAX(B4:F4)-MIN(B4:F4))/3','Bilan!B4':'=SOMME(Candidat1!G4:G7)','Bilan!B5':'=SOMME(Candidat2!G4:G7)','Bilan!B6':'=SOMME(Candidat3!G4:G7)','Bilan!C4':'=RANG(B4;$B$4:$B$6)'},{'Candidat1!G4':'G7','Candidat2!G4':'G7','Candidat3!G4':'G7','Bilan!C4':'C6'}),
   start:`Option Explicit

' Efface les notes des juges (B4:F7) sur les 3 feuilles candidats
Sub NouveauConcours()

End Sub

' Écrit le nom du gagnant en Bilan!E4 et colorie sa ligne (A:C) en vert
Sub Podium()

End Sub`,
   sol:`Option Explicit

Sub NouveauConcours()
    Dim i As Integer
    For i = 1 To 3
        Worksheets("Candidat" & i).Range("B4:F7").ClearContents
    Next i
End Sub

Sub Podium()
    Dim i As Integer, meilleur As Integer
    meilleur = 4
    For i = 5 To 6
        If Worksheets("Bilan").Cells(i, 2).Value > Worksheets("Bilan").Cells(meilleur, 2).Value Then meilleur = i
    Next i
    Worksheets("Bilan").Range("E4").Value = Worksheets("Bilan").Cells(meilleur, 1).Value
    Worksheets("Bilan").Range("A" & meilleur & ":C" & meilleur).Interior.Color = vbGreen
End Sub`,
   tests:[
    {label:'NouveauConcours efface les notes des 3 feuilles',steps:[{proc:'NouveauConcours'}],check:X=>{for(const sh of ['Candidat1','Candidat2','Candidat3'])for(const a of ['B4','F7','D5']){const v=X.v(a,sh);if(v!==undefined&&v!==null&&v!=='')return `${sh}!${a} contient encore ${v}.`}return null}},
    {label:'… sans toucher aux formules de la colonne G ni aux noms',steps:[{proc:'NouveauConcours'}],check:X=>{const f=X.book.raw('Candidat2',5,7);if(!(typeof f==='string'&&f[0]==='='))return 'La formule de Candidat2!G5 a été effacée : n’efface que B4:F7.';if(X.v('A4','Candidat1')!=='Technique')return 'Les noms des épreuves (colonne A) ont été effacés.';if(X.v('B1','Candidat3')!=='Maëlle')return 'Le nom du candidat a été effacé.';return null}},
    {label:'Podium : le nom du gagnant en Bilan!E4',steps:[{proc:'Podium'}],check:X=>{const tot=[4,5,6].map(r=>X.v('B'+r,'Bilan'));const best=[4,5,6][tot.indexOf(Math.max(...tot))];const want=X.v('A'+best,'Bilan');return X.v('E4','Bilan')===want?null:`E4 contient ${X.v('E4','Bilan')??'(rien)'} au lieu de ${want}.`}},
    {label:'Podium : la ligne du gagnant (A à C) est verte',steps:[{proc:'Podium'}],check:X=>{const tot=[4,5,6].map(r=>X.v('B'+r,'Bilan'));const best=[4,5,6][tot.indexOf(Math.max(...tot))];for(const c of ['A','B','C']){const s=X.style(c+best,'Bilan');if(s.bg!==65280)return `${c}${best} n’est pas verte : Range("A${best}:C${best}").Interior.Color = vbGreen`}for(const r of [4,5,6])if(r!==best&&X.style('A'+r,'Bilan').bg!=null)return `La ligne ${r} a aussi été coloriée.`;return null}},
    {label:'Podium marche aussi avec d’autres notes',data:withSol({...CONCOURS,Candidat3:candSheet('Maëlle',[2,2,2,2])},{'Candidat1!G4':'=(SOMME(B4:F4)-MAX(B4:F4)-MIN(B4:F4))/3','Candidat2!G4':'=(SOMME(B4:F4)-MAX(B4:F4)-MIN(B4:F4))/3','Candidat3!G4':'=(SOMME(B4:F4)-MAX(B4:F4)-MIN(B4:F4))/3','Bilan!B4':'=SOMME(Candidat1!G4:G7)','Bilan!B5':'=SOMME(Candidat2!G4:G7)','Bilan!B6':'=SOMME(Candidat3!G4:G7)'},{'Candidat1!G4':'G7','Candidat2!G4':'G7','Candidat3!G4':'G7'}),steps:[{proc:'Podium'}],check:X=>X.v('E4','Bilan')==='Maëlle'?null:`Avec de meilleures notes pour Maëlle, E4 contient ${X.v('E4','Bilan')??'(rien)'} : compare les totaux au lieu d’écrire un nom fixe.`}]}]},
{id:'notes',ch:4,title:'Gestion de notes',file:'gestion_notes_IF52_enonce.xlsx',poly:'exercices complémentaires (Moodle)',
 obj:'Attribuer des mentions par recherche par intervalles : RECHERCHEV avec VRAI sur une liste triée.',skills:['RECHERCHEV approchée','$','NB.SI','INDEX/EQUIV'],
 links:[['Exercices complémentaires',M('mod/book/view.php?id=102285')]],dl:[['gestion_notes_IF52_enonce.xlsx',M('pluginfile.php/225859/mod_folder/content/0/gestion_notes_IF52_enonce.xlsx')]],
 intro:`<p>Le barème (E2:F6) donne le <b>seuil à partir duquel</b> on obtient chaque mention. Il est trié par seuil croissant : c’est indispensable pour une recherche par intervalles.</p><ol><li>Colonne C : la mention de chaque étudiant avec <code>RECHERCHEV(note ; barème ; 2 ; VRAI)</code>. VRAI veut dire « la plus grande valeur inférieure ou égale ».</li><li>Colonne G : le nombre d’étudiants pour chaque mention.</li><li>B13 à B15 : la moyenne de la promo, la meilleure note et le nom du major.</li></ol>`,
 parts:[{kind:'xl',file:'gestion_notes.xlsx',active:'Notes',data:NOTES,cols:7,rows:15,widths:{A:150,C:100,F:100},focus:'C2',
  tasks:[
   {id:'men',cell:'C2',fill:'C11',q:'Mention de chaque étudiant (recherche par intervalles).',sol:'=RECHERCHEV(B2;$E$2:$F$6;2;VRAI)',must:/RECHERCHEV\(.*;\s*(VRAI|1|TRUE)\s*\)$|RECHERCHEV\([^;]*;[^;]*;[^;]*\)$/,mustMsg:'Utilise RECHERCHEV en recherche approchée (4e argument VRAI).',hint:'Le barème doit être bloqué avec des $ ($E$2:$F$6), sinon il descend à chaque ligne de la recopie.'},
   {id:'eff',cell:'G2',fill:'G6',q:'Nombre d’étudiants pour chaque mention.',sol:'=NB.SI($C$2:$C$11;F2)'},
   {id:'moy',cell:'B13',q:'Moyenne de la promo.',sol:'=MOYENNE(B2:B11)'},
   {id:'max',cell:'B14',q:'Meilleure note.',sol:'=MAX(B2:B11)'},
   {id:'maj',cell:'B15',q:'Nom du major de promo.',sol:'=INDEX(A2:A11;EQUIV(B14;B2:B11;0))'}],
  vary:[{label:'des notes changent',set:{Notes:{B3:15.5,B7:9.99,B9:19}}},{label:'le seuil « Assez bien » passe à 12,5',set:{Notes:{E4:12.5}}}]}]},
{id:'reveillon',ch:4,title:'Réveillon',file:'réveillon.xls',poly:'poly IF1, chapitre 4',info:true,
 obj:'Exercice Excel du chapitre 4, à faire après « UEs de Paul ».',skills:[],links:[],dl:[['réveillon.xls',M('pluginfile.php/225859/mod_folder/content/0/r%C3%A9veillon.xls')]],
 intro:`<p>Ta fiche ne donne pas encore le détail de cet exercice : son énoncé complet est dans le poly IF1 (chapitre 4). Fais-le sur le vrai fichier, juste après « UEs de Paul ».</p><p>Envoie-moi le poly (ou une capture de l’énoncé) et je le rends interactif comme les autres.</p>`},
/* ===== CHAPITRE 5 ===== */
{id:'compteur1',ch:5,title:'Compteur 1',file:'nouveau classeur',poly:'poly IF1, chapitre 5, § III.3',
 obj:'Une variable globale incrémentée et décrémentée par des boutons + et −.',skills:['variable globale','Option Explicit','UserForm_Initialize','Caption'],
 links:[['Page « Compteur 1 »',M('mod/book/view.php?id=103663')]],dl:[],
 intro:`<p>Le formulaire affiche un nombre (l’intitulé <code>LB_valeur</code>). Le bouton <code>BC_plus</code> l’augmente de 1, le bouton <code>BC_moins</code> le diminue de 1.</p><ol><li>Déclare une variable <code>Compteur</code> <b>globale</b> (en haut du code, sous Option Explicit, hors de toute Sub) : une variable locale repartirait de 0 à chaque clic.</li><li>Au démarrage (<code>UserForm_Initialize</code>), mets le compteur à 0 et affiche-le.</li><li>Écris les deux procédures Click.</li></ol>`,
 parts:[{kind:'uf',file:'Compteur.xlsm',form:{name:'USF_compteur',caption:'Compteur',w:300,h:150},
  ctls:[{type:'lbl',name:'LB_valeur',x:110,y:20,w:80,h:36,p:{Caption:'?'}},{type:'cmd',name:'BC_moins',x:40,y:80,w:90,h:32,p:{Caption:'−'}},{type:'cmd',name:'BC_plus',x:170,y:80,w:90,h:32,p:{Caption:'+'}}],
  start:`Option Explicit
' Déclare ici la variable globale du compteur


Private Sub UserForm_Initialize()

End Sub

Private Sub BC_plus_Click()

End Sub

Private Sub BC_moins_Click()

End Sub`,
  sol:`Option Explicit
Dim Compteur As Integer

Private Sub UserForm_Initialize()
    Compteur = 0
    LB_valeur.Caption = Compteur
End Sub

Private Sub BC_plus_Click()
    Compteur = Compteur + 1
    LB_valeur.Caption = Compteur
End Sub

Private Sub BC_moins_Click()
    Compteur = Compteur - 1
    LB_valeur.Caption = Compteur
End Sub`,
  verify:[{label:'Scénario',run:async T=>{await T.start();const cap=()=>txt(T.p('LB_valeur','Caption'));
    T.ok('Au démarrage, le compteur affiche 0',cap()==='0','',`LB_valeur affiche « ${cap()} » : dans UserForm_Initialize, écris LB_valeur.Caption = Compteur.`);
    await T.click('BC_plus');await T.click('BC_plus');await T.click('BC_plus');
    T.ok('Trois clics sur + → 3',cap()==='3','',cap()==='1'?'Le compteur repart de 0 à chaque clic : la variable doit être GLOBALE (Dim Compteur As Integer tout en haut, hors des Sub).':`LB_valeur affiche « ${cap()} » au lieu de 3.`);
    await T.click('BC_moins');await T.click('BC_moins');
    T.ok('Puis deux clics sur − → 1',cap()==='1','',`LB_valeur affiche « ${cap()} » au lieu de 1.`);
    await T.click('BC_moins');await T.click('BC_moins');
    T.ok('Le compteur peut devenir négatif (−1)',cap()==='-1','',`LB_valeur affiche « ${cap()} » au lieu de -1.`);
    T.ok('Option Explicit en première ligne',T.R.M.explicit,'','Ajoute Option Explicit tout en haut : ton prof l’exige.')}}]}]},
{id:'procedures',ch:5,title:'Procédures et fonctions',file:'nouveau classeur',poly:'poly IF1, chapitre 5',
 obj:'Afficher ou masquer zones de texte, toupies et libellés selon des cases à cocher, avec une procédure paramétrée.',skills:['procédure paramétrée','As Object','CheckBox.Value','SpinButton'],
 links:[['Page « Procédures et fonctions »',M('mod/book/view.php?id=103664')]],dl:[],
 intro:`<p>Le formulaire a 3 lignes. Chaque ligne contient un intitulé <code>LB_i</code>, une zone de texte <code>TB_i</code> et une toupie <code>TP_i</code>, invisibles au départ. La case à cocher <code>CC_i</code> affiche ou cache les 3 objets de sa ligne.</p><ol><li>Écris <b>une seule</b> procédure paramétrée <code>Afficher(L, T, S, v)</code> qui met la propriété Visible des 3 objets à <code>v</code>.</li><li>Chaque case l’appelle avec les objets de sa ligne et sa propre valeur : <code>Afficher LB_1, TB_1, TP_1, CC_1.Value</code>.</li><li>Quand on clique sur une toupie, sa valeur s’affiche dans la zone de texte de sa ligne.</li></ol><p>Pourquoi une procédure ? Sans elle, il faudrait écrire 9 lignes presque identiques ; avec elle, une seule et 3 appels.</p>`,
 parts:[{kind:'uf',file:'Procedures.xlsm',form:{name:'USF_reglages',caption:'Réglages',w:380,h:170},keyProps:['Visible','Value'],
  ctls:[1,2,3].flatMap(i=>{const y=16+(i-1)*48;return [{type:'chk',name:'CC_'+i,x:12,y:y+6,w:90,h:20,p:{Caption:'Ligne '+i}},{type:'lbl',name:'LB_'+i,x:112,y:y+8,w:70,h:20,p:{Caption:'Valeur '+i+' :',Visible:false}},{type:'txt',name:'TB_'+i,x:186,y:y+4,w:90,h:24,p:{Visible:false}},{type:'spn',name:'TP_'+i,x:282,y:y,w:20,h:34,p:{Visible:false,Max:20}}]}),
  start:`Option Explicit

' Procédure paramétrée : montre (v = True) ou cache (v = False) les 3 objets d'une ligne
Private Sub Afficher(L As Object, T As Object, S As Object, v As Boolean)

End Sub

Private Sub CC_1_Click()

End Sub

Private Sub CC_2_Click()

End Sub

Private Sub CC_3_Click()

End Sub`,
  sol:`Option Explicit

Private Sub Afficher(L As Object, T As Object, S As Object, v As Boolean)
    L.Visible = v
    T.Visible = v
    S.Visible = v
End Sub

Private Sub CC_1_Click()
    Afficher LB_1, TB_1, TP_1, CC_1.Value
End Sub

Private Sub CC_2_Click()
    Afficher LB_2, TB_2, TP_2, CC_2.Value
End Sub

Private Sub CC_3_Click()
    Afficher LB_3, TB_3, TP_3, CC_3.Value
End Sub

Private Sub TP_1_Change()
    TB_1.Text = TP_1.Value
End Sub

Private Sub TP_2_Change()
    TB_2.Text = TP_2.Value
End Sub

Private Sub TP_3_Change()
    TB_3.Text = TP_3.Value
End Sub`,
  verify:[{label:'Scénario',run:async T=>{await T.start();const line=i=>['LB_','TB_','TP_'].map(p=>T.vis(p+i));const all=(i,v)=>line(i).every(x=>x===v);
    T.ok('Au démarrage, les 3 lignes sont cachées',[1,2,3].every(i=>all(i,false)),'','Une ligne est visible au démarrage : laisse Visible = False dans les propriétés.');
    await T.click('CC_2');T.ok('Cocher CC_2 affiche LB_2, TB_2 et TP_2 (et seulement eux)',all(2,true)&&all(1,false)&&all(3,false),'',`Ligne 2 : ${line(2).map(x=>x?'visible':'cachée').join(', ')} ; ligne 1 : ${line(1).some(Boolean)?'en partie visible':'cachée'}.`);
    await T.click('CC_2');T.ok('Décocher CC_2 cache à nouveau la ligne',all(2,false),'','Après avoir décoché, la ligne 2 reste visible : passe CC_2.Value à ta procédure (et pas True).');
    await T.click('CC_1');await T.click('CC_3');T.ok('Les cases 1 et 3 marchent aussi',all(1,true)&&all(3,true)&&all(2,false),'','Vérifie CC_1_Click et CC_3_Click.');
    await T.spin('TP_3',1);await T.spin('TP_3',1);T.ok('Deux clics sur la toupie 3 → TB_3 affiche 2',txt(T.p('TB_3','Text'))==='2','',`TB_3 affiche « ${T.p('TB_3','Text')} » : écris TB_3.Text = TP_3.Value dans TP_3_Change.`);
    const M=T.R.M;const pp=Object.values(M.procs).find(p=>p.params.length>=2);const code=Object.keys(M.procs);
    T.ok('Une procédure paramétrée (Sub avec des paramètres) est utilisée',!!pp,'',`Aucune Sub n’a de paramètres : écris par exemple Private Sub Afficher(L As Object, T As Object, S As Object, v As Boolean).`)}}]}]},
{id:'boucles',ch:5,title:'Boucles',file:'nouveau classeur',poly:'poly IF1, chapitre 5, p. 80-81',
 obj:'For … Next, Do While … Loop et Do … Loop Until, par exemple pour recopier une liste.',skills:['For … Next','Do While … Loop','Do … Loop Until','Step -1','Cells(ligne, colonne)'],
 links:[['Page « Boucles »',M('mod/book/view.php?id=103801')]],dl:[],
 intro:`<p>La feuille contient une liste de prénoms en colonne A, à partir de A2. Écris 4 macros (une par boucle) :</p><ol><li><code>CopierFor</code> : recopie A2:A9 en colonne B avec <b>For … Next</b> (la liste fait 8 noms).</li><li><code>CopierWhile</code> : recopie la liste en colonne C avec <b>Do While … Loop</b>, tant que la cellule de la colonne A n’est pas vide (la liste peut avoir n’importe quelle longueur).</li><li><code>Compter</code> : avec <b>Do … Loop Until</b>, compte les prénoms et écris le nombre en E2.</li><li><code>Inverser</code> : écris la liste à l’envers en colonne D (le dernier prénom en D2), avec <b>For … Next Step -1</b>. Utilise le nombre de prénoms (tu peux réutiliser l’idée de Compter).</li></ol>`,
 parts:[{kind:'mod',file:'Boucles.xlsm',active:'Liste',proc:'CopierFor',cols:6,rows:14,widths:{A:100,B:100,C:100,D:100,E:150},
  data:{Liste:rows('Liste',1,[['Prénoms','For','Do While','Inversé','Nombre de prénoms'],['Alice'],['Bilal'],['Chloé'],['Dimitri'],['Élise'],['Farid'],['Gabriel'],['Hana']])},
  start:`Option Explicit

Sub CopierFor()
    Dim i As Integer
    ' For … Next de la ligne 2 à la ligne 9

End Sub

Sub CopierWhile()
    Dim i As Integer
    i = 2
    ' Do While … Loop : tant que Cells(i, 1) n'est pas vide

End Sub

Sub Compter()
    ' Do … Loop Until

End Sub

Sub Inverser()

End Sub`,
  sol:`Option Explicit

Sub CopierFor()
    Dim i As Integer
    For i = 2 To 9
        Cells(i, 2).Value = Cells(i, 1).Value
    Next i
End Sub

Sub CopierWhile()
    Dim i As Integer
    i = 2
    Do While Cells(i, 1).Value <> ""
        Cells(i, 3).Value = Cells(i, 1).Value
        i = i + 1
    Loop
End Sub

Sub Compter()
    Dim i As Integer, n As Integer
    i = 2
    Do
        If Cells(i, 1).Value <> "" Then n = n + 1
        i = i + 1
    Loop Until Cells(i, 1).Value = ""
    Range("E2").Value = n
End Sub

Sub Inverser()
    Dim n As Integer, i As Integer, k As Integer
    n = 0
    Do While Cells(n + 2, 1).Value <> ""
        n = n + 1
    Loop
    k = 2
    For i = n + 1 To 2 Step -1
        Cells(k, 4).Value = Cells(i, 1).Value
        k = k + 1
    Next i
End Sub`,
  tests:(()=>{const L8=['Alice','Bilal','Chloé','Dimitri','Élise','Farid','Gabriel','Hana'],L5=['Zoé','Yanis','Xavier','Wassim','Valentin'],L11=['Ana','Ben','Cyril','Dora','Enzo','Fanny','Gilles','Hugo','Ilan','Jade','Kenza'];
    const D=L=>({Liste:rows('Liste',1,[['Prénoms','For','Do While','Inversé','Nombre de prénoms'],...L.map(x=>[x])])});
    const col=(X,c,L)=>{for(let k=0;k<L.length;k++){const v=X.v(c+(k+2),'Liste');if(v!==L[k])return `${c}${k+2} contient ${v??'(rien)'} au lieu de ${L[k]}.`}const after=X.v(c+(L.length+2),'Liste');if(after!==undefined&&after!==null&&after!=='')return `${c}${L.length+2} devrait rester vide (la liste s’arrête avant).`;return null};
    return [
     {label:'CopierFor recopie les 8 prénoms en colonne B',steps:[{proc:'CopierFor'}],check:X=>col(X,'B',L8)},
     {label:'CopierFor utilise bien For … Next',steps:[{proc:'CopierFor'}],check:X=>{const p=X.vm.M.procs.copierfor;return p&&JSON.stringify(p.body).includes('"k":"for"')?null:'Il faut une boucle For … Next dans CopierFor.'}},
     {label:'CopierWhile recopie 8 prénoms en colonne C',steps:[{proc:'CopierWhile'}],check:X=>col(X,'C',L8)},
     {label:'CopierWhile marche avec 5 et 11 prénoms (Do While)',data:D(L11),steps:[{proc:'CopierWhile'}],check:X=>col(X,'C',L11)},
     {label:'… et s’arrête bien avec une liste courte',data:D(L5),steps:[{proc:'CopierWhile'}],check:X=>col(X,'C',L5)},
     {label:'Compter écrit 8 en E2',steps:[{proc:'Compter'}],check:X=>X.v('E2','Liste')===8?null:`E2 contient ${X.v('E2','Liste')??'(rien)'} au lieu de 8.`},
     {label:'Compter marche avec 11 prénoms et utilise Loop Until',data:D(L11),steps:[{proc:'Compter'}],check:X=>{if(X.v('E2','Liste')!==11)return `Avec 11 prénoms, E2 contient ${X.v('E2','Liste')??'(rien)'}.`;const p=X.vm.M.procs.compter;return JSON.stringify(p.body).includes('"until":true')?null:'Il faut une boucle Do … Loop Until dans Compter.'}},
     {label:'Inverser écrit la liste à l’envers en colonne D',steps:[{proc:'Inverser'}],check:X=>col(X,'D',[...L8].reverse())},
     {label:'Inverser marche avec 5 prénoms',data:D(L5),steps:[{proc:'Inverser'}],check:X=>col(X,'D',[...L5].reverse())}]})()}]},
{id:'compteur2',ch:5,title:'Compteur 2',file:'nouveau classeur',poly:'poly IF1, chapitre 5',
 obj:'Deux compteurs (pas de 1 et de 2) pilotés par les mêmes boutons, le choix se fait par boutons d’option, avec des procédures paramétrées.',skills:['procédure paramétrée','OptionButton.Value','variables globales'],
 links:[['Page « Compteur 2 »',M('mod/book/view.php?id=103665')]],dl:[],
 intro:`<p>Deux compteurs : le compteur 1 avance de 1 en 1, le compteur 2 de 2 en 2. Les mêmes boutons + et − agissent sur le compteur choisi par les boutons d’option du cadre.</p><ol><li>Deux variables globales <code>C1</code> et <code>C2</code>.</li><li>Une procédure paramétrée <code>Modifier(sens As Integer)</code> : <code>sens</code> vaut 1 pour + et −1 pour −. Elle ajoute <code>sens × pas</code> au compteur choisi et met à jour son intitulé.</li><li><code>BC_plus_Click</code> appelle <code>Modifier 1</code>, <code>BC_moins_Click</code> appelle <code>Modifier -1</code>.</li><li>Au démarrage, le compteur 1 est choisi et les deux intitulés affichent 0.</li></ol>`,
 parts:[{kind:'uf',file:'Compteur2.xlsm',form:{name:'USF_compteurs',caption:'Deux compteurs',w:360,h:200},
  ctls:[{type:'frm',name:'CA_choix',x:12,y:10,w:200,h:76,p:{Caption:'Compteur à modifier'}},{type:'opt',name:'BO_c1',x:24,y:30,w:180,h:20,p:{Caption:'Compteur 1 (pas de 1)'}},{type:'opt',name:'BO_c2',x:24,y:56,w:180,h:20,p:{Caption:'Compteur 2 (pas de 2)'}},
   {type:'lbl',name:'LB_t1',x:232,y:22,w:80,h:18,p:{Caption:'Compteur 1 :'}},{type:'lbl',name:'LB_c1',x:312,y:22,w:40,h:18,p:{Caption:'?'}},{type:'lbl',name:'LB_t2',x:232,y:52,w:80,h:18,p:{Caption:'Compteur 2 :'}},{type:'lbl',name:'LB_c2',x:312,y:52,w:40,h:18,p:{Caption:'?'}},
   {type:'cmd',name:'BC_moins',x:60,y:120,w:100,h:32,p:{Caption:'−'}},{type:'cmd',name:'BC_plus',x:190,y:120,w:100,h:32,p:{Caption:'+'}}],
  start:`Option Explicit
' Les deux compteurs (variables globales)


' sens = 1 pour +, -1 pour -
Private Sub Modifier(sens As Integer)

End Sub

Private Sub UserForm_Initialize()

End Sub

Private Sub BC_plus_Click()

End Sub

Private Sub BC_moins_Click()

End Sub`,
  sol:`Option Explicit
Dim C1 As Integer, C2 As Integer

Private Sub Modifier(sens As Integer)
    If BO_c1.Value = True Then
        C1 = C1 + sens * 1
        LB_c1.Caption = C1
    Else
        C2 = C2 + sens * 2
        LB_c2.Caption = C2
    End If
End Sub

Private Sub UserForm_Initialize()
    BO_c1.Value = True
    LB_c1.Caption = 0
    LB_c2.Caption = 0
End Sub

Private Sub BC_plus_Click()
    Modifier 1
End Sub

Private Sub BC_moins_Click()
    Modifier -1
End Sub`,
  verify:[{label:'Scénario',run:async T=>{await T.start();const c1=()=>txt(T.p('LB_c1','Caption')),c2=()=>txt(T.p('LB_c2','Caption'));
    T.ok('Au démarrage : les deux compteurs affichent 0',c1()==='0'&&c2()==='0','',`LB_c1 = « ${c1()} », LB_c2 = « ${c2()} ».`);
    T.ok('Au démarrage : le compteur 1 est choisi',T.p('BO_c1','Value')===true,'','Écris BO_c1.Value = True dans UserForm_Initialize.');
    await T.click('BO_c1');for(let k=0;k<3;k++)await T.click('BC_plus');
    T.ok('Compteur 1 choisi, 3 clics sur + → 3 (compteur 2 inchangé)',c1()==='3'&&c2()==='0','',`LB_c1 = « ${c1()} », LB_c2 = « ${c2()} » (attendu 3 et 0).`);
    await T.click('BO_c2');await T.click('BC_plus');await T.click('BC_plus');
    T.ok('Compteur 2 choisi, 2 clics sur + → 4 (pas de 2)',c2()==='4'&&c1()==='3','',`LB_c1 = « ${c1()} », LB_c2 = « ${c2()} » (attendu 3 et 4).`);
    await T.click('BC_moins');T.ok('Un clic sur − → compteur 2 = 2',c2()==='2','',`LB_c2 = « ${c2()} » au lieu de 2.`);
    await T.click('BO_c1');await T.click('BC_moins');T.ok('Retour au compteur 1, un clic sur − → 2',c1()==='2'&&c2()==='2','',`LB_c1 = « ${c1()} », LB_c2 = « ${c2()} » (attendu 2 et 2).`);
    const pp=Object.values(T.R.M.procs).find(p=>p.params.length>=1&&!/_/.test(p.name));
    T.ok('Une procédure paramétrée est utilisée par les deux boutons',!!pp,'','Écris une Sub avec un paramètre, par exemple Private Sub Modifier(sens As Integer), et appelle-la depuis BC_plus_Click et BC_moins_Click.')}}]}]},
{id:'interface1',ch:5,title:'Première interface',file:'nouveau classeur',poly:'poly IF1, chapitre 5',
 obj:'Un UserForm avec mot de passe, un bouton OK, un message et un bouton QUITTER.',skills:['PasswordChar','If … Else','MsgBox','Visible','Unload Me'],
 links:[['Page « Première interface »',M('mod/book/view.php?id=126751')]],dl:[],
 intro:`<p>Le formulaire demande un mot de passe. Le bon mot de passe est <code>excel</code>.</p><ol><li>Dans la fenêtre Propriétés : la saisie de <code>TB_mdp</code> doit être masquée par des * et limitée à 8 caractères ; le bouton <code>BC_quitter</code> doit être invisible au démarrage.</li><li>Clic sur OK : si le mot de passe est bon, un message « Accès autorisé » (icône i) s’affiche et QUITTER apparaît. Sinon, un message « Mot de passe incorrect » (icône croix rouge) et la zone est vidée pour réessayer.</li><li>QUITTER ferme le formulaire (<code>Unload Me</code>).</li></ol>`,
 parts:[{kind:'uf',file:'Interface.xlsm',form:{name:'USF_acces',caption:'Accès',w:340,h:170},keyProps:['PasswordChar','MaxLength','Visible'],
  ctls:[{type:'lbl',name:'LB_consigne',x:16,y:18,w:200,h:20,p:{Caption:'Mot de passe :'}},{type:'txt',name:'TB_mdp',x:16,y:42,w:160,h:24},{type:'cmd',name:'BC_ok',x:190,y:40,w:80,h:28,p:{Caption:'OK'}},{type:'cmd',name:'BC_quitter',x:190,y:110,w:110,h:30,p:{Caption:'QUITTER'}}],
  start:`Option Explicit

Private Sub BC_ok_Click()

End Sub

Private Sub BC_quitter_Click()

End Sub`,
  solProps:{TB_mdp:{PasswordChar:'*',MaxLength:8},BC_quitter:{Visible:false}},
  sol:`Option Explicit
' Propriétés : TB_mdp.PasswordChar = *, TB_mdp.MaxLength = 8, BC_quitter.Visible = False

Private Sub BC_ok_Click()
    If TB_mdp.Text = "excel" Then
        MsgBox "Accès autorisé", vbInformation
        BC_quitter.Visible = True
    Else
        MsgBox "Mot de passe incorrect", vbCritical
        TB_mdp.Text = ""
    End If
End Sub

Private Sub BC_quitter_Click()
    Unload Me
End Sub`,
  verify:[{label:'Propriétés',run:async T=>{await T.start();
    T.ok('La saisie du mot de passe est masquée',!!T.p('TB_mdp','PasswordChar'),'','Dans les propriétés de TB_mdp, mets * dans PasswordChar.');
    T.ok('8 caractères maximum',T.p('TB_mdp','MaxLength')===8,'',`MaxLength vaut ${T.p('TB_mdp','MaxLength')} au lieu de 8.`);
    T.ok('QUITTER est invisible au démarrage',!T.vis('BC_quitter'),'','Mets Visible = False dans les propriétés de BC_quitter.')}},
   {label:'Mauvais mot de passe',run:async T=>{await T.start();await T.type('TB_mdp','vba');const k=T.n;await T.click('BC_ok');const m=T.since(k);
    T.ok('Mauvais mot de passe → « Mot de passe incorrect »',has(m,/incorrect|erron|faux/i)&&!has(m,/autoris/i),'',`message : ${T.q(m)}.`);
    T.ok('… avec l’icône croix rouge (vbCritical)',(T.R.btns[T.R.btns.length-1]&0x70)===16,'','Ajoute vbCritical : MsgBox "Mot de passe incorrect", vbCritical');
    T.ok('… et la zone est vidée',T.p('TB_mdp','Text')==='','',`TB_mdp contient encore « ${T.p('TB_mdp','Text')} » : écris TB_mdp.Text = "".`);
    T.ok('… et QUITTER reste caché',!T.vis('BC_quitter'),'','QUITTER ne doit apparaître qu’avec le bon mot de passe.')}},
   {label:'Bon mot de passe',run:async T=>{await T.start();await T.type('TB_mdp','excel');const k=T.n;await T.click('BC_ok');const m=T.since(k);
    T.ok('Bon mot de passe → « Accès autorisé »',has(m,/autoris/i),'',`message : ${T.q(m)}.`);
    T.ok('QUITTER apparaît',T.vis('BC_quitter'),'','Ajoute BC_quitter.Visible = True dans le cas du bon mot de passe.');
    await T.click('BC_quitter');T.ok('QUITTER ferme le formulaire',T.ended(),'','Écris Unload Me (ou End) dans BC_quitter_Click.')}}]}]},
/* ===== CHAPITRE 6 ===== */
{id:'banque',ch:6,title:'Interface bancaire',file:'nouveau classeur',poly:'poly IF1, chapitre 6',
 obj:'Montant choisi en euros avec une barre de défilement, conversion de devise (livre, couronne) par toupie, historique des opérations dans la feuille.',skills:['ScrollBar','SpinButton','Frame','OptionButton','variables globales','écrire dans une feuille'],
 links:[['Aide version 2',M('mod/book/view.php?id=111881')],['Aide version finale',M('mod/book/view.php?id=103731')]],dl:[],
 intro:`<p>C’est la version finale de l’interface bancaire (le chapitre « Atelier » de ton cours interactif fait les versions précédentes pas à pas). Code secret : <code>123A</code>.</p><ol><li>Au démarrage, le cadre <code>CA_operation</code> et le bouton QUITTER sont cachés. Le bon code (bouton VALIDER) fait apparaître le cadre ; un mauvais code affiche un message d’erreur (essais illimités).</li><li>La barre <code>BD_montant</code> choisit un montant en euros de 20 à 400 € (flèches : 10 €, clic dans la barre : 50 €). L’intitulé <code>LB_montant</code> affiche le montant <b>converti</b> dans la devise choisie, à chaque changement.</li><li>La toupie <code>TP_devise</code> choisit la devise en boucle dans les deux sens : euros → livres → couronnes → euros. Taux fixés pour l’exercice : 1 € = 0,85 £ et 1 € = 11,20 couronnes.</li><li>Bouton OK : un message « votre compte a été crédité de 102 livres » (ou débité), puis l’opération est ajoutée à la première ligne vide de la feuille Historique (opération, montant converti, devise) et QUITTER apparaît.</li></ol>`,
 parts:[{kind:'uf',file:'Banque.xlsm',active:'Historique',data:HISTO,cols:4,rows:8,widths:{A:110},form:{name:'USF_banque',caption:'Interface bancaire',w:440,h:300},keyProps:['Min','Max','SmallChange','LargeChange','Value','Visible'],
  ctls:[{type:'lbl',name:'LB_code',x:12,y:14,w:150,h:20,p:{Caption:'Code secret :'}},{type:'txt',name:'TB_code',x:12,y:36,w:110,h:24,p:{MaxLength:4,PasswordChar:'*'}},{type:'cmd',name:'BC_valider',x:134,y:34,w:96,h:28,p:{Caption:'VALIDER'}},
   {type:'frm',name:'CA_operation',x:12,y:76,w:414,h:168,p:{Caption:'Opération'}},{type:'opt',name:'BO_credit',x:26,y:98,w:110,h:20,p:{Caption:'Créditer'}},{type:'opt',name:'BO_debit',x:26,y:124,w:110,h:20,p:{Caption:'Débiter'}},
   {type:'lbl',name:'LB_montant',x:160,y:100,w:200,h:20,p:{Caption:'20 euros'}},{type:'scr',name:'BD_montant',x:160,y:128,w:200,h:18},{type:'spn',name:'TP_devise',x:372,y:96,w:20,h:40},{type:'cmd',name:'BC_ok',x:160,y:190,w:96,h:30,p:{Caption:'OK'}},
   {type:'cmd',name:'BC_quitter',x:330,y:256,w:96,h:30,p:{Caption:'QUITTER'}}],
  start:`Option Explicit
Dim Operation As String
Dim Devise As String
Dim Taux As Double

Private Sub UserForm_Initialize()

End Sub

Private Sub BC_valider_Click()

End Sub

Private Sub BO_credit_Click()

End Sub

Private Sub BO_debit_Click()

End Sub

Private Sub BD_montant_Change()

End Sub

Private Sub TP_devise_Change()

End Sub

Private Sub BC_ok_Click()

End Sub

Private Sub BC_quitter_Click()
    End
End Sub`,
  sol:`Option Explicit
Dim Operation As String
Dim Devise As String
Dim Taux As Double

Private Sub UserForm_Initialize()
    CA_operation.Visible = False
    BC_quitter.Visible = False
    BD_montant.Min = 20
    BD_montant.Max = 400
    BD_montant.SmallChange = 10
    BD_montant.LargeChange = 50
    BD_montant.Value = 20
    TP_devise.Min = 0
    TP_devise.Max = 4
    TP_devise.Value = 1
    Devise = "euros"
    Taux = 1
    Afficher
End Sub

Private Sub Afficher()
    LB_montant.Caption = Round(BD_montant.Value * Taux, 2) & " " & Devise
End Sub

Private Sub BC_valider_Click()
    If TB_code.Text = "123A" Then
        CA_operation.Visible = True
    Else
        MsgBox "code erroné", vbCritical
    End If
End Sub

Private Sub BO_credit_Click()
    Operation = "crédité"
End Sub

Private Sub BO_debit_Click()
    Operation = "débité"
End Sub

Private Sub BD_montant_Change()
    Afficher
End Sub

Private Sub TP_devise_Change()
    If TP_devise.Value = 4 Then TP_devise.Value = 1
    If TP_devise.Value = 0 Then TP_devise.Value = 3
    Select Case TP_devise.Value
        Case 1
            Devise = "euros"
            Taux = 1
        Case 2
            Devise = "livres"
            Taux = 0.85
        Case 3
            Devise = "couronnes"
            Taux = 11.2
    End Select
    Afficher
End Sub

Private Sub BC_ok_Click()
    Dim ligne As Long, montant As Double
    montant = Round(BD_montant.Value * Taux, 2)
    MsgBox "votre compte a été " & Operation & " de " & montant & " " & Devise
    With Worksheets("Historique")
        ligne = .Range("A1").CurrentRegion.Rows.Count + 1
        .Cells(ligne, 1).Value = Operation
        .Cells(ligne, 2).Value = montant
        .Cells(ligne, 3).Value = Devise
    End With
    BC_quitter.Visible = True
End Sub

Private Sub BC_quitter_Click()
    End
End Sub`,
  verify:[
   {label:'Démarrage',run:async T=>{await T.start();T.ok('Le cadre est caché au démarrage',!T.vis('CA_operation'),'','CA_operation.Visible = False dans UserForm_Initialize (ou dans ses propriétés).');T.ok('QUITTER est caché au démarrage',!T.vis('BC_quitter'),'','BC_quitter.Visible = False au démarrage.');
     const b=T.c('BD_montant').p;T.ok('Barre : 20 à 400 €, flèches 10 €, clic 50 €',b.Min===20&&b.Max===400&&b.SmallChange===10&&b.LargeChange===50,'',`Min ${b.Min}, Max ${b.Max}, SmallChange ${b.SmallChange}, LargeChange ${b.LargeChange} (attendu 20, 400, 10, 50).`)}},
   {label:'Code secret',run:async T=>{await T.start();await T.type('TB_code','9999');let k=T.n;await T.click('BC_valider');let m=T.since(k);
     T.ok('Mauvais code → message d’erreur, cadre caché',m.length>0&&!T.vis('CA_operation'),'',m.length?'Le cadre apparaît avec un mauvais code.':'Aucun message avec un mauvais code.');
     await T.type('TB_code','123A');await T.click('BC_valider');T.ok('On peut réessayer : le bon code fait apparaître le cadre',T.vis('CA_operation'),'','Après 9999 puis 123A, le cadre reste caché (les essais doivent être illimités).')}},
   {label:'Montant et devises',run:async T=>{await T.start();await T.type('TB_code','123A');await T.click('BC_valider');const cap=()=>txt(T.p('LB_montant','Caption'));
     await T.scroll('BD_montant',120);T.ok('Barre sur 120 → « 120 euros »',/120/.test(cap())&&/euro/i.test(cap()),'',`LB_montant affiche « ${cap()} ».`);
     await T.spin('TP_devise',1);T.ok('▲ → livres : « 102 livres »',/102/.test(cap())&&/livre/i.test(cap()),'',`LB_montant affiche « ${cap()} » (120 × 0,85 = 102).`);
     await T.spin('TP_devise',1);T.ok('▲ → couronnes : « 1344 couronnes »',/1\s?344/.test(cap())&&/couronne/i.test(cap()),'',`LB_montant affiche « ${cap()} » (120 × 11,20 = 1344).`);
     await T.spin('TP_devise',1);T.ok('▲ encore → retour aux euros (boucle)',/euro/i.test(cap())&&/120/.test(cap()),'',`LB_montant affiche « ${cap()} » : astuce Min 0, Max 4 et If TP_devise.Value = 4 Then TP_devise.Value = 1.`);
     await T.spin('TP_devise',-1);T.ok('▼ depuis les euros → couronnes (boucle dans l’autre sens)',/couronne/i.test(cap()),'',`LB_montant affiche « ${cap()} » : If TP_devise.Value = 0 Then TP_devise.Value = 3.`)}},
   {label:'Opérations et historique',run:async T=>{await T.start();await T.type('TB_code','123A');await T.click('BC_valider');await T.scroll('BD_montant',120);await T.spin('TP_devise',1);await T.click('BO_credit');let k=T.n;await T.click('BC_ok');let m=T.since(k);
     T.ok('Créditer 120 € en livres → « votre compte a été crédité de 102 livres »',has(m,/cr[ée]dit[ée].*102.*livre/i),'',`message : ${T.q(m)}.`);
     T.ok('L’opération est écrite dans Historique (ligne 4)',T.cell('A4','Historique')==='crédité'&&num(T.cell('B4','Historique'))===102&&/livre/i.test(txt(T.cell('C4','Historique'))),'',`Ligne 4 : ${T.cell('A4','Historique')??'(vide)'} / ${T.cell('B4','Historique')??'(vide)'} / ${T.cell('C4','Historique')??'(vide)'} (attendu : crédité / 102 / livres). Cherche la première ligne vide avec CurrentRegion.Rows.Count + 1.`);
     T.ok('QUITTER apparaît après l’opération',T.vis('BC_quitter'),'','BC_quitter.Visible = True à la fin de BC_ok_Click.');
     await T.spin('TP_devise',-1);await T.scroll('BD_montant',50);await T.click('BO_debit');k=T.n;await T.click('BC_ok');m=T.since(k);
     T.ok('Débiter 50 € → message « débité de 50 euros » et ligne 5 de l’historique',has(m,/d[ée]bit[ée].*50.*euro/i)&&T.cell('A5','Historique')==='débité'&&num(T.cell('B5','Historique'))===50,'',`message : ${T.q(m)} ; ligne 5 : ${T.cell('A5','Historique')??'(vide)'} / ${T.cell('B5','Historique')??'(vide)'}.`);
     await T.click('BC_quitter');T.ok('QUITTER arrête le programme',T.ended(),'','Écris End dans BC_quitter_Click.')}}]}]},
{id:'acier',ch:6,title:'Bon de commande de barres d’acier',file:'acier.xls → .xlsm',poly:'poly IF1, chapitre 6',
 obj:'Calculs Excel avec recherche par intervalles, puis un UserForm avec objets renommés (TB_longueur…) et Option Explicit.',skills:['RECHERCHEV exacte et approchée','Option Explicit','IsNumeric','écrire et lire des cellules','Format'],
 links:[['Aide « Bon de commande »',M('mod/book/view.php?id=103798')]],dl:[['acier.xls',M('pluginfile.php/225859/mod_folder/content/0/acier.xls')]],
 intro:`<p>Une entreprise vend des barres d’acier. La masse d’un mètre de barre dépend de son diamètre (table Tarif, colonnes A-B). Le prix au kilo dépend de la masse totale commandée : plus on commande, moins c’est cher (table D-E, triée : c’est une recherche par intervalles). Données d’exemple.</p><p><b>Partie Excel</b> (feuille Commande) : masse totale, prix au kg, montant HT, TVA 20 % et TTC.</p><p><b>Partie VBA</b> : un formulaire (objets déjà renommés <code>TB_diametre</code>, <code>TB_longueur</code>, <code>TB_nombre</code>) remplit la commande. Bouton Calculer : si une saisie n’est pas un nombre, un message le dit ; sinon les 3 valeurs sont écrites en Commande!B3:B5 et <code>LB_total</code> affiche « Montant TTC : 370,83 € » (arrondi à 2 décimales). Option Explicit obligatoire.</p>`,
 parts:[{kind:'xl',label:'Partie Excel',file:'acier.xlsm',active:'Commande',data:ACIER_T,cols:5,rows:10,widths:{A:190,D:220},focus:'B6',
   tasks:[
    {id:'masse',cell:'Commande!B6',q:'Masse totale = masse au mètre (selon le diamètre) × longueur × nombre de barres.',sol:'=RECHERCHEV(B3;Tarif!A2:B7;2;FAUX)*B4*B5',hint:'La masse au mètre se lit dans Tarif!A2:B7 avec une recherche EXACTE (FAUX) sur le diamètre.'},
    {id:'prix',cell:'Commande!B7',q:'Prix au kg selon la masse commandée (recherche par intervalles).',sol:'=RECHERCHEV(B6;Tarif!D2:E6;2;VRAI)',hint:'Ici, VRAI : on cherche la tranche « à partir de » dans laquelle tombe la masse.'},
    {id:'ht',cell:'Commande!B8',q:'Montant HT.',sol:'=B6*B7'},
    {id:'tva',cell:'Commande!B9',q:'TVA 20 %.',sol:'=B8*0,2',why:'Mieux encore : mettre le taux dans une cellule et y faire référence.'},
    {id:'ttc',cell:'Commande!B10',q:'Montant TTC.',sol:'=B8+B9'}],
   vary:[{label:'on commande 10 barres de 8 mm de 3 m',set:{Commande:{B3:8,B4:3,B5:10}}},{label:'on commande 60 barres de 20 mm de 12 m',set:{Commande:{B3:20,B4:12,B5:60}}}]},
  {kind:'uf',label:'Partie VBA',file:'acier.xlsm',active:'Commande',data:withSol(ACIER_T,ACIER_SOL),cols:5,rows:10,widths:{A:190,D:220},form:{name:'USF_commande',caption:'Commande de barres',w:380,h:240},
   ctls:[{type:'lbl',name:'LB_d',x:14,y:16,w:150,h:20,p:{Caption:'Diamètre (mm) :'}},{type:'txt',name:'TB_diametre',x:170,y:14,w:90,h:24},{type:'lbl',name:'LB_l',x:14,y:50,w:150,h:20,p:{Caption:'Longueur (m) :'}},{type:'txt',name:'TB_longueur',x:170,y:48,w:90,h:24},
    {type:'lbl',name:'LB_n',x:14,y:84,w:150,h:20,p:{Caption:'Nombre de barres :'}},{type:'txt',name:'TB_nombre',x:170,y:82,w:90,h:24},{type:'cmd',name:'BC_calculer',x:14,y:126,w:110,h:30,p:{Caption:'Calculer'}},{type:'lbl',name:'LB_total',x:14,y:172,w:340,h:22,p:{Caption:''}},{type:'cmd',name:'BC_quitter',x:264,y:200,w:100,h:28,p:{Caption:'QUITTER'}}],
   start:`Option Explicit

Private Sub BC_calculer_Click()

End Sub

Private Sub BC_quitter_Click()
    Unload Me
End Sub`,
   sol:`Option Explicit

Private Sub BC_calculer_Click()
    If Not IsNumeric(TB_diametre.Text) Or Not IsNumeric(TB_longueur.Text) Or Not IsNumeric(TB_nombre.Text) Then
        MsgBox "Les trois saisies doivent être des nombres", vbExclamation
        Exit Sub
    End If
    With Worksheets("Commande")
        .Range("B3").Value = Val(TB_diametre.Text)
        .Range("B4").Value = Val(TB_longueur.Text)
        .Range("B5").Value = Val(TB_nombre.Text)
        LB_total.Caption = "Montant TTC : " & Format(.Range("B10").Value, "0.00") & " €"
    End With
End Sub

Private Sub BC_quitter_Click()
    Unload Me
End Sub`,
   verify:[{label:'Commande 1',run:async T=>{await T.start();await T.type('TB_diametre','12');await T.type('TB_longueur','6');await T.type('TB_nombre','40');await T.click('BC_calculer');
     T.ok('Les saisies sont écrites dans Commande!B3:B5',T.cell('B3')===12&&T.cell('B4')===6&&T.cell('B5')===40,'',`B3:B5 = ${T.cell('B3')} / ${T.cell('B4')} / ${T.cell('B5')} (attendu 12 / 6 / 40). Attention : écris des nombres (Val(…)), pas des textes.`);
     T.ok('LB_total affiche le TTC arrondi : 370,83 €',/370[,.]83/.test(txt(T.p('LB_total','Caption'))),'',`LB_total affiche « ${T.p('LB_total','Caption')} ». Lis Range("B10") après avoir écrit les saisies, et arrondis (Format(…, "0.00") ou Round(…, 2)).`)}},
    {label:'Commande 2',run:async T=>{await T.start();await T.type('TB_diametre','8');await T.type('TB_longueur','3');await T.type('TB_nombre','10');await T.click('BC_calculer');
     T.ok('8 mm, 3 m, 10 barres → 25,60 €',/25[,.]60?\b/.test(txt(T.p('LB_total','Caption'))),'',`LB_total affiche « ${T.p('LB_total','Caption')} » (11,85 kg à 1,80 €/kg = 21,33 € HT, soit 25,60 € TTC).`)}},
    {label:'Saisie incorrecte',run:async T=>{await T.start();await T.type('TB_diametre','12');await T.type('TB_longueur','six');await T.type('TB_nombre','40');const k=T.n;await T.click('BC_calculer');
     T.ok('Longueur « six » → un message, et rien n’est écrit',T.since(k).length>0&&T.cell('B4')===6&&T.cell('B5')===40,'',T.since(k).length?'La feuille a été modifiée malgré l’erreur : sors de la procédure (Exit Sub) après le message.':'Aucun message : teste chaque saisie avec IsNumeric.');
     T.ok('Option Explicit en première ligne',T.R.M.explicit,'','L’énoncé impose Option Explicit.')}}]}]},
{id:'maintenance',ch:6,title:'Gestion de la maintenance de véhicules',file:'maintenance.xls → .xlsm',poly:'poly IF1, chapitre 6',
 obj:'Gérer les vidanges selon le kilométrage, avec des paramètres en références mixtes et une vérification de présence dans une liste.',skills:['références absolues et mixtes','SI imbriqués','boucle de recherche','Exit Do'],
 links:[['Aide « Maintenance de véhicules »',M('mod/book/view.php?id=103799')]],dl:[['maintenance.xls',M('pluginfile.php/225859/mod_folder/content/0/maintenance.xls')]],
 intro:`<p>Une flotte de 8 véhicules (données d’exemple). Les paramètres sont en haut : intervalle entre deux vidanges (C1) et marge d’alerte (C2).</p><p><b>Partie Excel</b></p><ol><li>Colonne D : km parcourus depuis la dernière vidange.</li><li>Colonne E : « Vidange ! » si on a dépassé l’intervalle, « Bientôt » si on est à moins de C2 km, sinon « OK ». Les paramètres doivent être en <b>références absolues</b>.</li><li>Tableau H5:J12 : le km de la prochaine vidange pour chaque véhicule (lignes) et chaque intervalle (colonnes H4:J4). <b>Une seule formule</b> en H5, recopiée à droite puis vers le bas : il faut des <b>références mixtes</b> ($B5 et H$4).</li></ol><p><b>Partie VBA</b> : un formulaire de relevé. On tape une immatriculation et un kilométrage. Enregistrer : si l’immatriculation n’est pas dans la liste, message « Véhicule inconnu » ; sinon le km actuel est mis à jour (refusé s’il est plus petit que l’ancien) et <code>LB_etat</code> affiche l’état calculé par la feuille. « Vidange faite » recopie le km actuel dans le km de dernière vidange.</p>`,
 parts:[{kind:'xl',label:'Partie Excel',file:'maintenance.xlsm',active:'Parc',data:PARC,cols:10,rows:12,widths:{A:150,B:130,C:90,D:130,E:90,G:130},focus:'D5',
   tasks:[
    {id:'d',cell:'Parc!D5',fill:'D12',q:'Km depuis la dernière vidange.',sol:'=C5-B5'},
    {id:'e',cell:'Parc!E5',fill:'E12',q:'État : « Vidange ! », « Bientôt » ou « OK ».',sol:'=SI(D5>=$C$1;"Vidange !";SI(D5>=$C$1-$C$2;"Bientôt";"OK"))',hint:'Deux SI imbriqués. Teste d’abord le cas le plus grave. $C$1 et $C$2 restent fixes pendant la recopie.'},
    {id:'h',cell:'Parc!H5',fill:'J12',q:'Km de la prochaine vidange = km dernière vidange + intervalle de la colonne.',sol:'=$B5+H$4',hint:'En recopiant à droite, la colonne B doit rester fixe ($B) mais pas la ligne ; en recopiant vers le bas, la ligne 4 doit rester fixe (H$4) mais pas la colonne. Tape la formule en H5, sélectionne H5:J5 → « Recopier à droite », puis H5:J12 → « Recopier vers le bas ».',why:'C’est le cas typique des références mixtes : un $ devant la lettre OU devant le chiffre.'}],
   vary:[{label:'l’intervalle passe à 20 000 km et l’alerte à 2 000 km',set:{Parc:{C1:20000,C2:2000}}},{label:'les intervalles du tableau changent',set:{Parc:{H4:5000,J4:30000,B9:70000}}}]},
  {kind:'uf',label:'Partie VBA',file:'maintenance.xlsm',active:'Parc',data:withSol(PARC,PARC_SOL,{'Parc!D5':'D12','Parc!E5':'E12','Parc!H5':'J12'}),cols:10,rows:12,widths:{A:150,B:130,C:90,D:130,E:90,G:130},form:{name:'USF_releve',caption:'Relevé kilométrique',w:380,h:220},
   ctls:[{type:'lbl',name:'LB_i',x:14,y:16,w:150,h:20,p:{Caption:'Immatriculation :'}},{type:'txt',name:'TB_immat',x:170,y:14,w:120,h:24},{type:'lbl',name:'LB_k',x:14,y:50,w:150,h:20,p:{Caption:'Km actuel :'}},{type:'txt',name:'TB_km',x:170,y:48,w:120,h:24},
    {type:'cmd',name:'BC_enregistrer',x:14,y:90,w:120,h:30,p:{Caption:'Enregistrer'}},{type:'cmd',name:'BC_vidange',x:146,y:90,w:120,h:30,p:{Caption:'Vidange faite'}},{type:'lbl',name:'LB_etat',x:14,y:136,w:340,h:22,p:{Caption:''}},{type:'cmd',name:'BC_quitter',x:264,y:180,w:100,h:28,p:{Caption:'QUITTER'}}],
   start:`Option Explicit

' Renvoie le numéro de ligne du véhicule dans la feuille Parc (0 s'il n'existe pas)
Private Function LigneVehicule(immat As String) As Integer

End Function

Private Sub BC_enregistrer_Click()

End Sub

Private Sub BC_vidange_Click()

End Sub

Private Sub BC_quitter_Click()
    Unload Me
End Sub`,
   sol:`Option Explicit

Private Function LigneVehicule(immat As String) As Integer
    Dim i As Integer
    i = 5
    LigneVehicule = 0
    Do While Worksheets("Parc").Cells(i, 1).Value <> ""
        If UCase(Worksheets("Parc").Cells(i, 1).Value) = UCase(Trim(immat)) Then
            LigneVehicule = i
            Exit Do
        End If
        i = i + 1
    Loop
End Function

Private Sub BC_enregistrer_Click()
    Dim ligne As Integer
    ligne = LigneVehicule(TB_immat.Text)
    If ligne = 0 Then
        MsgBox "Véhicule inconnu", vbExclamation
    ElseIf Not IsNumeric(TB_km.Text) Then
        MsgBox "Le kilométrage doit être un nombre", vbExclamation
    ElseIf Val(TB_km.Text) < Worksheets("Parc").Cells(ligne, 3).Value Then
        MsgBox "Le kilométrage ne peut pas diminuer", vbExclamation
    Else
        Worksheets("Parc").Cells(ligne, 3).Value = Val(TB_km.Text)
        LB_etat.Caption = "État : " & Worksheets("Parc").Cells(ligne, 5).Value
    End If
End Sub

Private Sub BC_vidange_Click()
    Dim ligne As Integer
    ligne = LigneVehicule(TB_immat.Text)
    If ligne = 0 Then
        MsgBox "Véhicule inconnu", vbExclamation
    Else
        Worksheets("Parc").Cells(ligne, 2).Value = Worksheets("Parc").Cells(ligne, 3).Value
        LB_etat.Caption = "État : " & Worksheets("Parc").Cells(ligne, 5).Value
    End If
End Sub

Private Sub BC_quitter_Click()
    Unload Me
End Sub`,
   verify:[{label:'Véhicule inconnu',run:async T=>{await T.start();await T.type('TB_immat','ZZ-999-ZZ');await T.type('TB_km','10000');const k=T.n;await T.click('BC_enregistrer');const m=T.since(k);
      T.ok('Immatriculation absente → « Véhicule inconnu »',has(m,/inconnu|introuvable|n.existe pas|absent/i),'',`message : ${T.q(m)}.`)}},
    {label:'Relevé',run:async T=>{await T.start();await T.type('TB_immat','CD-456-EF');await T.type('TB_km','61800');await T.click('BC_enregistrer');
      T.ok('Le km actuel de CD-456-EF (ligne 6) passe à 61 800',T.cell('C6')===61800,'',`Parc!C6 contient ${T.cell('C6')} : parcours la colonne A pour trouver la ligne du véhicule, puis écris Val(TB_km.Text) en colonne C.`);
      T.ok('LB_etat affiche l’état calculé par la feuille (Vidange !)',/vidange/i.test(txt(T.p('LB_etat','Caption'))),'',`LB_etat affiche « ${T.p('LB_etat','Caption')} » : lis Cells(ligne, 5) après avoir écrit le km.`);
      await T.click('BC_vidange');T.ok('« Vidange faite » : km dernière vidange = km actuel, état OK',T.cell('B6')===61800&&/ok/i.test(txt(T.p('LB_etat','Caption'))),'',`Parc!B6 = ${T.cell('B6')}, LB_etat = « ${T.p('LB_etat','Caption')} ».`)}},
    {label:'Contrôles',run:async T=>{await T.start();await T.type('TB_immat','AB-123-CD');await T.type('TB_km','50000');const k=T.n;await T.click('BC_enregistrer');
      T.ok('Un km plus petit que l’ancien est refusé',T.since(k).length>0&&T.cell('C5')===55800,'',`Parc!C5 = ${T.cell('C5')} (il valait 55 800).`);
      await T.type('TB_immat','IJ-345-KL');await T.type('TB_km','12000');await T.click('BC_enregistrer');
      T.ok('Un autre véhicule (IJ-345-KL, ligne 9) est bien trouvé',T.cell('C9')===12000,'',`Parc!C9 = ${T.cell('C9')}.`)}}]}]},
{id:'cinema',ch:6,title:'Cinéma',file:'cinéma.xls → .xlsm',poly:'poly IF1, chapitre 6',
 obj:'Feuilles facture et compta, UserForm avec tarifs normaux et spéciaux (cadres, cases à cocher, boutons d’option).',skills:['Frame','OptionButton','CheckBox','lire une feuille de tarifs','écrire dans plusieurs feuilles'],
 links:[['Aide « Cinéma »',M('mod/book/view.php?id=103800')]],dl:[['cinéma.xls',M('pluginfile.php/225859/mod_folder/content/0/cin%C3%A9ma.xls')]],
 intro:`<p>La caisse d’un cinéma (prix d’exemple dans la feuille Tarifs). Le caissier choisit un tarif (Normal, Réduit, Enfant), un nombre de places et des options (séance 3D : +2 € par place ; pop-corn : 5,50 € une fois), puis :</p><ol><li><b>Ajouter</b> : si aucun tarif n’est choisi ou si le nombre de places n’est pas un entier positif, un message. Sinon une ligne s’ajoute dans la feuille Facture (tarif, places, prix unitaire lu dans Tarifs, options, montant) et <code>LB_total</code> affiche le total de la facture.</li><li><b>Encaisser</b> : le total s’ajoute à la recette (Compta!B2), le nombre de places à Compta!B3, un message affiche le total encaissé, puis la facture est vidée (sauf la ligne de titres) et le total revient à 0.</li></ol><p>Les prix sont <b>lus dans la feuille Tarifs</b>, pas écrits dans le code : si un prix change, le programme doit suivre.</p>`,
 parts:[{kind:'uf',file:'cinema.xlsm',active:'Facture',data:CINE,cols:5,rows:8,widths:{A:200,D:140},form:{name:'USF_caisse',caption:'Caisse du cinéma',w:430,h:300},
  ctls:[{type:'frm',name:'CA_tarif',x:12,y:10,w:190,h:104,p:{Caption:'Tarif'}},{type:'opt',name:'BO_normal',x:24,y:30,w:160,h:20,p:{Caption:'Normal'}},{type:'opt',name:'BO_reduit',x:24,y:56,w:160,h:20,p:{Caption:'Réduit (étudiant)'}},{type:'opt',name:'BO_enfant',x:24,y:82,w:160,h:20,p:{Caption:'Enfant (- 14 ans)'}},
   {type:'frm',name:'CA_options',x:216,y:10,w:200,h:78,p:{Caption:'Options'}},{type:'chk',name:'CC_3d',x:228,y:30,w:180,h:20,p:{Caption:'Séance 3D (+2 €/place)'}},{type:'chk',name:'CC_popcorn',x:228,y:56,w:180,h:20,p:{Caption:'Pop-corn (5,50 €)'}},
   {type:'lbl',name:'LB_p',x:12,y:130,w:130,h:20,p:{Caption:'Nombre de places :'}},{type:'txt',name:'TB_places',x:146,y:126,w:60,h:24},{type:'cmd',name:'BC_ajouter',x:216,y:122,w:96,h:30,p:{Caption:'Ajouter'}},
   {type:'lbl',name:'LB_total',x:12,y:176,w:300,h:24,p:{Caption:'Total : 0 €'}},{type:'cmd',name:'BC_encaisser',x:12,y:214,w:120,h:32,p:{Caption:'Encaisser'}},{type:'cmd',name:'BC_quitter',x:316,y:256,w:100,h:30,p:{Caption:'QUITTER'}}],
  start:`Option Explicit
Dim Total As Double
Dim NbPlaces As Integer

Private Sub BC_ajouter_Click()

End Sub

Private Sub BC_encaisser_Click()

End Sub

Private Sub BC_quitter_Click()
    Unload Me
End Sub`,
  sol:`Option Explicit
Dim Total As Double
Dim NbPlaces As Integer

Private Sub BC_ajouter_Click()
    Dim lt As Integer, ligne As Long, n As Integer
    Dim prix As Double, montant As Double, options As String
    If BO_normal.Value Then
        lt = 2
    ElseIf BO_reduit.Value Then
        lt = 3
    ElseIf BO_enfant.Value Then
        lt = 4
    Else
        MsgBox "Choisis un tarif", vbExclamation
        Exit Sub
    End If
    If Not IsNumeric(TB_places.Text) Then
        MsgBox "Le nombre de places doit être un nombre", vbExclamation
        Exit Sub
    End If
    n = Val(TB_places.Text)
    If n <= 0 Then
        MsgBox "Le nombre de places doit être positif", vbExclamation
        Exit Sub
    End If
    prix = Worksheets("Tarifs").Cells(lt, 2).Value
    montant = n * prix
    If CC_3d.Value Then
        montant = montant + n * Worksheets("Tarifs").Range("B5").Value
        options = "3D"
    End If
    If CC_popcorn.Value Then
        montant = montant + Worksheets("Tarifs").Range("B6").Value
        options = Trim(options & " pop-corn")
    End If
    With Worksheets("Facture")
        ligne = .Range("A1").CurrentRegion.Rows.Count + 1
        .Cells(ligne, 1).Value = Worksheets("Tarifs").Cells(lt, 1).Value
        .Cells(ligne, 2).Value = n
        .Cells(ligne, 3).Value = prix
        .Cells(ligne, 4).Value = options
        .Cells(ligne, 5).Value = montant
    End With
    Total = Total + montant
    NbPlaces = NbPlaces + n
    LB_total.Caption = "Total : " & Total & " €"
End Sub

Private Sub BC_encaisser_Click()
    With Worksheets("Compta")
        .Range("B2").Value = .Range("B2").Value + Total
        .Range("B3").Value = .Range("B3").Value + NbPlaces
    End With
    MsgBox "Total encaissé : " & Total & " €", vbInformation
    Worksheets("Facture").Range("A2:E100").ClearContents
    Total = 0
    NbPlaces = 0
    LB_total.Caption = "Total : 0 €"
End Sub

Private Sub BC_quitter_Click()
    Unload Me
End Sub`,
  verify:[{label:'Erreurs de saisie',run:async T=>{await T.start();await T.type('TB_places','2');let k=T.n;await T.click('BC_ajouter');
     T.ok('Sans tarif choisi → un message, rien dans la facture',T.since(k).length>0&&(T.cell('A2','Facture')==null||T.cell('A2','Facture')===''),'',T.since(k).length?'Une ligne a été ajoutée malgré tout : sors avec Exit Sub après le message.':'Aucun message quand aucun tarif n’est coché.');
     await T.click('BO_normal');await T.type('TB_places','deux');k=T.n;await T.click('BC_ajouter');
     T.ok('Places « deux » → un message, rien dans la facture',T.since(k).length>0&&(T.cell('A2','Facture')==null||T.cell('A2','Facture')===''),'','Teste TB_places.Text avec IsNumeric.')}},
    {label:'Une facture',run:async T=>{await T.start();await T.click('BO_normal');await T.type('TB_places','2');await T.click('CC_3d');await T.click('BC_ajouter');
     T.ok('2 places Normal en 3D → ligne 2 de la facture : 27 €',num(T.cell('E2','Facture'))===27&&num(T.cell('B2','Facture'))===2&&/normal/i.test(txt(T.cell('A2','Facture'))),'',`Facture ligne 2 : ${['A2','B2','C2','D2','E2'].map(a=>T.cell(a,'Facture')??'(vide)').join(' / ')} (attendu : Normal / 2 / 11,5 / 3D / 27).`);
     await T.click('CC_3d');await T.click('BO_enfant');await T.type('TB_places','1');await T.click('CC_popcorn');await T.click('BC_ajouter');
     T.ok('1 place Enfant + pop-corn → ligne 3 : 11,50 €',num(T.cell('E3','Facture'))===11.5,'',`Facture E3 = ${T.cell('E3','Facture')??'(vide)'} (6 + 5,50 = 11,50).`);
     T.ok('LB_total affiche 38,5',/38[,.]5/.test(txt(T.p('LB_total','Caption'))),'',`LB_total affiche « ${T.p('LB_total','Caption')} ».`);
     const k=T.n;await T.click('BC_encaisser');
     T.ok('Encaisser : recette = 38,5 et 3 places dans Compta',num(T.cell('B2','Compta'))===38.5&&num(T.cell('B3','Compta'))===3,'',`Compta!B2 = ${T.cell('B2','Compta')}, B3 = ${T.cell('B3','Compta')}.`);
     T.ok('Un message affiche le total encaissé',has(T.since(k),/38[,.]5/),'',`message : ${T.q(T.since(k))}.`);
     T.ok('La facture est vidée (titres gardés) et le total revient à 0',(T.cell('A2','Facture')==null||T.cell('A2','Facture')==='')&&T.cell('A1','Facture')==='Tarif'&&/\b0\b/.test(txt(T.p('LB_total','Caption'))),'','Efface Facture!A2:E… (pas la ligne 1) et remets le total à 0.')}},
    {label:'Prix lus dans la feuille',run:async T=>{await T.start();T.R.book.s('Tarifs',3,2,9,false);await T.click('BO_reduit');await T.type('TB_places','2');await T.click('BC_ajouter');
     T.ok('Si le tarif Réduit passe à 9 €, 2 places coûtent 18 €',num(T.cell('E2','Facture'))===18,'',`Facture E2 = ${T.cell('E2','Facture')??'(vide)'} : lis le prix dans Worksheets("Tarifs") au lieu de l’écrire dans le code.`)}}]}]},
{id:'copies',ch:6,title:'Correction de copies',file:'correction_copies.xls',poly:'poly IF1, chapitre 6',info:true,
 obj:'Une partie Excel puis une partie VBA.',skills:[],links:[['Dépôt « Correction de copies »',M('mod/assign/view.php?id=104536')]],dl:[['correction_copies.xls',M('pluginfile.php/225859/mod_folder/content/0/correction_copies.xls')]],
 intro:`<p>L’énoncé complet est dans le poly (chapitre 6) et le fichier de départ sur Moodle ; ta fiche n’en donne pas le détail. C’est un devoir à déposer : fais-le sur le vrai fichier.</p><p>Envoie-moi l’énoncé (poly ou capture) et je te prépare une version interactive pour t’entraîner avant.</p>`},
{id:'mastermind',ch:6,title:'Mastermind',file:'nouveau classeur',poly:'poly IF1, chapitre 6',
 obj:'Tout en VBA : choix du niveau, tirage, 4 cases, validation et numéro d’essai.',skills:['InputBox','Rnd et Int','tableaux','boucles imbriquées','Interior.Color','variable globale'],
 links:[['Aide « Mastermind »',M('mod/book/view.php?id=104760')]],dl:[],
 intro:`<p>Le classeur a deux feuilles : <b>tirage</b> (la combinaison secrète en B2:E2) et <b>propositions</b> (une ligne par essai : l’essai n est sur la ligne n + 1, les 4 nombres en B:E, les résultats en F:G).</p><ol><li><code>NouvellePartie</code> : demande le niveau avec une InputBox (4, 6 ou 8 couleurs ; sinon un message et on s’arrête). Tire 4 nombres entre 1 et le niveau dans tirage!B2:E2 (<code>Int(Rnd * niveau) + 1</code>), efface les anciennes propositions (A2:G20, couleurs comprises) et écrit 1 en propositions!A2.</li><li><code>Valider</code> : lit la proposition de l’essai en cours, écrit en F le nombre de <b>bien placés</b> et en G le nombre de <b>mal placés</b> (bonne couleur, mauvaise place), colorie en vert les cases bien placées. Si les 4 sont bien placés : un message « Gagné en n essais ». Sinon, on passe à l’essai suivant : son numéro est écrit en colonne A de la ligne suivante.</li></ol><p>Pour jouer ici : lance NouvellePartie, tape tes 4 nombres dans la ligne de l’essai (barre de formule), puis lance Valider.</p>`,
 parts:[{kind:'mod',file:'Mastermind.xlsm',active:'propositions',proc:'NouvellePartie',cols:7,rows:12,widths:{A:60,F:100,G:100},
  data:{tirage:rows('tirage',1,[['Combinaison secrète','Case 1','Case 2','Case 3','Case 4']]),propositions:rows('propositions',1,[['Essai','Case 1','Case 2','Case 3','Case 4','Bien placés','Mal placés']])},
  start:`Option Explicit
Dim Essai As Integer
Dim Niveau As Integer

Sub NouvellePartie()

End Sub

Sub Valider()

End Sub`,
  sol:`Option Explicit
Dim Essai As Integer
Dim Niveau As Integer

Sub NouvellePartie()
    Dim j As Integer
    Niveau = Val(InputBox("Niveau : nombre de couleurs (4, 6 ou 8)", "Mastermind"))
    If Niveau <> 4 And Niveau <> 6 And Niveau <> 8 Then
        MsgBox "Le niveau doit être 4, 6 ou 8", vbExclamation
        Exit Sub
    End If
    Randomize
    For j = 2 To 5
        Worksheets("tirage").Cells(2, j).Value = Int(Rnd * Niveau) + 1
    Next j
    Worksheets("propositions").Range("A2:G20").Clear
    Essai = 1
    Worksheets("propositions").Range("A2").Value = Essai
End Sub

Sub Valider()
    Dim j As Integer, k As Integer, ligne As Integer, bien As Integer, communs As Integer
    Dim S(1 To 4) As Integer, P(1 To 4) As Integer, pris(1 To 4) As Boolean
    ligne = Essai + 1
    For j = 1 To 4
        S(j) = Worksheets("tirage").Cells(2, j + 1).Value
        P(j) = Worksheets("propositions").Cells(ligne, j + 1).Value
        If S(j) = P(j) Then
            bien = bien + 1
            Worksheets("propositions").Cells(ligne, j + 1).Interior.Color = vbGreen
        End If
    Next j
    ' couleurs communes (sans compter deux fois la même case du tirage)
    For j = 1 To 4
        For k = 1 To 4
            If Not pris(k) And P(j) = S(k) Then
                pris(k) = True
                communs = communs + 1
                Exit For
            End If
        Next k
    Next j
    Worksheets("propositions").Cells(ligne, 6).Value = bien
    Worksheets("propositions").Cells(ligne, 7).Value = communs - bien
    If bien = 4 Then
        MsgBox "Gagné en " & Essai & " essais !", vbInformation
    Else
        Essai = Essai + 1
        Worksheets("propositions").Cells(Essai + 1, 1).Value = Essai
    End If
End Sub`,
  tests:[
   {label:'NouvellePartie : niveau 6 → 4 nombres entre 1 et 6 dans tirage!B2:E2',inputs:['6'],steps:[{proc:'NouvellePartie'}],check:X=>{for(const a of ['B2','C2','D2','E2']){const v=X.v(a,'tirage');if(!(Number.isInteger(v)&&v>=1&&v<=6))return `tirage!${a} contient ${v??'(rien)'} : il faut un entier entre 1 et 6 (Int(Rnd * Niveau) + 1).`}return X.v('A2','propositions')===1?null:'propositions!A2 devrait contenir 1 (premier essai).'}},
   {label:'NouvellePartie : niveau 5 refusé (message, pas de tirage)',inputs:['5'],steps:[{proc:'NouvellePartie'}],check:X=>X.msgs.filter(m=>!/^\[InputBox\]/.test(m)).length&&(X.v('B2','tirage')==null)?null:'Avec le niveau 5, il faut un message et aucun tirage (Exit Sub).'},
   {label:'Valider : 1 bien placé et 2 mal placés',inputs:['6'],steps:[{proc:'NouvellePartie'},{set:{'tirage!B2':1,'tirage!C2':2,'tirage!D2':3,'tirage!E2':4,'propositions!B2':1,'propositions!C2':3,'propositions!D2':2,'propositions!E2':6}},{proc:'Valider'}],
    check:X=>{const f=X.v('F2','propositions'),g=X.v('G2','propositions');if(f!==1)return `F2 (bien placés) = ${f??'(rien)'} au lieu de 1.`;if(g!==2)return `G2 (mal placés) = ${g??'(rien)'} au lieu de 2 (le 3 et le 2 sont dans le tirage, mais pas à cette place).`;return X.v('A3','propositions')===2?null:'propositions!A3 devrait contenir 2 (numéro de l’essai suivant).'}},
   {label:'Valider : une couleur répétée ne compte qu’une fois',inputs:['4'],steps:[{proc:'NouvellePartie'},{set:{'tirage!B2':1,'tirage!C2':1,'tirage!D2':2,'tirage!E2':2,'propositions!B2':2,'propositions!C2':2,'propositions!D2':2,'propositions!E2':1}},{proc:'Valider'}],
    check:X=>{const f=X.v('F2','propositions'),g=X.v('G2','propositions');return f===1&&g===2?null:`Tirage 1 1 2 2, proposition 2 2 2 1 : attendu 1 bien placé (la case 3) et 2 mal placés, obtenu ${f??'?'} et ${g??'?'}. Marque les cases du tirage déjà comptées.`}},
   {label:'Valider : gagné au 2e essai, cases vertes',inputs:['6'],steps:[{proc:'NouvellePartie'},{set:{'tirage!B2':5,'tirage!C2':1,'tirage!D2':6,'tirage!E2':2,'propositions!B2':1,'propositions!C2':1,'propositions!D2':1,'propositions!E2':1}},{proc:'Valider'},{set:{'propositions!B3':5,'propositions!C3':1,'propositions!D3':6,'propositions!E3':2}},{proc:'Valider'}],
    check:X=>{if(X.v('F3','propositions')!==4)return `F3 = ${X.v('F3','propositions')??'(rien)'} au lieu de 4.`;if(!X.msgs.some(m=>/gagn/i.test(m)&&/2/.test(m)))return `Pas de message « Gagné en 2 essais » (messages : ${X.msgs.join(' / ')||'aucun'}).`;for(const a of ['B3','C3','D3','E3'])if(X.style(a,'propositions').bg!==65280)return `${a} n’est pas verte : Cells(…).Interior.Color = vbGreen.`;return X.style('C2','propositions').bg===65280&&X.style('B2','propositions').bg!==65280?null:'Au 1er essai, seule la case C2 (le 1 bien placé, 2e case) devait être verte.'}}]}]},
/* ===== SPÉCIAL PARTIEL B ===== */
{id:'quiz1',ch:'B',title:'Révisions 1 : quiz VBA-Excel',file:'',poly:'Moodle',info:true,
 obj:'Le quiz de révision du partiel B, sur Moodle.',skills:[],links:[['Ouvrir le quiz',M('mod/quiz/view.php?id=104360')]],dl:[],
 intro:`<p>Ce quiz se fait sur Moodle. Pour t’échauffer avant, refais les quiz des stations IF1B de l’app (onglet Quiz).</p>`},
{id:'horloge',ch:'B',title:'Révisions 2 : l’horloge éridienne',file:'',poly:'Moodle',info:true,
 obj:'Exercice récapitulatif en 8 paragraphes de difficulté croissante : UserForm, Cells/Range, For/Next, With, portée des variables.',skills:['UserForm','Cells / Range','For … Next','With','portée des variables'],links:[['Ouvrir l’exercice',M('mod/book/view.php?id=134170')]],dl:[],
 intro:`<p>L’énoncé est sur Moodle (8 paragraphes). Ta fiche ne le détaille pas : fais-le sur Moodle, paragraphe par paragraphe.</p><p>Tout ce qu’il demande s’entraîne ici : With et Cells dans « Interface bancaire » et « Maintenance », For/Next dans « Boucles » et « Mastermind », la portée des variables dans « Compteur 1 » et « Compteur 2 ». Envoie-moi l’énoncé si tu veux une version interactive.</p>`},
{id:'entrainement',ch:'B',title:'Entraînement partiel B (Vendée Globe)',file:'sujet_entrainement_XLVBA.xlsm',poly:'Moodle',info:true,
 obj:'Le sujet d’entraînement : questions Excel (dont une recherche à 2 critères, jour et rang) puis VBA. Corrigé sur la page Moodle.',skills:['recherche à 2 critères','UserForm','InputBox','boucles'],
 links:[['Page « Entraînement partiel B »',M('mod/book/view.php?id=128078')]],dl:[['sujet_entrainement_XLVBA.xlsm',M('pluginfile.php/336841/mod_resource/content/2/sujet_entrainement_XLVBA.xlsm')],['feuille_énoncé_entrainement.pdf',M('pluginfile.php/336837/mod_resource/content/2/feuille_%C3%A9nonc%C3%A9_entrainement.pdf')]],
 app:[['Atelier Excel du sujet','#if1b-x1-atelier'],['Atelier VBA du sujet','#if1b-x2-atelier']],
 intro:`<p>Ce sujet est déjà entièrement interactif dans l’app : le classeur Vendée Globe avec tes formules vérifiées, et le UserForm en pas à pas. Garde-le pour la veille du partiel, comme le propose ta fiche, et relis les chapitres 4 et 5 du poly avant.</p>`}
];
const CH={4:{t:'Chapitre 4 · Excel',s:'Formules, recherches et première macro',res:[['Préparation CC Excel (quiz)',M('mod/quiz/view.php?id=103618')],['Fiche : Fonctions Excel',M('mod/glossary/view.php?id=102239')],['Fiche : Contrôle de saisie',M('mod/page/view.php?id=102486')],['Fiche : Les macros',M('mod/page/view.php?id=102564')],['Exercices complémentaires',M('mod/book/view.php?id=102285')]]},
  5:{t:'Chapitre 5 · VBA',s:'UserForm, variables, procédures et boucles',res:[['Test VBA Introduction',M('mod/quiz/view.php?id=112124')],['Test VBA Excel',M('mod/quiz/view.php?id=112711')],['Préparation CC-VBA',M('mod/quiz/view.php?id=127756')],['VBA_INTRO_ETUDIANT.xlsm',M('pluginfile.php/276946/mod_resource/content/1/VBA_INTRO_ETUDIANT.xlsm')],['VBA_EXCEL_ETUDIANT.xlsm',M('pluginfile.php/277599/mod_resource/content/3/VBA_EXCEL_ETUDIANT.xlsm')]]},
  6:{t:'Chapitre 6 · VBA + Excel',s:'Des formulaires qui travaillent avec les feuilles',res:[['Activer les macros (aide)',M('mod/resource/view.php?id=112852')]]},
  B:{t:'Spécial partiel B',s:'Les ressources de révision du partiel',res:[['Poly IF1 2026 (PDF, 10,8 Mo)',M('pluginfile.php/270933/mod_resource/content/6/IF1_A2026_poly.pdf')],['Dossier des fichiers d’exercices (ZIP)',M('mod/folder/download_folder.php?id=91331')]]}};
const PLAN=[
 {from:'2026-12-15',to:'2026-12-16',label:'Mar 15 – Mer 16 déc',todo:'Excel : relis le poly ch. 4, refais Fonctions d’extraction et la recherche multi-critères, puis le quiz Préparation CC Excel.',ex:['extraction','paul']},
 {from:'2026-12-17',to:'2026-12-18',label:'Jeu 17 – Ven 18 déc',todo:'VBA de base : relis le poly ch. 5, refais Compteur 1, Procédures et fonctions, Boucles et Compteur 2.',ex:['compteur1','procedures','boucles','compteur2']},
 {from:'2026-12-19',to:'2026-12-20',label:'Sam 19 – Dim 20 déc',todo:'Refais les tests VBA Introduction et VBA Excel, puis le quiz Préparation CC-VBA.',ex:['interface1']},
 {from:'2026-12-21',to:'2026-12-27',label:'21 – 27 déc',todo:'Chapitre 6 : un exercice par jour, sans l’aide d’abord.',ex:['banque','acier','maintenance','cinema','copies']},
 {from:'2026-12-28',to:'2026-12-30',label:'28 – 30 déc',todo:'Mastermind, puis le quiz Révisions 1 VBA-Excel.',ex:['mastermind','quiz1']},
 {from:'2026-12-31',to:'2027-01-02',label:'31 déc – 2 janv',todo:'L’horloge éridienne (Révisions 2), paragraphes 1 à 8.',ex:['horloge']},
 {from:null,to:null,label:'Veille du partiel',todo:'Entraînement partiel B et relecture de ses rappels.',ex:['entrainement']}];
return {EX,CH,PLAN,rows,withSol}
})();

/* ===== Entraînement IF1B : pages (vue d'ensemble, exercice) ===== */
const Lab=(()=>{
const {EX,CH,PLAN}=LabD;
const KIND={xl:['Formules Excel','table'],mod:['Macro VBA','code'],uf:['UserForm','app']};
const S=()=>{const s=Store.s.lab||(Store.s.lab={ex:{}});s.ex=s.ex||{};return s};
const exS=id=>{const s=S();return s.ex[id]||(s.ex[id]={p:{}})};
let svT=0;const save=()=>{clearTimeout(svT);svT=setTimeout(()=>Store.save(),600)};
const done=id=>{const e=S().ex[id];return !!(e&&(e.done||e.manual))};
const started=id=>{const e=S().ex[id];return !!(e&&Object.values(e.p||{}).some(p=>p&&((p.code!=null)||Object.keys(p.cells||{}).length||p.done)))};
const nDone=()=>EX.filter(e=>done(e.id)).length;
const ext=(t,u,cls='')=>`<a class="${cls}" href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}<span class="lb-ext" aria-hidden="true">↗</span></a>`;
const chLabel=c=>c==='B'?'Partiel B':'Chap. '+c;
const kinds=e=>e.info?'<span class="lb-k info">Sur Moodle</span>':[...new Set(e.parts.map(p=>p.kind))].map(k=>`<span class="lb-k ${k}">${KIND[k][0]}</span>`).join('');
function card(e){const d=done(e.id),s=started(e.id);
  return `<article class="lb-card${d?' done':''}"><div class="lb-ctop"><span class="lb-st" aria-label="${d?'réussi':s?'commencé':'à faire'}">${d?'✓':s?'…':''}</span>${kinds(e)}</div>
   <h3><a href="#if1b-lab-${e.id}">${esc(e.title)}</a></h3>${e.file?`<p class="lb-file">${esc(e.file)}</p>`:''}<p class="lb-obj">${esc(e.obj)}</p>
   ${e.skills&&e.skills.length?`<div class="lb-skills">${e.skills.slice(0,5).map(x=>`<span>${esc(x)}</span>`).join('')}</div>`:''}
   <div class="lb-cact"><a class="btn small${e.info?'':' lb-go'}" href="#if1b-lab-${e.id}">${e.info?'Voir':d?'Refaire':s?'Continuer':'S’entraîner'}</a>${(e.links||[]).slice(0,1).map(([t,u])=>ext('Moodle',u,'lb-mdl')).join('')}</div></article>`}
function planHTML(){const today=todayISO();
  return `<div class="lb-plan" role="table" aria-label="Planning IF1B">${PLAN.map(p=>{const cur=p.from&&today>=p.from&&today<=p.to;const all=p.ex.every(done);
    return `<div class="lb-prow${cur?' now':''}${all?' ok':''}" role="row"><div class="lb-pd" role="cell"><b>${esc(p.label)}</b>${cur?'<span class="lb-now">aujourd’hui</span>':''}</div><div role="cell"><p>${esc(p.todo)}</p><div class="lb-pex">${p.ex.map(id=>{const e=EX.find(x=>x.id===id);return `<a href="#if1b-lab-${id}" class="${done(id)?'ok':''}">${done(id)?'✓ ':''}${esc(e.title)}</a>`}).join('')}</div></div></div>`}).join('')}</div>`}
function filesHTML(){const L=[['Poly IF1 2026 (PDF, 10,8 Mo)','Tous les énoncés',CH.B.res[0][1]],['Dossier complet des fichiers d’exercices (ZIP)','Tous les exercices',CH.B.res[1][1]]];
  for(const e of EX)for(const [t,u] of e.dl||[])L.push([t,e.title,u]);
  L.push(['VBA_INTRO_ETUDIANT.xlsm','Test VBA Introduction',CH[5].res[3][1]],['VBA_EXCEL_ETUDIANT.xlsm','Test VBA Excel',CH[5].res[4][1]]);
  return `<div class="lb-files">${L.map(([t,w,u])=>`<div class="lb-frow"><span>${ext(t,u)}</span><span class="small muted">${esc(w)}</span></div>`).join('')}</div>
   <p class="small muted" style="margin-top:10px">Il faut être connecté à Moodle pour que ces liens marchent. Un fichier .xls qui contient des macros doit être réenregistré en .xlsm avant de commencer, puis il faut activer les macros à l’ouverture (${ext('aide',CH[6].res[0][1])}).</p>`}
function viewAll(v){const n=nDone(),N=EX.length;
  v.innerHTML=`<section class="band c-if1b lb-top"><div class="wrap">
   <div class="crumb"><a href="#accueil">Plan</a>›<a href="#if1b">IF1B</a>›<span>Entraînement Excel + VBA</span></div>
   <div class="lb-hero"><div><h1>Entraînement Excel + VBA</h1><p class="lede">Les exercices de ta fiche « Révisions Partiel B ». Comme dans ton cours interactif : un éditeur VBA qui exécute vraiment ton code (pas à pas, MsgBox, InputBox), un classeur qui calcule tes formules, des formulaires qu’on lance, et « Vérifier » qui teste ton travail sur plusieurs cas, comme le prof.</p></div>
    <div class="lb-prog"><b>${n} / ${N}</b><span>exercice${n>1?'s':''} réussi${n>1?'s':''}</span><div class="lb-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${N}" aria-valuenow="${n}"><i style="width:${Math.round(n/N*100)}%"></i></div></div></div>
   <div class="lb-date">${ic('cal')}<span><b>Partiel B : date pas encore publiée.</b> Le planning Moodle dit seulement « début de semaine 15 (avant le Partiel B) » : sans doute la 1re semaine de janvier. Vérifie ton emploi du temps ou demande à D. Dubaj.</span></div>
   <nav class="lb-jump" aria-label="Aller à">${[4,5,6,'B'].map(c=>`<button type="button" class="chipbtn" data-jump="lb-ch${c}">${esc(CH[c].t)}</button>`).join('')}<button type="button" class="chipbtn" data-jump="lb-plan">Planning</button><button type="button" class="chipbtn" data-jump="lb-files">Fichiers</button></nav>
  </div></section>
  <section class="band tight lab"><div class="wrap">
   ${[4,5,6,'B'].map(c=>{const L=EX.filter(e=>e.ch===c);const k=L.filter(e=>done(e.id)).length;return `<div class="lb-chsec" id="lb-ch${c}"><div class="lb-chh"><h2>${esc(CH[c].t)}</h2><span class="lb-chn">${k} / ${L.length}</span></div><p class="muted" style="margin:0 0 14px">${esc(CH[c].s)}</p>
     <div class="lb-cards">${L.map(card).join('')}</div>
     ${CH[c].res.length?`<details class="lb-res"><summary>Ressources Moodle du chapitre (${CH[c].res.length})</summary><ul>${CH[c].res.map(([t,u])=>`<li>${ext(t,u)}</li>`).join('')}</ul></details>`:''}</div>`}).join('')}
   <div class="lb-chsec" id="lb-plan"><div class="lb-chh"><h2>Planning IF1B</h2></div><p class="muted" style="margin:0 0 12px">Le planning de ta fiche, du 15 décembre à début janvier. Les exercices se cochent tout seuls quand tu les réussis ici. À ajuster quand la date du partiel sera connue.</p>${planHTML()}</div>
   <div class="lb-chsec" id="lb-files"><div class="lb-chh"><h2>Fichiers à télécharger</h2></div>${filesHTML()}</div>
   <p class="lb-foot small muted">Les exercices interactifs sont construits d’après les résumés de ta fiche, avec des données d’exemple : l’esprit et les fonctions sont ceux du cours, mais les énoncés exacts sont dans le poly IF1 (chapitres 4 à 6). Envoie-moi le poly et le zip des fichiers d’exercices pour que je les aligne sur les vrais.</p>
  </div></section>`;
  v.querySelectorAll('[data-jump]').forEach(b=>b.addEventListener('click',()=>{const t=document.getElementById(b.dataset.jump);if(t)t.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'})}))}
function viewEx(v,e){const ES=exS(e.id);const idx=EX.indexOf(e);const prev=EX[idx-1],next=EX[idx+1];let pi=Math.min(ES.cur||0,(e.parts||[]).length-1);if(pi<0)pi=0;
  const multi=e.parts&&e.parts.length>1;
  v.innerHTML=`<section class="band c-if1b lb-top"><div class="wrap">
   <div class="crumb"><a href="#accueil">Plan</a>›<a href="#if1b">IF1B</a>›<a href="#if1b-lab">Entraînement</a>›<span>${esc(e.title)}</span></div>
   <div class="lb-exhead"><span class="badge">${esc(chLabel(e.ch))}</span><div><h1>${esc(e.title)}</h1>
    <div class="lb-meta">${e.file?`<span>${esc(e.file)}</span>`:''}<span>${esc(e.poly)}</span>${(e.links||[]).map(([t,u])=>ext(t,u)).join('')}</div></div>
    <span class="lb-badge${done(e.id)?' ok':''}">${done(e.id)?'✓ Réussi':kinds(e)}</span></div>
  </div></section>
  <section class="band tight lab"><div class="wrap">
   <div class="lb-stmt card"><div class="lb-sh"><h2>Énoncé</h2>${e.skills&&e.skills.length?`<div class="lb-skills">${e.skills.map(x=>`<span>${esc(x)}</span>`).join('')}</div>`:''}</div>${e.intro}
    ${e.app?`<div class="row" style="margin-top:12px">${e.app.map(([t,h])=>`<a class="btn small lb-go" href="${h}">${ic('play')} ${esc(t)}</a>`).join('')}</div>`:''}
    ${(e.dl||[]).length?`<p class="small" style="margin:10px 0 0">Fichier Moodle : ${e.dl.map(([t,u])=>ext(t,u)).join(' · ')}</p>`:''}
    ${e.info?'':`<p class="lb-note">${ic('info')}<span>Exercice construit d’après ta fiche, avec des données d’exemple. L’énoncé officiel est dans le ${esc(e.poly)}.</span></p>`}
    <label class="lb-manual"><input type="checkbox" ${ES.manual?'checked':''}> ${e.info?'Je l’ai fait':'Je l’ai aussi fait sur le vrai fichier'}</label></div>
   ${multi?`<div class="lb-ptabs" role="tablist">${e.parts.map((p,i)=>`<button type="button" role="tab" data-pi="${i}" class="${i===pi?'on':''}" aria-selected="${i===pi}">${(ES.p[i]&&ES.p[i].done)?'✓ ':''}${esc(p.label||'Partie '+(i+1))}</button>`).join('')}</div>`:''}
   <div class="lb-part"></div>
   <div class="lb-sol"></div>
   <nav class="lb-exnav">${prev?`<a class="btn" href="#if1b-lab-${prev.id}">‹ ${esc(prev.title)}</a>`:'<span></span>'}<a class="btn" href="#if1b-lab">Tous les exercices</a>${next?`<a class="btn" href="#if1b-lab-${next.id}">${esc(next.title)} ›</a>`:'<span></span>'}</nav>
  </div></section>`;
  v.querySelector('.lb-manual input').addEventListener('change',ev=>{ES.manual=ev.target.checked?1:0;save();toast(ev.target.checked?'Noté comme fait':'Coché retiré')});
  if(e.info){v.querySelector('.lb-part').remove();v.querySelector('.lb-sol').remove();return}
  const mount=i=>{pi=i;ES.cur=i;save();const P=e.parts[i];const st=ES.p[i]||(ES.p[i]={});const box=v.querySelector('.lb-part');
    v.querySelectorAll('.lb-ptabs [data-pi]').forEach(b=>{const on=+b.dataset.pi===i;b.classList.toggle('on',on);b.setAttribute('aria-selected',on)});
    const ctx={ex:e,part:P,pi:i,st,save,done:ok=>{if(!ok)return;const first=!st.done;st.done=1;save();
      if(first&&multi)toast(`${P.label||'Partie'} réussie`);
      if(e.parts.every((p,k)=>ES.p[k]&&ES.p[k].done)&&!ES.done){ES.done=1;save();Gam.award(30,'Exercice IF1B réussi');celebrate('Exercice réussi : '+e.title,'Ton travail respecte tout l’énoncé. '+(next?'Prochain : '+next.title+'.':'C’était le dernier !'));
        const bd=v.querySelector('.lb-badge');if(bd){bd.classList.add('ok');bd.textContent='✓ Réussi'}}
      const tb=v.querySelector(`.lb-ptabs [data-pi="${i}"]`);if(tb&&!/^✓/.test(tb.textContent))tb.textContent='✓ '+tb.textContent}};
    box.innerHTML='';(P.kind==='xl'?LabW.wsXL:P.kind==='mod'?LabW.wsMOD:LabW.wsUF)(box,ctx);
    const sol=v.querySelector('.lb-sol');
    sol.innerHTML=P.kind==='xl'?'':`<details><summary>Voir une solution possible (à n’ouvrir qu’après avoir essayé !)</summary>${P.solProps?`<p class="small">Propriétés à régler : ${Object.entries(P.solProps).map(([n,o])=>Object.entries(o).map(([k,x])=>`<code>${esc(n)}.${esc(k)} = ${esc(typeof x==='boolean'?(x?'True':'False'):String(x))}</code>`).join(', ')).join(', ')}.</p>`:''}<pre class="lb-code">${VB.hl(P.sol)}</pre><p class="small muted">Il y a souvent plusieurs bonnes façons de faire : « Vérifier » teste ce que fait ton programme, pas la forme exacte de ton code.</p></details>`};
  v.querySelectorAll('.lb-ptabs [data-pi]').forEach(b=>b.addEventListener('click',()=>mount(+b.dataset.pi)));
  mount(pi)}
function view(v,sub){CTX={ue:UE('if1b'),ch:null};LabE.cancelDlg();if(sub){const e=EX.find(x=>x.id===sub);if(e)return viewEx(v,e)}return viewAll(v)}
function cardHTML(){const n=nDone(),N=EX.length;return `<a class="card linkcard lb-promo" href="#if1b-lab"><span class="lc-ic">${ic('code')}</span><span><b>Entraînement Excel + VBA · ${n} / ${N}</b><span class="small muted">Les ${N} exercices de ta fiche (chapitres 4 à 6 et partiel B), avec un éditeur VBA qui exécute ton code et un bouton Vérifier.</span></span></a>`}
return {view,cardHTML,nDone,total:()=>EX.length}
})();

// ---- démarrage

document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){const m=$('#modal');if(m&&!m.hidden){m.hidden=true;return}const dr=$('#chat');if(dr&&!dr.hidden)dr.hidden=true;return}
  if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&String(e.key).toLowerCase()==='z'&&document.body.dataset.view==='planning'&&!e.target.closest('input,textarea,select,[contenteditable]')){e.preventDefault();if(Plan.back())planRefresh()}
});

/* ===================== QG : défi du jour, générateur d'examen, nouveaux exercices du labo ===================== */
function qgSeeded(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function qgHash(s){let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
function qgShuffle(a,rnd){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}

/* ---------- QCM partagé (défi du jour et examen généré) ---------- */
function gqHTML(q,i){
  const multi=(q.ok||[]).length>1;
  return `<div class="gq" data-ok="${(q.ok||[]).join(',')}">
    <div class="gq-n">Question ${i+1}${multi?' · plusieurs bonnes réponses':''}</div>
    <div class="md">${md(q.q)}</div>
    <div class="gq-opts">${q.opts.map((o,j)=>`<button type="button" class="opt" data-j="${j}"><span class="l">${'ABCDEFGH'[j]}</span><span class="md">${md(o)}</span></button>`).join('')}</div>
    ${multi?'<div class="row gq-val"><button type="button" class="btn small" data-gqv>Valider</button></div>':''}
    <div class="gq-fb"></div>
    ${q.exp?`<div class="gq-exp" hidden><div class="md">${md(q.exp)}</div></div>`:''}
  </div>`;
}
function gqPick(el,j,multi){const b=el.querySelector('[data-j="'+j+'"]');if(!b||el.classList.contains('done'))return;if(!multi)$$('.opt',el).forEach(x=>x.classList.toggle('picked',x===b));else b.classList.toggle('picked')}
function gqGrade(el){
  const ok=el.dataset.ok.split(',').filter(x=>x!=='').map(Number);const picked=$$('.opt.picked',el).map(x=>+x.dataset.j);
  const good=ok.length===picked.length&&ok.every(j=>picked.includes(j));
  $$('.opt',el).forEach(b=>{const j=+b.dataset.j;if(ok.includes(j))b.classList.add('right');else if(picked.includes(j))b.classList.add('wrong');b.disabled=true});
  el.classList.add('done',good?'good':'bad');const fb=$('.gq-fb',el);fb.className='gq-fb fb '+(good?'ok':'ko');fb.textContent=good?'Bonne réponse !':(picked.length?'Raté : les bonnes réponses sont en vert.':'Pas de réponse : les bonnes réponses sont en vert.');
  const ex=$('.gq-exp',el);if(ex)ex.hidden=false;const v=$('.gq-val',el);if(v)v.remove();return good}

/* ---------- Défi du jour ---------- */
async function viewDaily(v){
  await Promise.all(UES.filter(u=>u.content).map(u=>loadUE(u.id).catch(()=>null)));
  CTX={ue:null,ch:null};
  const day=todayISO();const rnd=qgSeeded(qgHash('qg-defi-'+day));
  const subj=UES.filter(u=>u.content&&DATA[u.id]);
  const qs=[],ex=[],fl=[];
  subj.forEach(u=>DATA[u.id].chapters.forEach(ch=>{
    (ch.quiz||[]).forEach(q=>{if(q.opts&&q.opts.length&&q.ok&&q.ok.length)qs.push({u,ch,q})});
    (ch.exos||[]).concat(ch.exorappels||[]).forEach(e=>{if(e.sol&&e.stmt)ex.push({u,ch,e,kind:(ch.exos||[]).includes(e)?'e':'r'})});
    (ch.flash||[]).forEach(c=>fl.push({u,ch,c}))}));
  const pq=[];const seen=new Set();qgShuffle(qs,rnd).forEach(x=>{if(pq.length<5&&!seen.has(x.u.id+x.ch.id)){pq.push(x);seen.add(x.u.id+x.ch.id)}});
  const ed=qgShuffle(ex,rnd)[0];const fd=qgShuffle(fl,rnd).slice(0,4);
  const gnames=qgShuffle(Object.keys(GEN),rnd).slice(0,2);
  const D=Store.get('daily',{});const prev=D[day];
  const streak=(()=>{let n=0;const d=new Date();for(;;){const k=todayISO(d);if(D[k]&&D[k].done)n++;else if(k!==day)break;d.setDate(d.getDate()-1);if(n>365)break}return n})();
  v.innerHTML=`<section class="band"><div class="wrap">
    <div class="dl-head"><div><h1>Le défi du jour</h1><p class="lede">${esc(frDate(new Date()))} · le même défi pour tout le groupe aujourd’hui. Fais-le en 15 minutes, puis compare ton score dans Messages.</p></div>
     <div class="dl-kpis"><div class="kpi"><b id="dlS">${prev?prev.score:0}/5</b><span>questions flash</span></div><div class="kpi"><b>${streak}</b><span>jour${streak>1?'s':''} de défi d’affilée</span></div></div></div>
    <h2 class="dl-h"><span class="dl-num">1</span> Cinq questions flash</h2>
    <div class="dl-qs">${pq.map((x,i)=>`<div class="dl-q c-${x.u.id}"><div class="dl-tag"><span class="badge">${esc(x.u.code)}</span> ${esc(x.ch.short||x.ch.title)}</div>${gqHTML(x.q,i)}</div>`).join('')}</div>
    <h2 class="dl-h"><span class="dl-num">2</span> Calcul éclair</h2>
    <div class="grid g2">${gnames.map(n=>`<div class="gen" data-gen="${n}"></div>`).join('')}</div>
    <h2 class="dl-h"><span class="dl-num">3</span> Cartes mémo</h2>
    <div class="dl-cards">${fd.map((x,i)=>`<button type="button" class="dl-card c-${x.u.id}" data-fl="${i}"><span class="dl-tag"><span class="badge">${esc(x.u.code)}</span> ${esc(x.ch.short||x.ch.title)}</span><span class="dl-face md">${md(x.c[0])}</span><span class="dl-back md" hidden>${md(x.c[1])}</span><small class="muted dl-hint">Touche pour voir la réponse</small></button>`).join('')}</div>
    ${ed?`<h2 class="dl-h"><span class="dl-num">4</span> L’exercice du jour</h2><div class="c-${ed.u.id}" id="dlEx"><p class="small muted">${esc(ed.u.code)} · chapitre ${esc(ed.ch.num)} · ${esc(ed.ch.short||ed.ch.title)}</p>${exoHTML(ed.u,ed.ch,ed.e,ed.kind)}</div>`:''}
  </div></section>`;
  let answered=0,score=0;
  $$('.dl-q .gq',v).forEach(el=>{const multi=el.dataset.ok.includes(',');
    el.addEventListener('click',e=>{const b=e.target.closest('.opt');const val=e.target.closest('[data-gqv]');if(el.classList.contains('done'))return;
      if(b){gqPick(el,b.dataset.j,multi);if(multi)return}else if(!val)return;
      const good=gqGrade(el);answered++;if(good){score++;Gam.award(3,'',true)}
      $('#dlS',v).textContent=score+'/5';
      if(answered===pq.length){const DD={...Store.get('daily',{})};const first=!(DD[day]&&DD[day].done);DD[day]={done:true,score:Math.max(score,(DD[day]&&DD[day].score)||0)};Store.s.daily=DD;Store.save();
        if(first)Gam.award(10,'Défi du jour');toast('Défi du jour : '+score+'/5'+(score===5?' · sans faute !':''),4000)}})});
  $$('[data-gen]',v).forEach(el=>genCard(el,el.dataset.gen));
  $$('.dl-card',v).forEach(b=>b.addEventListener('click',()=>{const f=$('.dl-face',b),k=$('.dl-back',b);const show=k.hidden;k.hidden=!show;f.hidden=show;$('.dl-hint',b).textContent=show?'Touche pour revoir la question':'Touche pour voir la réponse'}));
  if(ed)bindExos($('#dlEx',v),ed.u,ed.ch);
}

/* ---------- Examen blanc généré (cours + annales) ---------- */
async function viewExamGen(v,u,seed){
  const d=await loadUE(u.id);if(!d){v.innerHTML='<p class="muted">Cours indisponible.</p>';return}
  CTX={ue:u,ch:null};
  seed=+seed||(1000+Math.floor(Math.random()*9000));
  const rnd=qgSeeded(qgHash(u.id+'#'+seed));
  const mins=parseDur(examOf(u).label)||90;
  const chs=d.chapters;
  const lanes=qgShuffle(chs,rnd).map(ch=>({ch,q:qgShuffle((ch.quiz||[]).filter(q=>q.opts&&q.ok&&q.ok.length),rnd)}));
  const NQ=8,qcm=[];for(let g=0;qcm.length<NQ&&g<20;g++)for(const L of lanes){if(qcm.length>=NQ)break;const q=L.q.shift();if(q)qcm.push({ch:L.ch,q})}
  const ann=[],exs=[];chs.forEach(ch=>{(ch.annales||[]).forEach(e=>ann.push({ch,e,kind:'a'}));(ch.exos||[]).forEach(e=>{if((e.level||1)>=2)exs.push({ch,e,kind:'e'})})});
  const parts=[];const sa=qgShuffle(ann,rnd),se=qgShuffle(exs,rnd);
  if(sa[0])parts.push(sa[0]);
  const e1=se.find(x=>!parts.some(p=>p.ch.id===x.ch.id))||se[0];if(e1&&!parts.includes(e1))parts.push(e1);
  if(parts.length<2){const more=sa.concat(se).find(x=>!parts.includes(x));if(more)parts.push(more)}
  const gl=[...new Set(chs.flatMap(ch=>ch.gen||[]))].filter(n=>GEN[n]);const calc=qgShuffle(gl.length?gl:Object.keys(GEN),rnd).slice(0,2);
  const ptsEx=parts.length?Math.round((20-qcm.length-calc.length)/parts.length):0;
  const fmt=s=>pad(Math.floor(s/3600))+':'+pad(Math.floor(s%3600/60))+':'+pad(s%60);
  let ended=false;Mock.stop();
  v.innerHTML=`<section class="band ueband c-${u.id} mock-head"><div class="wrap">
    <div class="mock-top"><div><h1>Examen blanc généré · ${esc(u.code)}</h1>
      <p class="lede">Sujet n° <b>${seed}</b> · ${qcm.length} questions de cours, ${parts.length} exercice${parts.length>1?'s':''} tiré${parts.length>1?'s':''} du cours et des annales, ${calc.length} calculs · ${fmtMin(mins)} comme le jour J. Donne le numéro à tes potes : ils auront le même sujet.</p></div>
     <div class="mock-clock"><b id="mkT">${fmt(mins*60)}</b><small id="mkS">prêt</small></div></div>
    <div class="row"><button class="btn on-band" type="button" data-m="go">${ic('play')} Commencer l’épreuve</button><button class="btn on-band ghosty" type="button" data-m="new">${ic('refresh')} Générer un autre sujet</button><button class="btn on-band ghosty" type="button" data-m="end">${ic('flag')} Terminer et corriger</button></div>
    <form class="row gen-seed" data-m="seedf"><label for="gseed">Refaire un sujet précis</label><input id="gseed" type="number" min="1000" max="9999" placeholder="n° du sujet" inputmode="numeric"><button class="btn on-band ghosty" type="submit">Charger</button></form>
  </div></section>
  <section class="band c-${u.id}"><div class="wrap read mock locked" id="mk">
    <div class="gx-part"><h2>Partie A · Questions de cours <small>${qcm.length} pt${qcm.length>1?'s':''}</small></h2>${qcm.map((x,i)=>`<div class="gx-q"><div class="dl-tag">Chapitre ${esc(x.ch.num)} · ${esc(x.ch.short||x.ch.title)}</div>${gqHTML(x.q,i)}</div>`).join('')||'<p class="muted">Pas de questions de cours pour cette matière.</p>'}</div>
    <div class="gx-part"><h2>Partie B · Exercices <small>${ptsEx} pts chacun</small></h2>${parts.map((x,i)=>`<div class="mk-item"><div class="mk-src">Exercice ${i+1} · ${x.kind==='a'?'annales':'cours'} · chapitre ${esc(x.ch.num)} · ${esc(x.ch.short||x.ch.title)}</div>${exoHTML(u,x.ch,x.e,x.kind)}<div class="gx-self" hidden><label>Ta note sur ${ptsEx} <select data-self>${Array.from({length:ptsEx+1},(_,k)=>`<option value="${k}">${k}</option>`).join('')}</select></label><span class="small muted">Compare ta copie à la correction détaillée, puis note-toi honnêtement.</span></div></div>`).join('')}</div>
    <div class="gx-part"><h2>Partie C · Calcul <small>${calc.length} pt${calc.length>1?'s':''}</small></h2><div class="grid g2">${calc.map(n=>`<div class="gen" data-gen="${n}"></div>`).join('')}</div></div>
    <div class="gx-result" id="gxR" hidden></div>
  </div></section>`;
  const mk=$('#mk',v);
  $$('.mk-item',v).forEach((el,i)=>bindExos(el,u,parts[i].ch));
  $$('[data-gen]',v).forEach(el=>genCard(el,el.dataset.gen));
  $$('.gx-q .gq',v).forEach(el=>{const multi=el.dataset.ok.includes(',');el.addEventListener('click',e=>{const b=e.target.closest('.opt');if(b&&!ended)gqPick(el,b.dataset.j,multi)})});
  const total=()=>{const q=$$('.gx-q .gq.good',v).length;const s=$$('[data-self]',v).reduce((a,x)=>a+(+x.value||0),0);const c=$$('.gen .fb.ok',v).length;return {q,s,c,t:q+s+Math.min(c,calc.length)}};
  const paint=()=>{const r=total();$('#gxR',v).innerHTML=`<h2>Ta note : ${r.t} / ${qcm.length+ptsEx*parts.length+calc.length}</h2><p>Partie A : <b>${r.q} / ${qcm.length}</b> (corrigée automatiquement) · Partie B : <b>${r.s} / ${ptsEx*parts.length}</b> (ta note) · Partie C : <b>${Math.min(r.c,calc.length)} / ${calc.length}</b> (calculs validés).</p>`;
    const H=[...(Store.get('genExams',[]))];const i=H.findIndex(h=>h.u===u.id&&h.seed===seed&&h.day===todayISO());const rec={u:u.id,seed,day:todayISO(),note:r.t,max:qcm.length+ptsEx*parts.length+calc.length};if(i>=0)H[i]=rec;else H.unshift(rec);Store.s.genExams=H.slice(0,30);Store.save()};
  const finish=timeUp=>{if(ended)return;ended=true;Mock.stop();mk.classList.remove('locked');$('#mkS').textContent=timeUp?'temps écoulé':'terminé';
    $$('.gx-q .gq',v).forEach(el=>gqGrade(el));$$('.gx-self',v).forEach(x=>x.hidden=false);$('#gxR',v).hidden=false;paint();
    $$('[data-self]',v).forEach(s=>s.addEventListener('change',paint));
    Store.s.mocks=(Store.s.mocks||0)+1;Store.save();Gam.award(30,'Examen blanc');
    toast(timeUp?'Temps écoulé ! Les corrections sont débloquées.':'Corrections débloquées : la partie A est notée, note-toi sur la partie B.',5000);$('#gxR',v).scrollIntoView({behavior:'smooth',block:'center'})};
  $('.mock-head',v).addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(!b||b.tagName==='FORM')return;const a=b.dataset.m;
    if(a==='go'){if(Mock.iv||ended)return;const end=Date.now()+mins*60000;const tick=()=>{const t=$('#mkT');if(!t){Mock.stop();return}const left=Math.max(0,Math.round((end-Date.now())/1000));t.textContent=fmt(left);$('#mkS').textContent='en cours';if(left<=0)finish(true)};Mock.iv=setInterval(tick,1000);tick();b.disabled=true;toast('C’est parti : '+fmtMin(mins)+'. Bon courage !')}
    else if(a==='new')viewExamGen(v,u);
    else if(a==='end')finish(false)});
  $('.gen-seed',v).addEventListener('submit',e=>{e.preventDefault();const n=+$('#gseed',v).value;if(n>=1000&&n<=9999)viewExamGen(v,u,n);else toast('Le numéro de sujet a 4 chiffres')});
  const H=Store.get('genExams',[]).filter(h=>h.u===u.id).slice(0,6);
  if(H.length)mk.insertAdjacentHTML('beforeend',`<div class="gx-hist"><h3>Tes derniers sujets générés</h3><ul>${H.map(h=>`<li>Sujet n° <b>${h.seed}</b> · ${esc(frDate(parseISO(h.day),false))} · ${h.note} / ${h.max}</li>`).join('')}</ul></div>`);
}

/* ---------- Nouveaux exercices du labo ---------- */
const qgFx=x=>String(+(+x).toPrecision(4)).replace('.',',');
Object.assign(GEN,{
 cplxops:{t:'Calcul avec les complexes',f(){const a=RNZ(-5,5),b=RNZ(-5,5),c=RNZ(-5,5),d=RNZ(-5,5);const op=R(0,1);const re=op?a*c-b*d:a+c,im=op?a*d+b*c:b+d;
  const z=(x,y)=>y===0?String(x):(x===0?'':String(x))+(y<0?'-':(x===0?'':'+'))+(Math.abs(y)===1?'':Math.abs(y))+'i';
  const parseC=s=>{let t=String(s).replace(/\s/g,'').replace(/−/g,'-').replace(/j/g,'i').replace(/,/g,'.');let m=t.match(/^([+-]?\d+(?:\.\d+)?)$/);if(m)return [+m[1],0];
   const iv=v=>v===''||v==='+'?1:v==='-'?-1:+v;m=t.match(/^([+-]?\d*(?:\.\d+)?)\*?i$/);if(m)return [0,iv(m[1])];
   m=t.match(/^([+-]?\d+(?:\.\d+)?)([+-]\d*(?:\.\d+)?)\*?i$/);if(m)return [+m[1],iv(m[2])];m=t.match(/^([+-]?\d*(?:\.\d+)?)\*?i([+-]\d+(?:\.\d+)?)$/);if(m)return [+m[2],iv(m[1])];return null};
  return {q:`Calcule ${op?'le produit':'la somme'} $(${z(a,b)})${op?'\\times':'+'}(${z(c,d)})$ sous la forme $a+ib$. Tape par exemple 3-2i.`,check:s=>{const p=parseC(s);return !!p&&p[0]===re&&p[1]===im},ans:z(re,im)||'0',
   hints:op?['Développe comme un produit de deux binômes.','N’oublie pas que $i^2=-1$ : le terme $bd\\,i^2$ devient $-bd$.']:['On additionne les parties réelles entre elles et les parties imaginaires entre elles.'],
   steps:op?`$$(${z(a,b)})(${z(c,d)})=${a*c}+(${a*d})i+(${b*c})i+(${b*d})i^2=${a*c-b*d}+(${a*d+b*c})i$$`:`$$(${a}+${c})+(${b}+${d})i=${z(re,im)||'0'}$$`}}},
 polaire:{t:'Cartésien vers polaire',f(){const L=[[1,1,'\\sqrt2','\\frac{\\pi}{4}'],[0,2,'2','\\frac{\\pi}{2}'],[-3,0,'3','\\pi'],[1,-1,'\\sqrt2','-\\frac{\\pi}{4}'],[-1,1,'\\sqrt2','\\frac{3\\pi}{4}'],[0,-4,'4','-\\frac{\\pi}{2}'],[-2,-2,'2\\sqrt2','-\\frac{3\\pi}{4}']];const [x,y,r,t]=L[R(0,L.length-1)];
  const opts=qgShuffle([...new Set([t,'\\frac{\\pi}{4}','-\\frac{\\pi}{4}','\\frac{3\\pi}{4}','-\\frac{3\\pi}{4}','\\pi','\\frac{\\pi}{2}'])],Math.random).slice(0,5);if(!opts.includes(t))opts[0]=t;
  return {mcq:qgShuffle(opts,Math.random),q:`Le point $M(${x}\\,;${y})$ a pour rayon polaire $\\rho=${r}$. Quel est son angle polaire $\\theta$ (dans $]-\\pi,\\pi]$) ?`,check:s=>s===t,ans:t,hints:['Place le point dans le plan : dans quel quadrant est-il ?','$\\cos\\theta=\\dfrac x\\rho$ et $\\sin\\theta=\\dfrac y\\rho$.'],steps:`$\\cos\\theta=\\dfrac{${x}}{${r}}$ et $\\sin\\theta=\\dfrac{${y}}{${r}}$ donnent $\\theta=${t}$.`}}},
 limites:{t:'Limites usuelles',f(){const L=[['\\lim_{x\\to0}\\dfrac{\\sin x}{x}','1'],['\\lim_{x\\to0}\\dfrac{e^x-1}{x}','1'],['\\lim_{x\\to+\\infty}\\dfrac{\\ln x}{x}','0'],['\\lim_{x\\to+\\infty}x\\,e^{-x}','0'],['\\lim_{x\\to0^+}x\\ln x','0'],['\\lim_{x\\to+\\infty}\\dfrac{e^x}{x^2}','+\\infty'],['\\lim_{x\\to0}\\dfrac{\\ln(1+x)}{x}','1'],['\\lim_{x\\to+\\infty}\\left(1+\\frac1x\\right)^x','e'],['\\lim_{x\\to0^+}\\dfrac1x','+\\infty']];const [l,a]=L[R(0,L.length-1)];
  const opts=qgShuffle([...new Set([a,'0','1','+\\infty','e','-\\infty'])],Math.random).slice(0,4);if(!opts.includes(a))opts[0]=a;
  return {mcq:qgShuffle(opts,Math.random),q:`Que vaut $${l}$ ?`,check:s=>s===a,ans:a,hints:['C’est une limite de référence du cours : taux d’accroissement en 0 ou croissances comparées.'],steps:`$${l}=${a}$ (limite usuelle à connaître par cœur).`}}},
 ohm:{t:'Loi d’Ohm et puissance',f(){const R0=R(1,47)*10,I=R(1,30)/10;const k=R(0,2);const U=R0*I;const P=U*I;
  return k===0?{q:`Un conducteur ohmique $R=${R0}\\ \\Omega$ est parcouru par $I=${qgFx(I)}$ A. Calcule la tension $U$ (en V).`,check:s=>Math.abs(numOf(s)-U)<=Math.abs(U)*0.01,ans:qgFx(U),hints:['$U=R\\,I$ en convention récepteur.'],steps:`$U=R\\,I=${R0}\\times${qgFx(I)}=${qgFx(U)}$ V.`}:
   k===1?{q:`Une tension $U=${qgFx(U)}$ V est appliquée à $R=${R0}\\ \\Omega$. Calcule $I$ (en A).`,check:s=>Math.abs(numOf(s)-I)<=I*0.01,ans:qgFx(I),hints:['$I=\\dfrac UR$.'],steps:`$I=\\dfrac{${qgFx(U)}}{${R0}}=${qgFx(I)}$ A.`}:
   {q:`$R=${R0}\\ \\Omega$ est parcourue par $I=${qgFx(I)}$ A. Calcule la puissance reçue $P$ (en W).`,check:s=>Math.abs(numOf(s)-R0*I*I)<=R0*I*I*0.01,ans:qgFx(R0*I*I),hints:['$P=U\\,I=R\\,I^2$.'],steps:`$P=R\\,I^2=${R0}\\times${qgFx(I)}^2=${qgFx(R0*I*I)}$ W.`}}},
 diviseur:{t:'Diviseur de tension',f(){const E=R(2,24),R1=R(1,10),R2=R(1,10);const u=E*R2/(R1+R2);
  return {q:`$E=${E}$ V alimente $R_1=${R1}$ kΩ en série avec $R_2=${R2}$ kΩ (rien d’autre branché). Que vaut la tension $U_2$ aux bornes de $R_2$ (en V, à 0,01 près) ?`,check:s=>Math.abs(numOf(s)-u)<0.011,ans:qgFx(u),hints:['Diviseur de tension : $U_2=\\dfrac{R_2}{R_1+R_2}\\,E$.'],steps:`$U_2=\\dfrac{${R2}}{${R1}+${R2}}\\times${E}=${qgFx(u)}$ V.`}}},
 tau:{t:'Constante de temps RC',f(){const Rk=R(1,47),Cu=[1,2.2,4.7,10,22,47,100][R(0,6)];const tau=Rk*1e3*Cu*1e-6;const E=R(5,12);const k=R(0,1);const t1=tau;const u=E*(1-Math.exp(-1));
  return k?{q:`$R=${Rk}$ kΩ et $C=${String(Cu).replace('.',',')}$ µF. Calcule $\\tau=RC$ (en ms).`,check:s=>Math.abs(numOf(s)-tau*1e3)<=tau*1e3*0.01,ans:qgFx(tau*1e3),hints:['Convertis : kΩ → ×10³, µF → ×10⁻⁶.','$\\tau=RC$ en secondes, puis ×1000 pour des ms.'],steps:`$\\tau=${Rk}\\times10^3\\times${String(Cu).replace('.',',')}\\times10^{-6}=${qgFx(tau)}$ s $=${qgFx(tau*1e3)}$ ms.`}:
   {q:`Charge d’un condensateur initialement déchargé sous $E=${E}$ V. Que vaut $u_C$ à $t=\\tau$ (en V, à 0,1 près) ?`,check:s=>Math.abs(numOf(s)-u)<0.06,ans:qgFx(u),hints:['$u_C(t)=E\\left(1-e^{-t/\\tau}\\right)$.','À $t=\\tau$ : $1-e^{-1}\\approx0{,}63$.'],steps:`$u_C(\\tau)=${E}\\,(1-e^{-1})\\approx${qgFx(u)}$ V (63 % de $E$).`}}},
 impedance:{t:'Impédance en sinusoïdal',f(){const Rr=R(1,20)*10,w=[100,500,1000,2000][R(0,3)],k=R(0,1);const L=R(1,20)/100,C=R(1,20);const X=k?L*w:1/(C*1e-6*w);const Z=Math.sqrt(Rr*Rr+X*X);
  return {q:`Circuit ${k?'RL':'RC'} série : $R=${Rr}\\ \\Omega$, ${k?`$L=${String(L).replace('.',',')}$ H`:`$C=${C}\\ \\mu$F`}, $\\omega=${w}$ rad/s. Calcule le module $|\\underline Z|$ (en Ω, à 1 près).`,check:s=>Math.abs(numOf(s)-Z)<=Math.max(1,Z*0.005),ans:String(Math.round(Z)),hints:[k?'$\\underline Z=R+jL\\omega$.':'$\\underline Z=R+\\dfrac1{jC\\omega}=R-\\dfrac{j}{C\\omega}$.','$|\\underline Z|=\\sqrt{R^2+X^2}$.'],steps:`$X=${k?'L\\omega':'\\dfrac1{C\\omega}'}=${qgFx(X)}\\ \\Omega$, donc $|\\underline Z|=\\sqrt{${Rr}^2+${qgFx(X)}^2}\\approx${Math.round(Z)}\\ \\Omega$.`}}},
 pourcent:{t:'Pourcentages',f(){const p=R(1,9)*5,x=R(4,40)*10,up=R(0,1);const r=up?x*(1+p/100):x*(1-p/100);
  return {q:`Une grandeur vaut ${x}. Elle ${up?'augmente':'baisse'} de ${p} %. Quelle est sa nouvelle valeur ?`,check:s=>Math.abs(numOf(s)-r)<0.01,ans:qgFx(r),hints:[`${up?'Augmenter':'Baisser'} de ${p} %, c’est multiplier par $${up?'1+':'1-'}\\dfrac{${p}}{100}$.`],steps:`$${x}\\times${qgFx(up?1+p/100:1-p/100)}=${qgFx(r)}$.`}}},
 systeme2:{t:'Système 2×2',f(){const x=R(-6,6),y=R(-6,6);let a=RNZ(-5,5),b=RNZ(-5,5),c=RNZ(-5,5),d=RNZ(-5,5);if(a*d-b*c===0)d+=1;if(a*d-b*c===0)return GEN.systeme2.f();const e=a*x+b*y,f=c*x+d*y;const t=(k,v,first)=>(k<0?'-':first?'':'+')+(Math.abs(k)===1?'':Math.abs(k))+v;
  return {q:`Résous : $\\begin{cases}${t(a,'x',1)}${t(b,'y')}=${e}\\\\${t(c,'x',1)}${t(d,'y')}=${f}\\end{cases}$. Écris $x;y$ (par exemple 2;-3).`,check:s=>{const p=String(s).replace(/\s/g,'').split(/[;\/]/);return p.length===2&&numOf(p[0])===x&&numOf(p[1])===y},ans:x+' ; '+y,hints:['Multiplie les équations pour éliminer une inconnue (combinaison).','Ou isole une inconnue dans une équation et remplace dans l’autre (substitution).'],steps:`On trouve $x=${x}$ et $y=${y}$. Vérification : $${a}\\times${x}+${b}\\times${y}=${e}$ et $${c}\\times${x}+${d}\\times${y}=${f}$.`}}},
 derpart:{t:'Dérivées partielles',f(){const L=[['x^2y','2xy','x^2'],['xy^3','y^3','3xy^2'],['e^{xy}','y\\,e^{xy}','x\\,e^{xy}'],['x\\sin y','\\sin y','x\\cos y'],['\\ln(x)+y^2','\\dfrac1x','2y'],['x^2+3xy','2x+3y','3x']];const [f,dx,dy]=L[R(0,L.length-1)];const wx=R(0,1);const a=wx?dx:dy;
  const opts=qgShuffle([...new Set([dx,dy,...L.map(l=>l[1]).slice(0,3)])],Math.random).slice(0,4);if(!opts.includes(a))opts[0]=a;
  return {mcq:qgShuffle(opts,Math.random),q:`Pour $f(x,y)=${f}$, que vaut $\\dfrac{\\partial f}{\\partial ${wx?'x':'y'}}$ ?`,check:s=>s===a,ans:a,hints:[`On dérive par rapport à $${wx?'x':'y'}$ en traitant $${wx?'y':'x'}$ comme une constante.`],steps:`$\\dfrac{\\partial f}{\\partial ${wx?'x':'y'}}=${a}$.`}}},
 dimension:{t:'Unités et dimensions',f(){const L=[['une force','\\text{kg·m·s}^{-2}'],['une énergie','\\text{kg·m}^2\\text{·s}^{-2}'],['une puissance','\\text{kg·m}^2\\text{·s}^{-3}'],['une pression','\\text{kg·m}^{-1}\\text{·s}^{-2}'],['une vitesse','\\text{m·s}^{-1}'],['une accélération','\\text{m·s}^{-2}']];const [g,a]=L[R(0,L.length-1)];
  const opts=qgShuffle(L.map(l=>l[1]),Math.random).slice(0,4);if(!opts.includes(a))opts[0]=a;
  return {mcq:qgShuffle(opts,Math.random),q:`Quelle est l’unité SI de ${g}, exprimée avec les unités de base ?`,check:s=>s===a,ans:a,hints:['Pars d’une formule connue : $F=ma$, $E=\\frac12mv^2$, $P=\\frac Et$, $p=\\frac FS$.'],steps:`${g[0].toUpperCase()+g.slice(1)} s’exprime en $${a}$.`}}},
 excel:{t:'Fonctions Excel',f(){const L=[['compter les lignes qui vérifient deux critères','NB.SI.ENS'],['additionner les montants d’une ville donnée','SOMME.SI.ENS'],['trouver la position d’une valeur dans une colonne','EQUIV'],['récupérer la valeur située à une position donnée','INDEX'],['le plus grand montant parmi ceux d’une catégorie','MAX.SI.ENS'],['compter les cellules qui vérifient un critère','NB.SI']];const [t,a]=L[R(0,L.length-1)];
  const opts=qgShuffle(L.map(l=>l[1]),Math.random).slice(0,4);if(!opts.includes(a))opts[0]=a;
  return {mcq:qgShuffle(opts,Math.random).map(o=>'\\text{'+o+'}'),q:`Quelle fonction Excel utiliser pour ${t} ?`,check:s=>s==='\\text{'+a+'}',ans:'\\text{'+a+'}',hints:['Les fonctions en « .ENS » acceptent plusieurs critères.','EQUIV donne une position, INDEX une valeur.'],steps:`On utilise $\\text{${a}}$.`}}}
});
const QG_LABO_GROUPS=[['Calcul de base',['fractions','puissances','pourcent','develop','equation1','second','systeme2']],['Analyse, trigo et complexes',['derivee','limites','trigo','complexe','cplxops','polaire','derpart']],['Physique et électricité',['ohm','diviseur','resistances','tau','impedance','sci','unites','arrondi','vecteurs','dimension']],['Informatique',['excel']]];
function viewLaboQG(v){
  v.innerHTML=`<section class="band"><div class="wrap"><h1>Labo de calcul</h1><p class="big read">Des exercices générés à l’infini, avec indices et correction pas à pas : un nouvel énoncé à chaque clic sur « Autre énoncé ».</p>
   <div class="row labo-jump">${QG_LABO_GROUPS.map(([t],i)=>`<a class="btn small" href="#" data-jump="${i}">${esc(t)}</a>`).join('')}</div>
   ${QG_LABO_GROUPS.map(([t,g],i)=>`<h2 id="lg${i}" style="margin-top:26px">${esc(t)} <small class="muted">${g.filter(n=>GEN[n]).length} exercices</small></h2><div class="grid g2">${g.filter(n=>GEN[n]).map(n=>`<div class="gen" data-gen="${n}"></div>`).join('')}</div>`).join('')}</div></section>`;
  $$('[data-gen]',v).forEach(el=>genCard(el,el.dataset.gen));
  $$('[data-jump]',v).forEach(a=>a.addEventListener('click',e=>{e.preventDefault();const h=$('#lg'+a.dataset.jump,v);if(h)h.scrollIntoView({behavior:'smooth',block:'start'})}));
}

route=async function(){try{if(window.QGcx&&QGcx.rerender)QGcx.rerender()}catch(e){console.error(e)}};
let _init=false;
function init(){if(_init)return;_init=true;try{TTS.init()}catch(e){}try{initPolyUI()}catch(e){console.error(e)}Polys.load().then(()=>{try{if(window.QGcx&&QGcx.onPolys)QGcx.onPolys()}catch(e){}}).catch(()=>{})}
function setState(obj){if(!obj||typeof obj!=='object')return;const chat=Store.s.chat;Store.s=Object.assign({t:0,prog:{},exo:{},quiz:{},flash:{},timer:{},tts:{},plan:{},exams:{},chat:[]},obj);Store.s.chat=chat||[];try{localStorage.setItem(KEY,JSON.stringify(Store.s))}catch(e){}}
window.CX={init,setState,Store,Gam,TTS,Video,Mock,Timer,UES,UE,DATA,loadUE,renderTab,chapProgress,ueProgress,TABS,
  viewLabo,viewCoder,viewReview,viewProgress,viewPlanning,viewMock,Lab,aapPickerHTML,bindAapPicker,md,esc,
  viewDaily,viewExamGen,viewLaboQG,voiceTier,
  Polys,PV,viewPolys,uePolysCard,polyTabHTML,CH_TABS,
  BADGES,ic,HAS_AI,checkBadges(){try{Gam.check()}catch(e){}},
  planDone(link){try{if(link&&link.iso&&link.id){Plan.setDone(link.iso,link.id,true);return true}}catch(e){console.error(e)}return false},
  logFocus(min){min=Math.round(min);if(!(min>0))return;const tm={...Store.get('stats',{})};const d=todayISO();tm[d]=(tm[d]||0)+min;Store.s.stats=tm;
    if(new Date(Date.now()-min*60000).getHours()<8)Store.s.earlyBird=true;Store.save();try{Gam.check()}catch(e){}},
  stopAll(){try{TTS.stop()}catch(e){}try{Video.stop()}catch(e){}try{Mock.stop()}catch(e){}try{LabE.cancelDlg()}catch(e){}}};
})();
