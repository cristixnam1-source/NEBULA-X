/*
  Copyright © 2026 Cristixn.Dev
  All Rights Reserved.
*/
/* ===== Motor de cálculo (parser propio, sin eval) ===== */
function evaluate(tokens, deg){
  let i=0;
  const peek=()=>tokens[i], take=()=>tokens[i++];
  const rad=x=>deg?x*Math.PI/180:x, inv=x=>deg?x*180/Math.PI:x;
  const clean=x=>Math.abs(x)<1e-12?0:x;
  const fact=n=>{if(n<0||!Number.isInteger(n)||n>170)throw 0;let r=1;for(let k=2;k<=n;k++)r*=k;return r};
  const F={'sin':x=>clean(Math.sin(rad(x))),'cos':x=>clean(Math.cos(rad(x))),
    'tan':x=>{if(Math.abs(Math.cos(rad(x)))<1e-12)throw 0;return clean(Math.tan(rad(x)))},
    'asin':x=>inv(Math.asin(x)),'acos':x=>inv(Math.acos(x)),'atan':x=>inv(Math.atan(x)),
    'ln':Math.log,'log':Math.log10,'√':Math.sqrt,'∛':Math.cbrt,'abs':Math.abs,'exp':Math.exp};
  const isNum=t=>t!==undefined&&/^[\d.]/.test(t);
  const startsValue=t=>t!==undefined&&(isNum(t)||t==='π'||t==='e'||t==='('||t==='Ans'||t in F);
  function expr(){
    let v=term().v;
    while(peek()==='+'||peek()==='−'){
      const s=take()==='+'?1:-1, r=term();
      v+=s*(r.pct?v*r.v:r.v); /* 200 + 10% = 220 */
    }
    return v;
  }
  function term(){
    let a=unary(), v=a.v, pct=a.pct;
    while(peek()==='×'||peek()==='÷'||startsValue(peek())){
      const op=(peek()==='×'||peek()==='÷')?take():'×', b=unary().v;
      v=op==='×'?v*b:v/b; pct=false;
    }
    return {v,pct};
  }
  function unary(){
    if(peek()==='−'){take();const u=unary();return {v:-u.v,pct:u.pct}}
    return power();
  }
  function power(){
    let a=postfix();
    if(peek()==='^'){take();return {v:Math.pow(a.v,unary().v),pct:false}}
    return a;
  }
  function postfix(){
    let v=primary(), pct=false;
    for(;;){
      if(peek()==='²'){take();v*=v}
      else if(peek()==='!'){take();v=fact(v)}
      else if(peek()==='%'){take();v/=100;pct=true}
      else return {v,pct};
    }
  }
  function primary(){
    const t=take();
    if(isNum(t)){const n=Number(t);if(Number.isNaN(n))throw 0;return n}
    if(t==='π')return Math.PI;
    if(t==='e')return Math.E;
    if(t==='Ans')return ans;
    if(t==='('){const v=expr();if(peek()===')')take();return v}
    if(t in F){ if(peek()!=='(')throw 0; return F[t](primary()) }
    throw 0;
  }
  const out=expr();
  if(i<tokens.length||!Number.isFinite(out))throw 0;
  return out;
}
const fmt=n=>String(Number(n.toPrecision(12)));

/* ===== Interfaz ===== */
const $=id=>document.getElementById(id);
let tokens=[], ans=0, memory=0, deg=true, done=false, history=[];
try{const s=JSON.parse(localStorage.getItem('qx'));if(s){ans=s.ans||0;memory=s.memory||0;deg=s.deg!==false;history=s.history||[]}}catch(e){}
const save=()=>{try{localStorage.setItem('qx',JSON.stringify({ans,memory,deg,history}))}catch(e){}};

