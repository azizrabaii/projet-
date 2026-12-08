
const ICON={'Processors':'🧠','Graphics cards':'🎮','Memory':'📟','Storage':'💾','Peripherals':'🖥️'};
let P=[],CATS=[],C={},U=null,N=0,cat='All',term='',flash=null;
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>Number(n).toFixed(2)+' €';
const cart=()=>C, user=()=>U;
async function api(a,body){
  const r=await fetch('api.php?a='+a,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});
  const d=await r.json(); if(!r.ok) throw new Error(d.error||'Error'); return d;
}
async function sync(){
  const [p,m,c]=await Promise.all([api('products'),api('me'),api('cart')]);
  P=p.map(x=>({...x,price:+x.price,stock:+x.stock,icon:ICON[x.cat]||'🖥️'}));
  CATS=[...new Set(P.map(x=>x.cat))]; U=m.user; N=m.orders; C=c;
}
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');setTimeout(()=>e.classList.remove('on'),1600)}
function card(p){
  const low=p.stock<=5;
  return `<article class="card"><div class="pic">${p.icon}</div><h3>${esc(p.name)}</h3><p>${esc(p.desc)}</p>
  <div class="price">${Math.floor(p.price)}<small>${p.price%1?'':'00'} €</small></div>
  <div class="stock ${low?'low':''}">${low?'Only '+p.stock+' left':'In stock'}</div>
  <button class="btn" data-add="${p.id}">Add to cart</button></article>`}

const pages={
  home(){
    const top=[...P].sort((a,b)=>b.price-a.price).slice(0,4);
    return `<section class="hero"><h1>Build the PC you actually want.</h1><p>Processors, graphics cards, memory, storage and peripherals.</p><a class="btn o" href="#products">Shop all parts</a></section>
    <h2>Shop by category</h2><div class="chips">${CATS.map(c=>`<button data-cat="${c}">${c}</button>`).join('')}</div>
    <h2>Top picks</h2><div class="grid">${top.map(card).join('')}</div>`},
  products(){
    const list=P.filter(p=>(cat=='All'||p.cat==cat)&&(p.name+p.desc).toLowerCase().includes(term.toLowerCase()));
    return `<h2>Products</h2><div class="chips">${['All',...CATS].map(c=>`<button data-cat="${c}" class="${c==cat?'on':''}">${c}</button>`).join('')}</div>
    ${list.length?`<div class="grid">${list.map(card).join('')}</div>`:'<p>No part matches your search. Try another name.</p>'}`},
  cart(){
    const c=cart(),rows=Object.keys(c).map(id=>({p:P.find(x=>x.id==id),q:c[id]}));
    const total=rows.reduce((s,r)=>s+r.p.price*r.q,0);
    const m=flash?`<div class="msg ${flash.err?'err':''}">${esc(flash.t)}</div>`:'';flash=null;
    if(!rows.length)return `<h2>Your cart</h2>${m}<p>Your cart is empty. <a href="#products">Find your next part</a>.</p>`;
    return `<h2>Your cart</h2>${m}<div class="wrap"><table><tr><th>Product</th><th>Price</th><th>Qty</th><th>Subtotal</th><th></th></tr>
    ${rows.map(r=>`<tr><td>${r.p.icon} ${esc(r.p.name)}</td><td>${money(r.p.price)}</td>
    <td><input type="number" min="1" max="${r.p.stock}" value="${r.q}" data-qty="${r.p.id}" aria-label="Quantity"></td>
    <td>${money(r.p.price*r.q)}</td><td><button class="link" data-rm="${r.p.id}">Remove</button></td></tr>`).join('')}</table></div>
    <p class="total">Total: <b>${money(total)}</b></p><div style="text-align:right"><button class="btn o" id="checkout">Place order</button></div>`},
  login(){
    const u=user();
    if(u)return `<div class="box"><h2>Hello, ${esc(u.name)}</h2><p>You have ${N} order(s).</p><button class="btn" id="logout">Log out</button></div>`;
    const m=flash?`<div class="msg ${flash.err?'err':''}">${esc(flash.t)}</div>`:'';flash=null;
    return `${m}<div class="two"><form class="box" id="lf"><h2>Log in</h2><label>Email<input type="email" name="email" required></label><label>Password<input type="password" name="pw" required></label><button class="btn">Log in</button></form>
    <form class="box" id="rf"><h2>Create an account</h2><label>Name<input name="name" required></label><label>Email<input type="email" name="email" required></label><label>Password<input type="password" name="pw" minlength="6" required></label><button class="btn">Sign up</button></form></div>`}
};

function head(){
  $('#cc').textContent=Object.values(C).reduce((a,b)=>a+b,0);
  $('#userlink').textContent=U?'Hello, '+U.name:'Log in';
  $('#sub').innerHTML=['All',...CATS].map(c=>`<a data-cat="${c}">${c}</a>`).join('');
}
async function route(){
  try{await sync()}catch(e){$('#app').innerHTML='<div class="msg err">Cannot reach the database. Open this page through a PHP server (http://localhost/...), import database.sql and check config.php.</div>';return}
  const r=location.hash.slice(1);const page=pages[r]?r:'home';
  $('#app').innerHTML=pages[page]();head();scrollTo(0,0);
}
async function act(fn){try{await fn()}catch(e){toast(e.message)}}
addEventListener('hashchange',route);
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-add],[data-cat],[data-rm],#checkout,#logout');if(!t)return;
  if(t.dataset.add)act(async()=>{C=await api('cart_set',{id:+t.dataset.add,qty:(C[t.dataset.add]||0)+1});head();toast('Added to cart')});
  else if(t.dataset.cat){cat=t.dataset.cat;term='';$('#q').value='';location.hash!=='#products'?location.hash='products':route()}
  else if(t.dataset.rm)act(async()=>{await api('cart_set',{id:+t.dataset.rm,qty:0});route()});
  else if(t.id==='logout')act(async()=>{await api('logout',{});location.hash='home';route()});
  else if(t.id==='checkout')act(async()=>{
    if(!U){flash={t:'Log in to place your order.',err:1};location.hash='login';return}
    try{const o=await api('checkout',{});flash={t:'Order #'+o.order+' confirmed. Thank you!'}}catch(er){flash={t:er.message,err:1}}
    route();
  });
});
document.addEventListener('change',e=>{
  if(e.target.dataset.qty)act(async()=>{await api('cart_set',{id:+e.target.dataset.qty,qty:+e.target.value||1});route()});
});
document.addEventListener('submit',e=>{
  e.preventDefault();const f=e.target,d=Object.fromEntries(new FormData(f));
  if(f.id==='sf'){term=$('#q').value;cat='All';location.hash!=='#products'?location.hash='products':route()}
  else if(f.id==='rf'||f.id==='lf')(async()=>{
    try{await api(f.id==='rf'?'register':'login',d);location.hash='home';route()}
    catch(er){flash={t:er.message,err:1};route()}
  })();
});
route();