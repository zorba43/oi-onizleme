/* Oi site taslağı · vanilla JS, bağımlılık yok */
(() => {
"use strict";
const V = window.OI_VERI;
const $ = (s, k = document) => k.querySelector(s);
const $$ = (s, k = document) => [...k.querySelectorAll(s)];
const ana = $("#ana");
const AZ = matchMedia("(prefers-reduced-motion: reduce)").matches;
const TL = n => n == null ? "— TL" : n.toLocaleString("tr-TR") + " TL";
const KOMBI = Object.fromEntries(V.kombinasyonlar.map(k => [k.sku, k]));
const R = k => V.renkler[k];
const GOVDELER = ["BRT", "KRS", "DMN", "GCE", "KBL", "ATS", "KND", "FLD"];   // KND/FLD: 2026-12-20 Faz 1
const kombiAd = k => `${R(k.govde).ad} / ${R(k.bel).ad}`;
const ruloImg = (govde, aci = "ust") => `img/rulo/${R(govde).dosya}_${aci}_1x.webp`;
const bekle = ms => new Promise(r => setTimeout(r, AZ ? 0 : ms));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/* ---------- ses (varsayılan kapalı) ---------- */
let ses = localStorage.getItem("oi_ses") === "1", actx = null;
function tik(perde = 0) {
  if (!ses) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const t = actx.currentTime, o = actx.createOscillator(), g = actx.createGain(), f = actx.createBiquadFilter();
    o.type = "square"; o.frequency.setValueAtTime(1900 * Math.pow(2, perde / 1200), t);
    o.frequency.exponentialRampToValueAtTime(420, t + 0.035);
    f.type = "highpass"; f.frequency.value = 900;
    g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    o.connect(f).connect(g).connect(actx.destination); o.start(t); o.stop(t + 0.07);
  } catch (e) {}
}
const sesD = $("#ses-dugme");
sesD.setAttribute("aria-pressed", ses);
sesD.addEventListener("click", () => { ses = !ses; localStorage.setItem("oi_ses", ses ? "1" : "0"); sesD.setAttribute("aria-pressed", ses); tik(300); });

/* ---------- bildirim, ışık kutusu ---------- */
let bT;
function bildir(m) { const b = $("#bildirim"); b.textContent = m; b.classList.add("gorun"); clearTimeout(bT); bT = setTimeout(() => b.classList.remove("gorun"), 2600); }
const ik = $("#isik-kutu");
function isik(src, alt) { $("img", ik).src = src; $("img", ik).alt = alt || ""; ik.hidden = false; document.body.classList.add("kilit"); $(".isik-kapat", ik).focus(); }
function isikKapat() { ik.hidden = true; document.body.classList.remove("kilit"); }
ik.addEventListener("click", isikKapat);
addEventListener("keydown", e => { if (e.key === "Escape" && !ik.hidden) isikKapat(); });

/* ---------- sepet ---------- */
let sepet = JSON.parse(localStorage.getItem("oi_sepet") || "[]");
// O03: tutar her zaman ürün verisinden (V.fiyat) hesaplanır; sepette saklanan fiyat yalnız eski kayıtlar için yedek
const birim = s => (V.fiyat && V.fiyat[s.tip]) ?? s.fiyat;
sepet.forEach(s => s.fiyat = birim(s));
// O04: kargo, tahmini teslimat ve iade aynı veriden; karar verilmemişse açıkça yazılır
const TS = V.teslimat || {};
const kargoUcret = ara => TS.kargo == null ? null : (TS.ucretsizEsik != null && ara >= TS.ucretsizEsik ? 0 : TS.kargo);
const ozetSatirlar = ara => { const k = kargoUcret(ara);
  return `<div class="ozet-satir"><span>Ara toplam</span><span>${TL(ara)}</span></div>
  <div class="ozet-satir"><span>Kargo</span><span>${k == null ? "Ücret karar bekliyor" : k === 0 ? "Ücretsiz" : TL(k)}</span></div>
  <div class="ozet-satir"><span>Tahmini teslimat</span><span>${TS.sure || "Karar bekliyor"}</span></div>
  <div class="ozet-satir toplam"><span>Toplam${k == null ? " (kargo hariç)" : ""}</span><span>${TL(ara + (k || 0))}</span></div>
  <p style="color:var(--sis);font-size:.8rem;margin:0">Mührü açılmamış ürün ${TS.iadeGun || 14} gün içinde iade edilir. <a href="#/sayfa/iade">İade koşulları</a></p>`; };
function sepetKaydet(zipla) {
  localStorage.setItem("oi_sepet", JSON.stringify(sepet));
  const n = sepet.reduce((a, s) => a + s.adet, 0), b = $("#sepet-sayi");
  b.textContent = n; b.classList.toggle("dolu", n > 0);
  if (zipla) { b.classList.add("zipla"); setTimeout(() => b.classList.remove("zipla"), 300); }
}
function sepeteEkle(oge) {
  const ayni = sepet.find(s => s.anahtar === oge.anahtar);
  if (ayni) ayni.adet++; else sepet.push({ ...oge, adet: 1 });
  sepetKaydet(true); tik(600); bildir("Sepete eklendi.");
}
sepetKaydet();

/* ---------- ortak parçalar ---------- */
const bedenIkon = n => `<span class="beden-ikon" aria-hidden="true">${[1,2,3,4,5,6].map(i => `<i class="${i <= n ? "d" : ""}"></i>`).join("")}</span>`;
const bedenDugmeleri = sec => V.bedenler.map((b, i) =>
  `<button class="secenek" data-beden="${b}" aria-pressed="${sec === b}" aria-label="${b} beden, ${i + 1} dolu hazne">${b}${bedenIkon(i + 1)}</button>`).join("");
function miniTambur(skus) {
  return `<span class="mini-tambur" aria-hidden="true">${V.hazneler.map((h, i) => {
    const k = KOMBI[skus[i]]; return k ? `<i style="left:${h.x * 100}%;top:${h.y * 100}%;background:${R(k.govde).hex};--bel:${R(k.bel).hex}"></i>` : "";
  }).join("")}</span>`;
}
// dizilimdeki 7 sku → hazne numarası sırası: hazne 2..7 dış halka, hazne 1 göbek
const DIS_SIRA = [2, 3, 4, 5, 6, 7], GOBEK = 1;
const setHazneleri = s => { const m = {}; DIS_SIRA.forEach((no, i) => m[no] = s.hazneler[i]); m[GOBEK] = s.hazneler[6]; return m; };
const hazneSkuDizisi = m => V.hazneler.map(h => m[h.no]);

/* ---------- INTRO ---------- */
async function intro() {
  const el = $("#intro"), ilk = !localStorage.getItem("oi_intro");
  document.body.classList.add("kilit");
  let bitti = false;
  const kapat = () => { if (bitti) return; bitti = true; el.classList.add("bitti"); document.body.classList.remove("kilit"); localStorage.setItem("oi_intro", "1"); setTimeout(() => el.remove(), 450); };
  el.addEventListener("click", kapat);
  addEventListener("keydown", e => { if (["Escape", "Enter", " "].includes(e.key)) kapat(); }, { once: true });
  $("#intro-gec").addEventListener("click", kapat);
  try {
    const svg = await (await fetch("img/logo/logo_anim.svg")).text();
    $("#intro-logo").innerHTML = svg;
  } catch (e) { $("#intro-logo").innerHTML = `<img src="img/logo/Oi_logo_pirinc.svg" alt="Oi">`; }
  const s = $("#intro-logo svg");
  if (s) { $("#zemin", s).style.fill = "transparent"; }
  if (AZ || !s) { $("#intro-slogan").classList.add("gorun"); setTimeout(kapat, 1000); return; }
  const hazneler = $$("#hazneler path", s), mermi = $("#mermi", s), cizgi = $("#halka-cizgi", s), halka = $("#halka", s), bosluk = $("#bosluk", s);
  hazneler.forEach(p => p.style.transformOrigin = `${p.dataset.cx}px ${p.dataset.cy}px`);
  if (!ilk) {
    $("#intro-slogan").classList.add("gorun");
    s.animate([{ opacity: 0, transform: "scale(.96)" }, { opacity: 1, transform: "none" }], { duration: 450, easing: "cubic-bezier(.2,0,0,1)" });
    setTimeout(kapat, 800); return;
  }
  setTimeout(() => $("#intro-gec").classList.add("gorun"), 600);
  halka.style.opacity = 0; bosluk.style.opacity = 0;
  cizgi.style.opacity = 1;
  cizgi.animate([{ strokeDashoffset: 1000 }, { strokeDashoffset: 0 }], { duration: 720, delay: 120, easing: "cubic-bezier(.65,0,.35,1)", fill: "both" });
  setTimeout(() => { halka.style.opacity = 1; bosluk.style.opacity = 1; cizgi.style.opacity = 0; }, 880);
  hazneler.forEach((p, i) => {
    p.animate([{ transform: "scale(0)" }, { transform: "scale(1.12)", offset: .7 }, { transform: "scale(1)" }],
      { duration: 220, delay: 900 + i * 100, easing: "cubic-bezier(.2,0,0,1)", fill: "both" });
    setTimeout(() => tik(i * 25), 1020 + i * 100);
  });
  mermi.animate([{ transform: "translateY(60px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 520, delay: 1550, easing: "cubic-bezier(.2,0,0,1)", fill: "both" });
  setTimeout(() => $("#intro-slogan").classList.add("gorun"), 1950);
  setTimeout(kapat, 2900);
}

/* ---------- SAYFA: SEÇİM ---------- */
const SECIM = [
  { yol: "#/tekli", ad: "Tekli", satir: "Bir boxer. Bir fişek.", fiyat: V.fiyat.TEKLI, img: "hero_tekli", alt: "Siyah gövdeli, pirinç kapaklı tekli Fişek tüp" },
  { yol: "#/tamdolu", ad: "Tam Dolu 7'li", satir: "Yedi hazne. Hazır dizilim.", fiyat: V.fiyat.SET7, img: "hero_7li", alt: "Lacivert şarjör kutu, kapağında pirinç kabartma logo" },
  { yol: "#/tambur", ad: "Kendi Şarjörün", satir: "Her hazne senin kararın.", fiyat: V.fiyat.CUSTOM7, img: "hero_7li_custom", alt: "Açık şarjör kutu, rulolar haznelerde" },
];
function sayfaSecim() {
  ana.innerHTML = `
  <section class="secim sayfa">
    <div class="secim-bas">
      <div><span class="etiket">Oi · Seçimini yap</span><h1>Nasıl<br>yükleyelim?</h1></div>
      <p class="secim-alt">Tek bir boxer ya da yedi hazneli bir şarjör. Seçim senin.</p>
    </div>
    <div class="kartlar" id="kartlar">
      ${SECIM.map((k, i) => `
      <a class="kart" href="${k.yol}" data-i="${i}">
        <div class="kart-gorsel"><img src="img/hero/${k.img}_1x.webp" srcset="img/hero/${k.img}_1x.webp 1200w, img/hero/${k.img}.webp 2400w" sizes="(max-width:980px) 100vw, 33vw" alt="${k.alt}" ${i ? 'loading="lazy"' : ""}></div>
        <span class="kart-no" aria-hidden="true">${i + 1}</span>
        <div class="kart-govde">
          <h2>${k.ad}</h2><span class="kart-fiyat">${TL(k.fiyat)}</span>
          <p class="kart-satir">${k.satir}</p>
          <span class="kart-cta">Seç <i></i></span>
        </div>
      </a>`).join("")}
    </div>
    <div class="secim-ipucu"><span><kbd>1</kbd><kbd>2</kbd><kbd>3</kbd>seç</span><span><kbd>Enter</kbd>yükle</span></div>
  </section>
  <section class="serit">
    <div class="serit-metin">
      <span class="etiket">Kutu</span>
      <h2>Kutu atılmaz.<br>Çekmecede kalır.</h2>
      <p>Lacivert şarjör kutu yedi hazneyle gelir. Boxer'lar rulo hâlinde haznelerine oturur; kutu boşaldığında çekmecenin düzenleyicisi olur. Kapakta pirinç kabartma logo, açılışta mühür.</p>
      <a class="metin-link" href="#/tambur">Şarjörünü kur →</a>
    </div>
    <img src="img/tambur/dolu_ust_1x.webp" alt="Üstten açık şarjör kutu, yedi haznede rulo boxer" loading="lazy">
  </section>
  <section class="serit ters">
    <div class="serit-metin">
      <span class="etiket">Koleksiyon 2027</span>
      <h2>Sekiz renk.<br>Sekiz isim.</h2>
      <p>Sekiz gövde rengi, her birinin kendi adı ve üç bel lastiği var. Tek ton, sessiz kontrast ya da Ateş ve Kobalt vurgusu. Logo belde, düz baskı.</p>
      <a class="metin-link" href="#/koleksiyon">Koleksiyonu gör →</a>
    </div>
    <img src="img/urun/OI-02-GCE-DVT.webp" alt="Gece gövde, Devetüyü bel NÖBET boxer" loading="lazy" style="background:#f4f1ec">
  </section>
  <section class="serit">
    <div class="serit-metin">
      <span class="etiket">Beden</span>
      <h2>Dolu hazneyi say.<br>Bedenin o.</h2>
      <p>Etikette altı hazneli bir ikon var. Bir dolu hazne S, altı dolu hazne 3XL. ${bedenIkon(3)}</p>
      <a class="metin-link" href="#/sayfa/beden">Beden rehberi →</a>
    </div>
    <img src="img/rulo/ates_yan_1x.webp" alt="Rulo hâlinde Ateş renk boxer, belde düz baskı Oi logosu" loading="lazy" style="background:radial-gradient(#1B2F4B,#0E1A2B 70%)">
  </section>`;
  const kartlar = $$(".kart"), kap = $("#kartlar");
  let sec = -1;
  const isaretle = i => { sec = i; kartlar.forEach((k, j) => k.classList.toggle("secili", j === i)); kap.classList.toggle("odakli", i >= 0); };
  kartlar.forEach((k, i) => {
    k.addEventListener("click", e => { e.preventDefault(); isaretle(i); k.classList.add("atesle"); tik(200); setTimeout(() => location.hash = k.getAttribute("href"), AZ ? 0 : 280); });
    k.addEventListener("mouseenter", () => tik(-400));
  });
  kap.addEventListener("mouseleave", () => isaretle(-1));
  sayfaTus = e => {
    if (e.target.matches("input,textarea")) return;
    if (["1", "2", "3"].includes(e.key)) { const i = +e.key - 1; if (sec === i) kartlar[i].click(); else { isaretle(i); kartlar[i].focus(); tik(i * 100); } }
    if (e.key === "Enter" && sec >= 0 && document.activeElement === document.body) kartlar[sec].click();
  };
}

/* ---------- SAYFA: TEKLİ ---------- */
function sayfaTekli(skuParam) {
  const bas = KOMBI[skuParam] || KOMBI["OI-02-GCE-GCE"];
  const d = { govde: bas.govde, bel: bas.bel, beden: null };
  ana.innerHTML = `
  <section class="urun sayfa">
    <div class="sahne">
      <div class="sahne-ust"><span>Tekli · Fişek tüp</span><span id="t-renk"></span></div>
      <div class="tup-sahne" id="tup">
        <img class="tup-kapali" src="img/fisek/fisek_kapali_1x.webp" alt="">
        <img class="tup-acik" id="tup-acik" alt="">
      </div>
      <span class="sahne-not">Ø79,6 × 102 mm · pirinç kapak</span>
    </div>
    <div class="panel">
      <div><span class="etiket">OI-02 · Trunk</span><h1 id="t-isim"></h1><p class="panel-alt">${V.model.satir} Tek boxer, pirinç kapaklı Fişek tüpte gelir. Tüp sonra çorap ya da kol düğmesi kutusu olur.</p></div>
      <div class="grup"><h3>Gövde <span id="t-govde"></span></h3><div class="renkler" id="t-govdeler"></div></div>
      <div class="grup"><h3>Bel <span id="t-bel"></span></h3><div class="renkler" id="t-beller"></div><p class="yakinda" id="t-yakinda" hidden>Testten sonra</p></div>
      <div class="grup"><h3>Beden <a href="#/sayfa/beden" style="color:var(--sis);font-size:.8rem;letter-spacing:.08em;text-transform:none">Beden rehberi</a></h3><div class="secenekler" id="t-bedenler">${bedenDugmeleri(null)}</div></div>
      <button class="kucuk-foto" id="t-foto" type="button"><img alt=""><span><b id="t-sku"></b>Ürünü yakından gör</span></button>
      <div class="fiyat-satir"><span class="fiyat">${TL(V.fiyat.TEKLI)}</span><span class="fiyat-not">KDV dahil · taslak fiyat</span></div>
      <button class="dugme tam" id="t-ekle" type="button">Beden seç</button>
    </div>
  </section>`;
  const tup = $("#tup"), acik = $("#tup-acik");
  acik.src = `img/fisek/${R(d.govde).dosya}_acik.webp`;
  setTimeout(() => { tup.classList.add("acik"); tik(); }, AZ ? 0 : 450);
  function ciz(govdeDegisti) {
    const k = KOMBI[`OI-02-${d.govde}-${d.bel}`];
    $("#t-govdeler").innerHTML = GOVDELER.map(g => `<button class="renk" style="background:${R(g).hex}" data-g="${g}" aria-pressed="${g === d.govde}" aria-label="Gövde ${R(g).ad}" title="${R(g).ad}"></button>`).join("");
    const beller = V.kombinasyonlar.filter(x => x.govde === d.govde);
    $("#t-beller").innerHTML = beller.map(x => `<button class="renk bel" style="background:${R(x.bel).hex}" data-b="${x.bel}" aria-pressed="${x.bel === d.bel}" ${x.kosullu ? "disabled" : ""} aria-label="Bel ${R(x.bel).ad}${x.kosullu ? ", yakında" : ""}" title="${R(x.bel).ad}${x.kosullu ? " · yakında" : ""}"></button>`).join("");
    $("#t-yakinda").hidden = !beller.some(x => x.kosullu);
    $("#t-isim").textContent = R(d.govde).isim; $("#t-govde").textContent = R(d.govde).ad; $("#t-bel").textContent = R(d.bel).ad;
    $("#t-renk").textContent = kombiAd(k);
    $("#t-sku").textContent = `${k.sku} · ${kombiAd(k)}`;
    $("#t-foto img").src = k.img_k;
    const ekle = $("#t-ekle"); ekle.disabled = !d.beden; ekle.textContent = d.beden ? `Sepete ekle · ${d.beden}` : "Beden seç";
    if (govdeDegisti && tup.classList.contains("acik") && !AZ) {
      acik.classList.remove("gir"); acik.classList.add("cik");
      setTimeout(() => { acik.src = `img/fisek/${R(d.govde).dosya}_acik.webp`; acik.classList.remove("cik"); void acik.offsetWidth; acik.classList.add("gir"); setTimeout(() => tik(), 420); }, 320);
    } else acik.src = `img/fisek/${R(d.govde).dosya}_acik.webp`;
    history.replaceState(null, "", `#/tekli/${k.sku}`);
  }
  $(".panel").addEventListener("click", e => {
    const g = e.target.closest("[data-g]"), b = e.target.closest("[data-b]"), bd = e.target.closest("[data-beden]");
    if (g && g.dataset.g !== d.govde) { d.govde = g.dataset.g; d.bel = d.govde; ciz(true); tik(-200); }
    if (b) { d.bel = b.dataset.b; ciz(); tik(100); }
    if (bd) { d.beden = bd.dataset.beden; $$("#t-bedenler [data-beden]").forEach(x => x.setAttribute("aria-pressed", x === bd)); ciz(); tik(250); }
  });
  $("#t-foto").addEventListener("click", () => { const k = KOMBI[`OI-02-${d.govde}-${d.bel}`]; isik(k.img, kombiAd(k)); });
  $("#t-ekle").addEventListener("click", () => {
    const k = KOMBI[`OI-02-${d.govde}-${d.bel}`];
    sepeteEkle({ anahtar: `T|${k.sku}|${d.beden}`, tip: "TEKLI", ad: `Tekli · ${V.renkler[k.govde].isim}`, detay: `${kombiAd(k)} · ${d.beden} · Fişek tüp`, sku: `${k.sku}-${d.beden}`, fiyat: V.fiyat.TEKLI, img: k.img_k });
  });
  ciz();
}

/* ---------- şarjör sahnesi (Tam Dolu ve Kendi Şarjörün ortak) ---------- */
function tamburHTML() {
  return `<div class="tambur-sahne" id="tambur">
    <span class="yukleme-noktasi" aria-hidden="true"></span>
    <div class="tambur-don" id="tambur-don">
      <img class="kutu" src="img/tambur/bos_ust_1x.webp" srcset="img/tambur/bos_ust_1x.webp 1024w, img/tambur/bos_ust.webp 2048w" sizes="620px" alt="Üstten açık lacivert şarjör kutu, yedi hazne">
      ${V.hazneler.map(h => `<button class="hazne" type="button" data-no="${h.no}" style="left:${h.x * 100}%;top:${h.y * 100}%;--r:${h.r}" aria-label="Hazne ${h.no}${h.no === GOBEK ? " (göbek)" : ""}, boş"></button>`).join("")}
    </div>
    <div class="kapak" id="kapak"><img src="img/tambur/kapali_ust_1x.webp" alt=""><span class="parilti"></span></div>
  </div>`;
}
function hazneDoldur(no, sku, anim) {
  const h = $(`.hazne[data-no="${no}"]`); if (!h) return;
  h.innerHTML = "";
  const k = KOMBI[sku];
  h.setAttribute("aria-label", `Hazne ${no}${no === GOBEK ? " (göbek)" : ""}, ${k ? kombiAd(k) : "boş"}`);
  if (!k) return;
  const img = new Image(); img.className = "rulo" + (anim ? " otur" : ""); img.alt = ""; img.src = ruloImg(k.govde);
  h.appendChild(img);
}

/* ---------- SAYFA: TAM DOLU ---------- */
function sayfaTamDolu() {
  const d = { set: V.setler[0], beden: null };
  ana.innerHTML = `
  <section class="urun sayfa">
    <div class="sahne"><div class="sahne-ust"><span>Tam Dolu 7'li</span><span id="d-ad"></span></div>${tamburHTML()}<span class="sahne-not">Ø247 × 104 mm · lacivert şarjör kutu</span></div>
    <div class="panel">
      <div><span class="etiket">Yedi hazne · hazır dizilim</span><h1>Tam Dolu 7'li</h1><p class="panel-alt">Dizilimi ve bedenini seç. Yedi boxer, lacivert şarjör kutuda yüklü gelir. Kutu çekmecede düzenleyici olarak kalır.</p></div>
      <div class="grup"><h3>Dizilim <span>Kararsızsan Çekirdek.</span></h3><div class="dizilimler" id="d-liste">
        ${V.setler.map(s => `<button class="dizilim" type="button" data-set="${s.id}" aria-pressed="false">${miniTambur(hazneSkuDizisi(setHazneleri(s)))}<span><b>${s.ad}</b><span>${s.satir}</span></span></button>`).join("")}
      </div></div>
      <div class="grup"><h3>Beden <span>Yedi boxer, tek beden</span></h3><div class="secenekler" id="d-bedenler">${bedenDugmeleri(null)}</div></div>
      <div class="fiyat-satir"><span class="fiyat">${TL(V.fiyat.SET7)}</span><span class="fiyat-not">Yedi tekliden ${TL(V.fiyat.TEKLI * 7 - V.fiyat.SET7)} az</span></div>
      <button class="dugme tam" id="d-ekle" type="button">Beden seç</button>
    </div>
  </section>`;
  let jeton = 0;
  async function goster() {
    const j = ++jeton, m = setHazneleri(d.set);
    $$("#d-liste .dizilim").forEach(b => b.setAttribute("aria-pressed", b.dataset.set === d.set.id));
    $("#d-ad").textContent = d.set.ad;
    V.hazneler.forEach(h => hazneDoldur(h.no, null));
    for (const no of [...DIS_SIRA, GOBEK]) { await bekle(90); if (j !== jeton) return; hazneDoldur(no, m[no], true); tik(no * 20); }
  }
  function dugme() { const b = $("#d-ekle"); b.disabled = !d.beden; b.textContent = d.beden ? `Sepete ekle · ${d.set.ad} · ${d.beden}` : "Beden seç"; }
  $(".panel").addEventListener("click", e => {
    const s = e.target.closest("[data-set]"), bd = e.target.closest("[data-beden]");
    if (s) { d.set = V.setler.find(x => x.id === s.dataset.set); goster(); dugme(); }
    if (bd) { d.beden = bd.dataset.beden; $$("#d-bedenler [data-beden]").forEach(x => x.setAttribute("aria-pressed", x === bd)); dugme(); tik(250); }
  });
  $("#tambur-don").addEventListener("click", e => { const h = e.target.closest(".hazne"); if (!h) return; const k = KOMBI[setHazneleri(d.set)[+h.dataset.no]]; if (k) isik(k.img, kombiAd(k)); });
  $("#d-ekle").addEventListener("click", () => sepeteEkle({ anahtar: `S|${d.set.id}|${d.beden}`, tip: "SET7", ad: `Tam Dolu 7'li · ${d.set.ad}`, detay: `7 boxer · ${d.beden} · şarjör kutu`, sku: `OI7S-${d.set.id}-${d.beden}`, fiyat: V.fiyat.SET7, img: "img/tambur/dolu_ust_1x.webp", hazneler: d.set.hazneler }));
  goster(); dugme();
}

/* ---------- SAYFA: KENDİ TAMBURUN ---------- */
const DURUM = ["Şarjör boş.", "İlk hazne dolu.", "İki gün hazır.", "Üç gün hazır.", "Haftanın yarısı geride.", "Hafta içi tamam.", "Bir hazne kaldı.", "Tam Dolu."];
function sayfaTambur() {
  const d = { m: {}, govde: "GCE", bel: "GCE", beden: null, aci: 0, kapali: false, mesgul: false };
  ana.innerHTML = `
  <section class="urun sayfa">
    <div class="sahne"><div class="sahne-ust"><span>Kendi Şarjörün</span><span class="sayac" id="k-sayac"></span></div>${tamburHTML()}<span class="sahne-not">Hazneye tıkla: çıkar ya da değiştir</span></div>
    <div class="panel">
      <div><span class="etiket">Yedi hazne · yedi karar</span><h1>Şarjörü yükle.</h1><p class="durum" id="k-durum" aria-live="polite"></p></div>
      <div class="grup"><h3>Şarjör · gövde <span id="k-govde"></span></h3><div class="sarjor" id="k-sarjor">
        ${GOVDELER.map(g => `<button type="button" data-g="${g}" aria-pressed="false"><img src="${ruloImg(g, "yan")}" alt="">${R(g).ad}</button>`).join("")}
      </div></div>
      <div class="grup"><h3>Bel <span id="k-bel"></span></h3><div class="renkler" id="k-beller"></div></div>
      <div class="arac-satir">
        <button class="dugme" id="k-yukle" type="button" style="flex:1">Hazneye yükle</button>
        <button class="dugme ince" id="k-rastgele" type="button">Rastgele doldur</button>
        <button class="dugme ince" id="k-temizle" type="button">Temizle</button>
      </div>
      <div class="grup"><h3>Beden <span>Kutudaki yedi boxer için</span></h3><div class="secenekler" id="k-bedenler">${bedenDugmeleri(null)}</div></div>
      <div class="fiyat-satir"><span class="fiyat">${TL(V.fiyat.CUSTOM7)}</span><span class="fiyat-not">KDV dahil · taslak fiyat</span></div>
      <button class="dugme tam" id="k-kapat" type="button" disabled>Kutuyu kapat</button>
    </div>
  </section>`;
  const don = $("#tambur-don");
  const SIRA = [...DIS_SIRA, GOBEK];
  const dolu = () => SIRA.filter(n => d.m[n]).length;
  const siradaki = () => SIRA.find(n => !d.m[n]);
  function dondur() {
    const n = siradaki(), i = DIS_SIRA.indexOf(n);
    if (i >= 0) {
      let hedef = -60 * i; // hedef haznenin 12 yönüne gelmesi
      while (hedef - d.aci > 180) hedef -= 360; while (d.aci - hedef > 180) hedef += 360;
      d.aci = hedef;
    }
    don.style.transform = `rotate(${d.aci}deg)`; don.style.setProperty("--karsi", `${-d.aci}deg`);
    $$(".hazne", don).forEach(h => h.classList.toggle("sirada", +h.dataset.no === n && !d.kapali));
  }
  function ciz() {
    $$("#k-sarjor [data-g]").forEach(b => b.setAttribute("aria-pressed", b.dataset.g === d.govde));
    const beller = V.kombinasyonlar.filter(x => x.govde === d.govde);
    $("#k-beller").innerHTML = beller.map(x => `<button class="renk bel" style="background:${R(x.bel).hex}" data-b="${x.bel}" aria-pressed="${x.bel === d.bel}" ${x.kosullu ? "disabled" : ""} aria-label="Bel ${R(x.bel).ad}${x.kosullu ? ", yakında" : ""}" title="${R(x.bel).ad}${x.kosullu ? " · yakında" : ""}"></button>`).join("");
    $("#k-govde").textContent = R(d.govde).ad; $("#k-bel").textContent = R(d.bel).ad;
    const n = dolu();
    $("#k-sayac").innerHTML = `<span class="sayac-hazneler">${SIRA.map(x => `<i class="${d.m[x] ? "d" : ""}"></i>`).join("")}</span>${n}/7`;
    $("#k-durum").textContent = n === 6 && !d.m[GOBEK] ? "Bir hazne kaldı: göbek." : DURUM[n];
    $("#k-yukle").disabled = n === 7 || d.kapali || d.mesgul;
    const k = $("#k-kapat");
    if (d.kapali) { k.disabled = false; k.textContent = "Sepete git"; }
    else { k.disabled = n < 7 || !d.beden; k.textContent = n < 7 ? `Kutuyu kapat · ${7 - n} hazne boş` : !d.beden ? "Beden seç" : `Kutuyu kapat · ${d.beden}`; }
  }
  async function yukle(no, sku, kaynak) {
    d.mesgul = true; ciz();
    const h = $(`.hazne[data-no="${no}"]`, don), k = KOMBI[sku];
    if (!AZ && kaynak) {
      const a = kaynak.getBoundingClientRect(), b = h.getBoundingClientRect();
      const u = new Image(); u.src = ruloImg(k.govde); u.className = "ucan-rulo";
      const w = b.width * 1.06; Object.assign(u.style, { width: w + "px", height: w + "px", left: (b.left + b.width / 2 - w / 2) + "px", top: (b.top + b.height / 2 - w / 2) + "px" });
      document.body.appendChild(u);
      const dx = a.left + a.width / 2 - (b.left + b.width / 2), dy = a.top + a.height / 2 - (b.top + b.height / 2);
      await u.animate([
        { transform: `translate(${dx}px,${dy}px) scale(.55) rotate(-90deg)`, opacity: .2 },
        { transform: `translate(${dx * .35}px,${dy * .35 - 60}px) scale(1.25) rotate(-30deg)`, opacity: 1, offset: .6 },
        { transform: `translate(0,0) scale(1.06) rotate(0deg)` }], { duration: 560, easing: "cubic-bezier(.2,0,0,1)" }).finished;
      u.remove();
    }
    d.m[no] = sku; hazneDoldur(no, sku, true); tik(no * 30);
    if (navigator.vibrate) navigator.vibrate(8);
    await bekle(260);
    d.mesgul = false; dondur(); ciz();
  }
  $(".panel").addEventListener("click", e => {
    const g = e.target.closest("[data-g]"), b = e.target.closest("[data-b]"), bd = e.target.closest("[data-beden]");
    if (g) { d.govde = g.dataset.g; d.bel = d.govde; ciz(); tik(-200); }
    if (b) { d.bel = b.dataset.b; ciz(); tik(100); }
    if (bd) { d.beden = bd.dataset.beden; $$("#k-bedenler [data-beden]").forEach(x => x.setAttribute("aria-pressed", x === bd)); ciz(); tik(250); }
  });
  $("#k-yukle").addEventListener("click", () => { const n = siradaki(); if (n && !d.mesgul) yukle(n, `OI-02-${d.govde}-${d.bel}`, $(`#k-sarjor [data-g="${d.govde}"]`)); });
  $("#k-rastgele").addEventListener("click", async () => {
    if (d.kapali || d.mesgul) return;
    const havuz = V.kombinasyonlar.filter(x => !x.kosullu);
    d.mesgul = true;
    for (const n of SIRA) if (!d.m[n]) { d.m[n] = havuz[Math.floor(Math.random() * havuz.length)].sku; hazneDoldur(n, d.m[n], true); tik(n * 30); ciz(); await bekle(120); }
    d.mesgul = false; dondur(); ciz();
  });
  $("#k-temizle").addEventListener("click", () => { if (d.kapali) { $("#kapak").classList.remove("in"); d.kapali = false; } d.m = {}; V.hazneler.forEach(h => hazneDoldur(h.no, null)); dondur(); ciz(); tik(-600); });
  // hazneye tıklama: boşsa yükle, doluysa menü
  don.addEventListener("click", e => {
    const h = e.target.closest(".hazne"); if (!h || d.kapali || d.mesgul) return;
    const no = +h.dataset.no; $(".hazne-menu")?.remove();
    if (!d.m[no]) { yukle(no, `OI-02-${d.govde}-${d.bel}`, $(`#k-sarjor [data-g="${d.govde}"]`)); return; }
    const k = KOMBI[d.m[no]], r = h.getBoundingClientRect(), sr = $("#tambur").getBoundingClientRect();
    const m = document.createElement("div"); m.className = "hazne-menu";
    m.style.left = (r.left - sr.left + r.width * .6) + "px"; m.style.top = (r.top - sr.top + r.height * .6) + "px";
    m.innerHTML = `<b>Hazne ${no}${no === GOBEK ? " · göbek" : ""} · ${kombiAd(k)}</b><button data-a="degis">Seçili renkle değiştir (${R(d.govde).ad})</button><button data-a="cikar">Hazneyi boşalt</button><button data-a="bak">Yakından bak</button>`;
    $("#tambur").appendChild(m); $("button", m).focus();
    m.addEventListener("click", ev => {
      const a = ev.target.dataset.a; m.remove();
      if (a === "cikar") { delete d.m[no]; hazneDoldur(no, null); dondur(); ciz(); tik(-500); }
      if (a === "degis") yukle(no, `OI-02-${d.govde}-${d.bel}`, $(`#k-sarjor [data-g="${d.govde}"]`));
      if (a === "bak") isik(k.img, kombiAd(k));
    });
    setTimeout(() => addEventListener("click", function kapa(ev) { if (!m.contains(ev.target)) { m.remove(); removeEventListener("click", kapa); } }), 0);
  });
  $("#k-kapat").addEventListener("click", async () => {
    if (d.kapali) { location.hash = "#/sepet"; return; }
    d.kapali = true; dondur(); ciz();
    d.aci -= 360; don.style.transform = `rotate(${d.aci}deg)`; don.style.setProperty("--karsi", `${-d.aci}deg`);
    await bekle(500);
    $("#kapak").classList.add("in"); tik(-300);
    await bekle(1100); tik(900);
    const skus = SIRA.map(n => d.m[n]);
    const kod = "OI7C-" + d.beden + "-" + skus.map(s => s.slice(6).replace("-", "")).join("").slice(0, 10);
    sepeteEkle({ anahtar: "C|" + skus.join("|") + "|" + d.beden, tip: "CUSTOM7", ad: "Kendi Şarjörün", detay: `7 boxer · ${d.beden} · ${skus.map(s => kombiAd(KOMBI[s])).join(", ")}`, sku: kod, fiyat: V.fiyat.CUSTOM7, img: "img/tambur/kapali_ust_1x.webp", hazneler: skus });
    $("#k-durum").textContent = "Şarjör kapandı. Sepette seni bekliyor.";
  });
  dondur(); ciz();
}

/* ---------- SAYFA: KOLEKSİYON ---------- */
function sayfaKoleksiyon() {
  ana.innerHTML = `<section class="bolum sayfa">
    <div class="bolum-bas"><div><span class="etiket">Koleksiyon 2027</span><h1>Sekiz renk.<br>Beş seri.</h1></div><p class="secim-alt">Sekiz gövde rengi, her renkte üç bel lastiği. Her ürün tekli Fişek tüpte ya da şarjör kutunun bir haznesinde.</p></div>
    ${Object.entries(V.koleksiyonlar).map(([kod, kol]) => {
      const ler = V.kombinasyonlar.filter(k => k.kol === kod);
      return `<div class="kol"><div class="kol-bas"><span class="etiket">${kod}</span><h2>${kol.ad}</h2><p>${kol.satir}</p><span class="etiket" style="color:var(--sis)">${ler.length} ürün</span></div>
      <div class="izgara">${ler.map(k => `<a class="urun-kart" href="#/tekli/${k.sku}">${k.kosullu ? '<span class="rozet">Yakında</span>' : ""}<img src="${k.img_k}" alt="${V.renkler[k.govde].isim} ${kombiAd(k)}" loading="lazy"><div><span>${V.renkler[k.govde].isim} · ${kombiAd(k)}</span><small>${k.kosullu ? "Yakında" : TL(V.fiyat.TEKLI)}</small></div></a>`).join("")}</div></div>`;
    }).join("")}
  </section>`;
  $(".bolum", ana).addEventListener("click", e => { const a = e.target.closest(".urun-kart"); if (a && KOMBI[a.hash.split("/")[2]]?.kosullu) { e.preventDefault(); bildir("Bu bel rengi testten sonra satışa açılacak."); } });
}

/* ---------- SAYFA: SEPET ---------- */
function sayfaSepet() {
  if (!sepet.length) {
    ana.innerHTML = `<section class="dar-sayfa sayfa bos"><span class="etiket">Sepet</span><h1>Sepet boş.</h1><p>Henüz hiçbir hazne yüklenmedi. Tek bir fişekle ya da yedi hazneli şarjörle başla.</p><a class="dugme" href="#/">Seçime dön</a></section>`; return;
  }
  const ara = sepet.reduce((a, s) => a + s.fiyat * s.adet, 0);
  const ek = JSON.parse(localStorage.getItem("oi_ek") || "{}");
  ana.innerHTML = `<section class="dar-sayfa sayfa">
    <span class="etiket">Sepet</span><h1 style="font-size:clamp(2rem,4vw,3.2rem);margin:8px 0 28px">Yüklendi.</h1>
    <div class="sepet-izgara">
      <div>${sepet.map((s, i) => `<div class="satir">
        <img src="${s.img}" alt="">
        <div><h3>${esc(s.ad)}</h3><p>${esc(s.detay)}</p><p style="font-family:var(--dar);letter-spacing:.08em;font-size:.75rem;margin-top:4px">${esc(s.sku)}</p></div>
        <div class="satir-sag"><b>${TL(s.fiyat * s.adet)}</b><div class="adet"><button data-i="${i}" data-d="-1" aria-label="Azalt">−</button><span>${s.adet}</span><button data-i="${i}" data-d="1" aria-label="Arttır">+</button></div><button class="sil" data-sil="${i}">Çıkar</button></div>
      </div>`).join("")}</div>
      <aside class="ozet">
        ${ozetSatirlar(ara)}
        <label>Hediye notu (ücretsiz, en çok 200 karakter)<textarea id="ek-not" maxlength="200" rows="3">${esc(ek.not || "")}</textarea></label>
        <label class="onay-kutu"><input type="checkbox" id="ek-fatura" ${ek.fatura ? "checked" : ""}> Faturayı pakete koyma, dijital gönder</label>
        <a class="dugme tam" href="#/odeme">Ödemeye geç</a>
      </aside>
    </div></section>`;
  const ekKaydet = () => localStorage.setItem("oi_ek", JSON.stringify({ not: $("#ek-not").value, fatura: $("#ek-fatura").checked }));
  $("#ek-not").addEventListener("input", ekKaydet); $("#ek-fatura").addEventListener("change", ekKaydet);
  $(".sepet-izgara").addEventListener("click", e => {
    const a = e.target.closest("[data-d]"), s = e.target.closest("[data-sil]");
    if (a) { const o = sepet[+a.dataset.i]; o.adet = Math.max(1, o.adet + +a.dataset.d); sepetKaydet(); sayfaSepet(); }
    if (s) { sepet.splice(+s.dataset.sil, 1); sepetKaydet(); sayfaSepet(); }
  });
}

/* ---------- SAYFA: ÖDEME (taslak) ---------- */
function sayfaOdeme() {
  if (!sepet.length) { location.hash = "#/sepet"; return; }
  const ara = sepet.reduce((a, s) => a + s.fiyat * s.adet, 0);
  ana.innerHTML = `<section class="dar-sayfa sayfa">
    <span class="etiket">Ödeme · taslak</span><h1 style="font-size:clamp(2rem,4vw,3.2rem);margin:8px 0 18px">Teslimat</h1>
    <p class="uyari">Bu bir taslak akıştır. Kart bilgisi istenmez, ödeme alınmaz, sipariş kaydedilmez. Ödeme altyapısı (iyzico, PayTR vb.) kararı bekliyor.</p>
    <div class="sepet-izgara" style="margin-top:28px">
      <form class="form" id="odeme" novalidate>
        <label>Ad<input name="ad" required autocomplete="given-name"></label>
        <label>Soyad<input name="soyad" required autocomplete="family-name"></label>
        <label class="genis">E-posta<input name="eposta" type="email" required autocomplete="email"></label>
        <label class="genis">Telefon<input name="tel" type="tel" required autocomplete="tel" placeholder="05xx xxx xx xx"></label>
        <label class="genis">Adres<textarea name="adres" rows="3" required autocomplete="street-address"></textarea></label>
        <label>İl<input name="il" required autocomplete="address-level1"></label>
        <label>İlçe<input name="ilce" required autocomplete="address-level2"></label>
        <label class="genis onay-kutu"><input type="checkbox" name="on" required> <span><a href="#/sayfa/on-bilgilendirme" target="_blank">Ön Bilgilendirme Formu</a>'nu okudum, onaylıyorum.</span></label>
        <label class="genis onay-kutu"><input type="checkbox" name="mss" required> <span><a href="#/sayfa/mesafeli-satis" target="_blank">Mesafeli Satış Sözleşmesi</a>'ni okudum, onaylıyorum.</span></label>
        <p class="genis" id="odeme-hata" style="color:var(--pirinc);margin:0;min-height:1.2em" aria-live="assertive"></p>
        <fieldset class="genis test-odeme" style="border:1px dashed var(--sis);padding:10px 14px;margin:0"><legend style="font-size:.8rem;color:var(--sis)">Test ortamı: ödeme sonucu</legend>
          <label class="onay-kutu"><input type="radio" name="test" value="basarili" checked> Başarılı</label>
          <label class="onay-kutu"><input type="radio" name="test" value="red"> Kart reddedildi</label>
          <label class="onay-kutu"><input type="radio" name="test" value="iptal"> Kullanıcı iptal etti</label></fieldset>
        <button class="dugme genis" type="submit" id="odeme-dugme">Siparişi onayla · ${TL(ara + (kargoUcret(ara) || 0))}</button>
      </form>
      <aside class="ozet">${sepet.map(s => `<div class="ozet-satir"><span>${esc(s.ad)} × ${s.adet}</span><span>${TL(s.fiyat * s.adet)}</span></div>`).join("")}
        ${ozetSatirlar(ara)}</aside>
    </div></section>`;
  $("#odeme").addEventListener("submit", e => {
    e.preventDefault();
    const f = e.target, eksik = [...f.elements].filter(x => x.required && (x.type === "checkbox" ? !x.checked : !x.value.trim()));
    if (f.eposta.value && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.eposta.value)) eksik.push(f.eposta);
    if (eksik.length) { $("#odeme-hata").textContent = "Eksik ya da hatalı alan var: " + [...new Set(eksik.map(x => x.closest("label").textContent.trim().split(/\s{2,}|\n/)[0].slice(0, 30)))].join(", "); eksik[0].focus(); return; }
    // O04: aynı sepet için tek sipariş numarası; tekrar denemede ikinci sipariş oluşmaz, işlem sürerken düğme kilitli
    const imza = JSON.stringify(sepet.map(s => [s.anahtar, s.adet])), b = $("#odeme-dugme");
    if (b.disabled) return;
    let bek = JSON.parse(sessionStorage.getItem("oi_bekleyen") || "null");
    if (!bek || bek.imza !== imza) { const t = new Date(); bek = { imza, no: `OI-${String(t.getFullYear()).slice(2)}${String(t.getMonth() + 1).padStart(2, "0")}${String(t.getDate()).padStart(2, "0")}-${Math.floor(1000 + Math.random() * 9000)}`, deneme: 0 }; }
    bek.deneme++; sessionStorage.setItem("oi_bekleyen", JSON.stringify(bek));
    const sonuc = f.test.value; b.disabled = true; b.textContent = "Ödeme işleniyor…";
    setTimeout(() => {
      b.disabled = false; b.textContent = `Siparişi onayla · ${TL(ara + (kargoUcret(ara) || 0))}`;
      if (sonuc === "red") { $("#odeme-hata").textContent = `Kart reddedildi (deneme ${bek.deneme}). Sepetin korunuyor; başka kartla tekrar dene. Sipariş no değişmedi: ${bek.no}.`; return; }
      if (sonuc === "iptal") { $("#odeme-hata").textContent = "Ödemeyi iptal ettin. Sepetin ve bilgilerin korunuyor."; return; }
      const sip = JSON.parse(localStorage.getItem("oi_siparisler") || "[]");
      if (!sip.includes(bek.no)) sip.push(bek.no); localStorage.setItem("oi_siparisler", JSON.stringify(sip));
      sessionStorage.setItem("oi_son", JSON.stringify({ no: bek.no, sepet, ad: f.ad.value })); sessionStorage.removeItem("oi_bekleyen");
      sepet = []; sepetKaydet(); localStorage.removeItem("oi_ek");
      location.hash = "#/onay/" + bek.no;
    }, 600);
  });
}
function sayfaOnay(no) {
  const s = JSON.parse(sessionStorage.getItem("oi_son") || "null");
  ana.innerHTML = `<section class="dar-sayfa sayfa bos">
    <img src="img/logo/Oi_logo_pirinc.svg" alt="" style="width:90px;margin:0 auto 28px">
    <span class="etiket">Sipariş ${esc(no)}</span><h1>Tam Dolu.</h1>
    <p>${s ? esc(s.ad) + ", s" : "S"}iparişin alındı (taslak). Kutun hazırlanınca kargo bilgisini e-postayla göndereceğiz.<br><small>Bu bir taslak akıştır; gerçek sipariş oluşmadı.</small></p>
    <a class="dugme" href="#/">Ana sayfa</a></section>`;
}

/* ---------- SAYFA: içerik parçası ---------- */
async function sayfaIcerik(id) {
  const ic = V.icerik[id];
  if (!ic) return sayfa404();
  ana.innerHTML = `<article class="icerik sayfa"><p class="etiket">${esc(ic.baslik)}</p><div id="ic">Yükleniyor…</div></article>`;
  try { const r = await fetch(ic.dosya); if (!r.ok) throw 0; $("#ic").innerHTML = await r.text(); }
  catch (e) { $("#ic").innerHTML = `<p>Bu sayfa yerel sunucu gerektirir. <code>Oi_Site_Baslat.cmd</code> ile açın.</p>`; }
}
function sayfa404() {
  ana.innerHTML = `<section class="dar-sayfa sayfa bos"><span class="etiket">404</span><h1>Bu hazne boş.</h1><p>Aradığın sayfa burada değil. Ana sayfaya dön, şarjörü baştan yükle.</p><a class="dugme" href="#/">Ana sayfa</a></section>`;
}

/* ---------- yönlendirici ---------- */
let sayfaTus = null;
addEventListener("keydown", e => sayfaTus && sayfaTus(e));
function yonlendir() {
  const p = (location.hash.replace(/^#\/?/, "") || "").split("/");
  sayfaTus = null; $(".hazne-menu")?.remove();
  $("#ust-nav").classList.remove("acik"); $("#menu-dugme").setAttribute("aria-expanded", "false");
  ({ "": sayfaSecim, tekli: () => sayfaTekli(p[1]), tamdolu: sayfaTamDolu, tambur: sayfaTambur, koleksiyon: sayfaKoleksiyon, sepet: sayfaSepet, odeme: sayfaOdeme, onay: () => sayfaOnay(p[1]), sayfa: () => sayfaIcerik(p[1]) }[p[0]] || sayfa404)();
  $$(".ust-nav a").forEach(a => a.classList.toggle("aktif", a.dataset.nav === p[0] || (p[0] === "sayfa" && a.dataset.nav === p[1])));
  const baslik = { "": "Oi · Erkek boxer", tekli: "Tekli · Oi", tamdolu: "Tam Dolu 7'li · Oi", tambur: "Kendi Şarjörün · Oi", koleksiyon: "Koleksiyon · Oi", sepet: "Sepet · Oi", odeme: "Ödeme · Oi" }[p[0]];
  document.title = baslik || (V.icerik[p[1]] ? V.icerik[p[1]].baslik + " · Oi" : "Oi");
  scrollTo(0, 0);
}
addEventListener("hashchange", yonlendir);

/* ---------- alt: bülten, çerez ---------- */
$("#menu-dugme").addEventListener("click", e => { const a = $("#ust-nav").classList.toggle("acik"); e.currentTarget.setAttribute("aria-expanded", a); });
$("#yil").textContent = new Date().getFullYear();
$("#bulten").addEventListener("submit", e => {
  e.preventDefault(); const m = $("#bulten-eposta").value, d = $("#bulten-durum");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m)) d.textContent = "Geçerli bir e-posta adresi yaz.";
  else if (!$("#bulten-onay").checked) d.textContent = "Devam etmek için onay kutusunu işaretle.";
  else { d.textContent = "Kaydın alındı (taslak: hiçbir yere gönderilmedi)."; e.target.reset(); }
});
const cerez = $("#cerez");
if (!localStorage.getItem("oi_cerez")) cerez.hidden = false;
cerez.addEventListener("click", e => { const b = e.target.closest("[data-cerez]"); if (b) { localStorage.setItem("oi_cerez", b.dataset.cerez); cerez.hidden = true; } });

yonlendir();
intro();
})();