const show=t=>t.join('');
function render(result){
  $('expr').textContent=show(tokens);
  let r=result;
  if(r===undefined){try{r=tokens.length?fmt(evaluate(tokens,deg)):'0'}catch(e){r=tokens.length?'…':'0'}}
  $('res').textContent=r;
  $('res').style.fontSize=r.length>11?'28px':'44px';
  $('mode').textContent=deg?'DEG':'RAD';
  $('mem').textContent='M: '+fmt(memory);
  for(const id of ['expr','res'])$(id).scrollLeft=1e6;
}
function renderHist(){
  $('hist').replaceChildren(...(history.length?history.map(h=>{
    const li=document.createElement('li'),b=document.createElement('button'),s=document.createElement('b');
    b.textContent=h.e;s.textContent='= '+h.r;b.append(s);
    b.onclick=()=>{insert(h.r.replace('-','−'));};
    li.append(b);return li;
  }):[Object.assign(document.createElement('li'),{textContent:'Sin cálculos todavía.'})]));
}
const binary=['+','−','×','÷','^','%','²','!'];
function insert(t){
  if(done){tokens=binary.includes(t)?['Ans']:[];done=false}
  const last=tokens[tokens.length-1];
  if(/^[\d.]$/.test(t)){
    if(last&&/^[\d.]+$/.test(last)){
      if(t==='.'&&last.includes('.'))return;
      tokens[tokens.length-1]=last+t;
    }else tokens.push(t==='.'?'0.':t);
  }else if(['+','×','÷','^'].includes(t)&&['+','−','×','÷','^'].includes(last))tokens[tokens.length-1]=t;
  else if(/^−?[\d.]+(e[+−-]?\d+)?$/.test(t)&&t.length>1){
    if(t[0]==='−')tokens.push('(','−',String(Number(t.slice(1))),')');else tokens.push(t);
  }else tokens.push(t);
  render();
}
function equals(){
  if(!tokens.length)return;
  try{
    const v=evaluate(tokens,deg), r=fmt(v);
    history.unshift({e:show(tokens),r});history=history.slice(0,30);
    ans=v;done=true;save();renderHist();render(r);
  }catch(e){render('Error')}
}
const actions={
  AC(){tokens=[];done=false;render()},
  '⌫'(){
    done=false;const last=tokens.pop();
    if(last&&/^\d|^\d*\./.test(last)&&last.length>1)tokens.push(last.slice(0,-1));
    render();
  },
  '±'(){
    if(done){tokens=['Ans'];done=false}
    const n=tokens.length, value=t=>/^[\d.]|^(π|e|Ans)$/.test(t||'');
    if(tokens[n-1]===')'&&tokens[n-4]==='('&&tokens[n-3]==='−'&&value(tokens[n-2]))tokens.splice(n-4,4,tokens[n-2]);
    else if(!value(tokens[n-1])){insert('−');return}
    else if(tokens[n-2]==='−'&&(n<3||tokens[n-3]==='('))tokens.splice(n-2,1);
    else tokens.splice(n-1,1,'(','−',tokens[n-1],')');
    render();
  },
  '='(){equals()},
  '1/x'(){tokens=['1','÷','(',...(done?['Ans']:tokens),')'];done=false;render()},
  MC(){memory=0;save();render()},
  MR(){insert(memory<0?'−'+fmt(-memory):fmt(memory))},
  'M+'(){addMem(1)},
  'M−'(){addMem(-1)}
};
function addMem(s){try{memory+=s*evaluate(tokens.length?tokens:['0'],deg);save();render()}catch(e){render('Error')}}

/* Teclas: [etiqueta, tokens a insertar o acción, clase] */
function build(id,keys){
  for(const [label,val,cls,name] of keys){
    const b=document.createElement('button');
    b.type='button';b.textContent=label;if(cls)b.className=cls;if(name)b.setAttribute('aria-label',name);
    b.onclick=()=>{
      try{navigator.vibrate&&navigator.vibrate(8)}catch(e){}
      if(typeof val==='string'&&actions[val])return actions[val]();
      [].concat(val??label).forEach(insert);
    };
    $(id).append(b);
  }
}
const fn=n=>[n,[n,'(']];
build('p1',[fn('sin'),fn('cos'),fn('tan'),fn('√'),['x²','²'],['^'],fn('ln'),fn('log'),['π'],['e'],['('],[')']]);
build('p2',[fn('asin'),fn('acos'),fn('atan'),fn('∛'),['n!','!'],['1/x','1/x'],fn('abs'),fn('exp'),['10ˣ',['10','^']],['Ans'],['EE',['×','10','^']],['x³',['^','3']],['MC','MC'],['MR','MR'],['M+','M+'],['M−','M−']]);
build('pad',[['AC','AC','del'],['⌫','⌫','del','Borrar'],['%','%','op'],['÷','÷','op'],
  ['7'],['8'],['9'],['×','×','op'],['4'],['5'],['6'],['−','−','op'],['1'],['2'],['3'],['+','+','op'],
  ['±','±','op','Cambiar signo'],['0'],['.'],['=','=','eq']]);

function tab(n){$('p1').hidden=n!==1;$('p2').hidden=n!==2;$('t1').setAttribute('aria-selected',n===1);$('t2').setAttribute('aria-selected',n===2)}
$('t1').onclick=()=>tab(1);$('t2').onclick=()=>tab(2);
$('mode').onclick=()=>{deg=!deg;done=false;save();render()};
$('mem').onclick=()=>actions.MR();
$('clear').onclick=()=>{history=[];save();renderHist()};
$('copy').onclick=()=>{
  const el=$('res'),flash=t=>{$('copy').textContent=t;setTimeout(()=>$('copy').textContent='Copiar',1300)};
  const select=()=>{getSelection().selectAllChildren(el);flash('Seleccionado')};
  try{navigator.clipboard.writeText(el.textContent).then(()=>flash('Copiado'),select)}catch(e){select()}
};
addEventListener('keydown',e=>{
  const map={'*':'×','/':'÷','-':'−'},k=map[e.key]||e.key;
  if(/^[\d.+×÷−^()%!]$/.test(k))insert(k);
  else if(k==='Enter'||k==='='){e.preventDefault();equals()}
  else if(k==='Backspace')actions['⌫']();
  else if(k==='Escape')actions.AC();
});
renderHist();render();
