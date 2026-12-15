/* Outils de rendu des cours : markdown, formules KaTeX, encadrés, schémas, grilles ECA, lecture à voix haute.
   Repris du site « Mes finaux A26 » et adaptés au QG des Finaux. */
(function(){
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const ic=()=>'Copier';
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

window.CL={md,tex,speakable,toSentences,ecaParse,ecaExpected,esc};
})();
