/* Oi önizlemeleri: ortak tambur (7 hazne) ve logo açılışı.
   OiTambur.kur(kok, {duzenle, secince}) -> {ciz(skus, secili)}
     Tambur görseli ../../site/img/tambur/foto_bos*.webp (gerçek kutu fotoğrafı); hazne geometrisi FOTO.
     Doldurma sırası: önce dış halka saat yönünde (12'den), en son göbek. Seçilen dış hazne
     tambur dönerek saat 12'ye gelir, rulolar ters dönerek dik kalır.
   OiLogo.ac(kap, {renk, zemin, sure}) -> Promise: resmi logo_anim.svg'yi yükler, hazneleri sırayla doldurur. */
(function () {
  const S = window.OiSepet, V = S.V, R = V.renkler, K = S.KOMBI;
  const AZ = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // taban: gerçek dolu kutu fotoğrafı, hazneler boşaltılmış (02_Gorseller/_kutu_foto_tambur.py). Geometri o scriptin çıktısı.
  const FOTO = { dis: 48.75, hz: [{ x: .5042, y: .1948, r: .1484 }, { x: .7594, y: .3385, r: .1495 }, { x: .7604, y: .6438, r: .1548 }, { x: .4969, y: .8021, r: .1495 }, { x: .2385, y: .6396, r: .1495 }, { x: .2427, y: .3354, r: .1473 }, { x: .499, y: .4896, r: .1548 }] };
  const SIRA = [2, 3, 4, 5, 6, 7, 1];
  const GUN = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];
  const rulo = g => S.yol(`img/rulo/${R[g].dosya}_ust_1x.webp`);
  // hazne içi görünüm: aynı kutu fotoğrafından kesilmiş katlı rulo, bel bandında düz baskı Oi logosu
  const kesit = g => S.yol(`img/rulo/${R[g].dosya}_kutu.webp`);

  const css = `
.oi-t{position:relative;aspect-ratio:1;width:100%;user-select:none}
.oi-t .oi-don{position:absolute;inset:0;transition:transform .9s cubic-bezier(.2,0,0,1)}
.oi-t .oi-don>img{width:100%;height:100%;clip-path:circle(${FOTO.dis}%);display:block}
.oi-t .oi-hz{position:absolute;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;border:0;padding:0;background:none;color:inherit}
.oi-t button.oi-hz{cursor:pointer}
.oi-t .oi-ic{position:absolute;inset:0;border-radius:50%}
.oi-t .oi-ic img{position:absolute;inset:0;width:100%;height:100%;max-width:none;border-radius:50%;transition:transform .9s cubic-bezier(.2,0,0,1)}
.oi-t .oi-ic.yukl::after{content:"";position:absolute;inset:0;border-radius:50%;background:linear-gradient(110deg,transparent 30%,rgba(255,255,255,.28) 50%,transparent 70%) 0 0/250% 100%;animation:oiYuk 1.1s linear infinite}
@keyframes oiYuk{to{background-position:-250% 0}}
.oi-t .oi-ic img.yeni{animation:oiYerles .6s cubic-bezier(.2,.8,.2,1)}
.oi-t .oi-ic img.acik{filter:sepia(.18) brightness(.86)}
@keyframes oiYerles{0%{translate:0 -14%;scale:1.16;opacity:0;filter:brightness(1.25) drop-shadow(0 18px 14px rgba(0,0,0,.5))}55%{opacity:1}100%{translate:0 0;scale:1}}
.oi-t .oi-bos{position:absolute;inset:28%;border-radius:50%;border:1px dashed rgba(237,232,223,.3);display:grid;place-items:center;font:500 .85rem/1 system-ui;color:rgba(237,232,223,.55);transition:transform .9s cubic-bezier(.2,0,0,1)}
.oi-t .oi-hz.sec::after{content:"";position:absolute;inset:-7%;border-radius:50%;border:2px solid #C9A24A;animation:oiNabiz 1.6s ease-in-out infinite}
@keyframes oiNabiz{50%{inset:-10%;opacity:.55}}
.oi-t .oi-ok{position:absolute;left:50%;top:-5.5%;transform:translateX(-50%);border-left:9px solid transparent;border-right:9px solid transparent;border-top:12px solid #C9A24A}
.oi-t button.oi-hz:focus-visible{outline:2px solid #C9A24A;outline-offset:4px}
@media (prefers-reduced-motion:reduce){.oi-t *{transition:none!important;animation:none!important}}`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  function kur(kok, ops = {}) {
    const tag = ops.duzenle ? "button" : "span";
    kok.classList.add("oi-t");
    kok.innerHTML = `${ops.ok === false ? "" : '<span class="oi-ok" aria-hidden="true"></span>'}<div class="oi-don"><img src="${S.yol("img/tambur/foto_bos_1x.webp")}" srcset="${S.yol("img/tambur/foto_bos_1x.webp")} 800w, ${S.yol("img/tambur/foto_bos.webp")} 1400w" sizes="(max-width:700px) 90vw, 46vw" alt="" loading="lazy" draggable="false">${FOTO.hz.map((h, i) => `<${tag} ${tag === "button" ? 'type="button"' : ""} class="oi-hz" data-i="${i}" style="left:${h.x * 100}%;top:${h.y * 100}%;width:${h.r * 200}%"><span class="oi-ic"></span></${tag}>`).join("")}</div>`;
    const don = kok.querySelector(".oi-don"), hz = [...kok.querySelectorAll(".oi-hz")];
    let aci = 0;
    if (ops.duzenle) kok.addEventListener("click", e => { const h = e.target.closest(".oi-hz"); if (h && ops.secince) ops.secince(+h.dataset.i); });
    function ciz(skus, secili) {
      if (secili != null && secili < 6) { let hedef = -60 * secili; while (hedef - aci > 180) hedef -= 360; while (aci - hedef > 180) hedef += 360; aci = hedef; }
      don.style.transform = `rotate(${aci}deg)`;
      hz.forEach((h, i) => {
        const s = skus[i], ic = h.firstElementChild;
        if (h._s !== s) {
          const ilk = h._s === undefined; h._s = s;
          // kesitler gerçek kutudaki ışık yönünü taşır; tamburla birlikte döner
          ic.innerHTML = s ? `<img class="${ilk ? "" : "yeni"}${K[s].govde === "FLD" ? " acik" : ""}" src="${kesit(K[s].govde)}" alt="" loading="lazy" draggable="false">` : `<span class="oi-bos" style="transform:rotate(${-aci}deg)">${i + 1}</span>`;
          // O06: görsel gelene kadar hazne rengiyle dolu ve parlayarak yüklenir (boş hazneden ayrı); gelmezse renk kalır
          ic.style.background = s ? R[K[s].govde].hex : ""; ic.classList.remove("yukl");
          const yi = ic.querySelector("img");
          if (yi && !(yi.complete && yi.naturalWidth)) { ic.classList.add("yukl"); yi.onload = () => ic.classList.remove("yukl"); yi.onerror = () => { ic.classList.remove("yukl"); yi.remove(); }; }
        }
        const b = ic.querySelector(".oi-bos"); if (b) b.style.transform = `rotate(${-aci}deg)`;
        // rulolar tamburla döner ama logo hep dik okunur (ters dönmüş logo görünmesin)
        const im = ic.querySelector("img"); if (im) im.style.transform = `rotate(${-aci}deg)`;
        h.classList.toggle("sec", i === secili);
        if (ops.duzenle) { h.setAttribute("aria-label", `${GUN[i]} haznesi: ${s ? S.kombiAd(s) : "boş"}`); h.setAttribute("aria-pressed", i === secili); }
      });
    }
    return { ciz, hz };
  }

  function logo(kap, o = {}) {
    return fetch(S.yol("img/logo/logo_anim.svg")).then(r => r.text()).then(t => {
      kap.innerHTML = t;
      const svg = kap.querySelector("svg"); svg.removeAttribute("aria-labelledby"); svg.setAttribute("aria-hidden", "true");
      svg.style.setProperty("--oi-zemin", o.zemin || "transparent");
      ["--oi-halka", "--oi-hazne", "--oi-mermi"].forEach(v => svg.style.setProperty(v, o.renk || "#C9A24A"));
      if (AZ) return;
      const q = s => svg.querySelector(s), hz = [...svg.querySelectorAll("#hazneler > *")];
      const cizgi = q("#halka-cizgi"), halka = q("#halka"), mermi = q("#mermi");
      const sure = o.sure || 1;
      if (cizgi) cizgi.animate([{ opacity: 1, strokeDashoffset: 1000 }, { opacity: 1, strokeDashoffset: 0 }], { duration: 700 * sure, easing: "cubic-bezier(.6,0,.2,1)", fill: "both" }).finished.then(() => cizgi.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: "both" }));
      halka.animate([{ opacity: 0 }, { opacity: 0, offset: .7 }, { opacity: 1 }], { duration: 800 * sure, fill: "both" });
      hz.forEach((h, i) => h.animate([{ opacity: 0, transform: "scale(.4)", transformOrigin: `${h.dataset.cx}px ${h.dataset.cy}px` }, { opacity: 1, transform: "scale(1)", transformOrigin: `${h.dataset.cx}px ${h.dataset.cy}px` }], { duration: 300, delay: (600 + i * 110) * sure, easing: "cubic-bezier(.34,1.5,.5,1)", fill: "both" }));
      mermi.animate([{ opacity: 0, transform: "translateY(60px)" }, { opacity: 1, transform: "none" }], { duration: 500, delay: 1150 * sure, easing: "cubic-bezier(.2,0,0,1)", fill: "both" });
    });
  }

  window.OiTambur = { kur, SIRA, GUN, rulo, kesit, AZ };
  window.OiLogo = { ac: logo };
})();
