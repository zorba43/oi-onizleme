const $=s=>document.querySelector(s),S=OiSepet,V=S.V,R=V.renkler,K=V.kombinasyonlar;
const all=(s,f)=>document.querySelectorAll(s).forEach(f), map=(a,f)=>a.map(f).join('');
const colors=['ATS','KBL',...Array.from(new Set(K.map(k=>k.govde))).filter(g=>!['ATS','KBL'].includes(g))], opts=g=>K.filter(k=>k.govde===g);
const label=k=>S.kombiAd(k.sku)+(k.kosullu?' (koşullu)':'');
const img=(p,a,c='')=>`<img class="${c}" src="${S.yol(p)}" alt="${a}" loading="${c==="roll"?"eager":"lazy"}" decoding="async">`;
const sw=(g,id,on)=>`<button class="swatch" title="${R[g].ad}" aria-label="${R[g].ad}" style="--c:${R[g].hex}" data-id="${id}" aria-pressed="${on}"></button>`;
function select(parent,b){for(const el of parent.children)el.ariaPressed=String(el===b)}
const reduced=matchMedia('(prefers-reduced-motion:reduce)'),intro=$('#intro'),menu=$('#menu');
function skip(){intro.hidden=true;removeEventListener('keydown',skip)}
try{
 if(!reduced.matches&&!sessionStorage.getItem('oiD')){
  sessionStorage.setItem('oiD',1);intro.hidden=false;intro.onclick=skip;
  addEventListener('keydown',skip);setTimeout(skip,1500)
 }
}catch{}
function count(n){
 $('#qty').textContent=n;$('#qty').classList.toggle('full',!!n);
 $('#cart').ariaLabel='Sepete git, '+n+' ürün'
}
S.dinle(count);addEventListener('pageshow',()=>count(S.sayi()));
$('#cart').onclick=S.sepeteGit;
menu.onclick=()=>menu.ariaExpanded=String(menu.ariaExpanded!=='true');
document.onclick=e=>{if(e.target!==menu)menu.ariaExpanded='false'};
const track=$('#track'),rail=$('#rail'),panels=colors.map(g=>opts(g).find(k=>k.bel===g)||opts(g)[0]);
track.innerHTML=map(colors,(g,i)=>`<article style="--glow:color-mix(in srgb,${R[g].hex} 87%,white);--shade:color-mix(in srgb,${R[g].hex} 47%,#090e1a)">
${img('img/rulo/'+R[g].dosya+'_yan.webp',R[g].ad+' rulo','roll')}
<div class="copy">${V.model.ad[0]+V.model.ad.slice(1).toLocaleLowerCase('tr')}<h1>${R[g].ad}</h1>
<p>Bel rengi <b>${R[panels[i].bel].ad}</b></p>
<div class="row">${map(opts(g),k=>sw(k.bel,k.sku,k===panels[i]))}</div>
<button class="cta">Tekli seç <span>${S.fmt(V.fiyat.TEKLI)}</span></button></div></article>`);
rail.innerHTML=map(colors,g=>`<button aria-label="${R[g].ad}" title="${R[g].ad}"></button>`);
all('article',(el,i)=>{
 el.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(!b.dataset.id)return openSingle(panels[i]);
  panels[i]=S.KOMBI[b.dataset.id];select(b.parentNode,b);
  el.querySelector('b').textContent=R[panels[i].bel].ad
 };
 rail.children[i].onclick=()=>go(i)
});
let settled=0,step,index=-1,last=colors.length-1;
function sync(){
 const pos=Math.min(last,scrollY/step),i=Math.round(pos);
 track.style.transform='translate3d('+(-100*(reduced.matches?i:pos))+'%,0,0)';
 $('header').classList.toggle('over',scrollY<=last*step);
 if(index===i)return;
 index=i;select(rail,rail.children[i]);
 all('article',(el,j)=>el.inert=j!==i);
 $('#count').textContent=(i+1)+' / '+colors.length;
 $('#prev').disabled=!i;$('#next').disabled=i===last
}
function layout(){
 const h=$('#stage').offsetHeight;step=Math.round(h*.86);
 $('#vitrin').style.height=h+last*step+'px';sync()
}
function go(i){scrollTo({top:step*Math.max(0,Math.min(last,i)),behavior:reduced.matches?'instant':'smooth'})}
$('#prev').onclick=()=>go(index-1);$('#next').onclick=()=>go(index+1);
addEventListener('resize',layout);addEventListener('scroll',sync,{passive:true});
addEventListener('scrollend',()=>{if(scrollY>=step*last){settled=last;return}if(Math.abs(scrollY-index*step)<2){settled=index;return}go(index===settled?index+Math.sign(scrollY-index*step):index)});
addEventListener('keydown',e=>{
 if(e.key==='Escape')menu.ariaExpanded='false';
 if(scrollY<=last*step&&['ArrowLeft','ArrowRight'].includes(e.key)){
  e.preventDefault();go(index+(e.key==='ArrowRight'?1:-1))
 }
});
layout();
async function photo(el,p,alt){
 const n=new Image();el.latest=n;n.alt=alt;n.decoding='async';n.loading=el.firstChild?'eager':'lazy';n.src=S.yol(p);
 if(!el.firstChild){el.append(n);return}
 try{await n.decode()}catch{return}
 if(el.latest!==n)return;
 const old=Array.from(el.children);
 n.style.opacity=0;el.append(n);n.getBoundingClientRect();n.style.opacity=1;
 setTimeout(()=>old.forEach(o=>o.remove()),reduced.matches?0:350)
}
let single=panels[0],pack=V.setler[0],slots=Array(7).fill(null),active=0;
function palette(el,k,custom=false){
 el.innerHTML='<p></p><div class="row"></div><p></p><div class="row"></div>';
 const [bodyText,bodies,beltText,belts]=el.children;
 bodies.innerHTML=map(colors,g=>sw(g,g,g===k.govde));
 function render(){
  bodyText.textContent='Gövde — '+R[k.govde].ad;
  beltText.textContent=custom?'Bel rengini seçerek hazneyi doldur':'Bel — '+R[k.bel].ad+(k.kosullu?' (koşullu)':'');
  belts.innerHTML=map(opts(k.govde),v=>sw(v.bel,v.sku,!custom&&v===k));
  if(!custom){single=k;photo($('#tekli .photo'),k.img,label(k))}
 }
 bodies.onclick=e=>{
  if(!e.target.dataset.id)return;
  select(bodies,e.target);k=opts(e.target.dataset.id)[0];render()
 };
 belts.onclick=e=>{
  if(!e.target.dataset.id)return;
  k=S.KOMBI[e.target.dataset.id];
  if(custom){
   slots[active]=k.sku;const free=slots.indexOf(null);
   active=free<0?(active+1)%7:free;update()
  }else{render();belts.querySelector('[aria-pressed=true]').focus({preventScroll:true})}
 };
 render()
}
function openSingle(k){
 palette($('#single'),k);$('#tekli').scrollIntoView();
 $('#tekli').tabIndex=-1;$('#tekli').focus({preventScroll:true})
}
$('#model').textContent=V.model.kesim+'. '+V.model.satir;
palette($('#single'),single);palette($('#picker'),single,true);
function drum(el,list,edit){
 if(!el.children.length){
  el.innerHTML=img('img/tambur/bos_ust_1x.webp','Tambur kutu');
  V.hazneler.forEach(({x,y,r},i)=>{
   const b=document.createElement(edit?'button':'span');b.className='slot';
   b.style.cssText=`left:${100*(x-r)}%;top:${100*(y-r)}%;width:${200*r}%`;
   if(edit)b.onclick=()=>{active=i;update()};
   el.append(b)
  })
 }
 list.forEach((sku,i)=>{
  const b=el.children[i+1],k=S.KOMBI[sku];
  b.title=(i+1)+'. hazne, '+(k?label(k):'boş');
  if(edit){b.ariaLabel=b.title;b.ariaPressed=String(i===active)}
  if(k){
   if(b.textContent)b.replaceChildren();
   if(b.dataset.sku!==sku)photo(b,'img/rulo/'+R[k.govde].dosya+'_ust_1x.webp',label(k))
  }else{b.latest=null;b.textContent=i+1}
  b.dataset.sku=sku||''
 })
}
function update(){
 drum($('#ozel .drum'),slots,true);
 $('#amount').textContent=slots.filter(Boolean).length+' / 7 dolu. '+(active+1)+'. hazne seçili'+(slots[active]?' — '+label(S.KOMBI[slots[active]]):'.')
}
$('#random').onclick=()=>{slots=slots.map(()=>K[Math.floor(Math.random()*K.length)].sku);active=0;update()};
$('#empty').onclick=()=>{slots.fill(null);active=0;update()};update();
V.setler.forEach(st=>{
 const b=document.createElement('button');b.className='choice';
 b.innerHTML=st.ad+'<span>'+map(st.hazneler,sku=>{
  const k=S.KOMBI[sku];
  return `<i title="${label(k)}" style="--c:${R[k.govde].hex};--b:${R[k.bel].hex}"></i>`
 })+'</span>';
 b.onclick=()=>{
  pack=st;select($('#packs'),b);$('#desc').textContent=st.satir;
  drum($('#set .drum'),st.hazneler,false)
 };
 $('#packs').append(b)
});
$('#packs button').click();
let timer;
function notify(t){
 $('#notice').textContent=t;clearTimeout(timer);
 timer=setTimeout(()=>$('#notice').textContent='',2800)
}
function purchase(id,type,add){
 const el=$(id+' .buy');let size;
 el.innerHTML=`<div class="line">Beden<a href="#beden">Beden rehberi</a></div><div class="sizes">${map(V.bedenler,b=>'<button class="choice" aria-pressed="false">'+b+'</button>')}</div>
 <div class="line"><strong>${S.fmt(V.fiyat[type])}</strong><button class="add">Sepete ekle</button></div>`;
 all(id+' .sizes button',b=>b.onclick=()=>{size=b.textContent;select(b.parentNode,b)});
 el.querySelector('.add').onclick=()=>{
  if(type==='CUSTOM7'&&slots.includes(null))return notify('Önce yedi hazneyi de doldur.');
  if(!size)return notify('Sepete eklemek için beden seç.');
  const before=S.sayi();add(size);
  notify(S.sayi()>before?'Sepete eklendi. Beden '+size:'Sepet kaydedilemedi. Depolama iznini kontrol et.')
 }
}
purchase('#tekli','TEKLI',b=>S.tekli(single.sku,b));
purchase('#set','SET7',b=>S.set(pack.id,b));
purchase('#ozel','CUSTOM7',b=>S.ozel([...slots],b));
$('#groups').innerHTML=map(Object.entries(V.koleksiyonlar),([id,c])=>`<h3>${c.ad}</h3><p>${c.satir}</p><div class="grid">${map(K.filter(k=>k.kol===id),k=>`<button class="item" data-id="${k.sku}">${img(k.img_k,'')}${label(k)}</button>`)}</div>`);
$('#groups').onclick=e=>{const b=e.target.closest('button');if(b)openSingle(S.KOMBI[b.dataset.id])};
const cases=['01_7li_kapali','02_7li_acik','03_7li_ustten','04_7li_yandan','05_tekli_kapali','06_tekli_acik','07_aile'];
['Kapalı','Açık','Üstten','Yandan','Kapalı','Açık','İki kutu'].forEach((t,i)=>{
 const b=document.createElement('button');b.className='choice';b.textContent=t;
 b.onclick=()=>{
  all('#kutu button',btn=>btn.ariaPressed=String(btn===b));
  photo($('#kutu .photo'),'img/kutu/'+cases[i]+'.webp',(i<4?'Tambur ':i<6?'Fişek ':'')+t)
 };
 $(i<4?'#cases':'#tube').append(b)
});
$('#cases button').click();
const waist=['72–78','79–85','86–93','94–101','102–109','110–117'],hip=['88–94','95–101','102–108','109–115','116–122','123–129'];
$('tbody').innerHTML=map(V.bedenler,(b,i)=>`<tr><td><svg width="40" height="40" aria-hidden="true">${map(V.bedenler,(_,j)=>`<circle cx="20" cy="7" r="5" transform="rotate(${60*j} 20 20)" fill="${j<=i?'#C9A24A':'none'}" stroke="#ede8df"/>`)}</svg>${b}</td><td>${waist[i]}</td><td>${hip[i]}</td></tr>`);
$('footer div').innerHTML=map(Object.entries({sss:'SSS',beden:'Beden rehberi',bakim:'Bakım',kvkk:'KVKK',cerez:'Çerez','mesafeli-satis':'Mesafeli satış','on-bilgilendirme':'Ön bilgilendirme',iade:'İade','cayma-formu':'Cayma formu',kullanim:'Kullanım'}),([id,t])=>`<a href="${S.sayfaUrl(id)}">${t}</a>`);




