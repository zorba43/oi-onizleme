/* Oi önizleme yönleri için ortak sepet.
   Ana taslak sitenin (../../site) kullandığı "oi_sepet" anahtarına aynı biçimde yazar;
   böylece her yönden eklenen ürün ana sitenin sepet ve ödeme akışında görünür.
   Görsel yolları ana siteye görelidir (img/...). Yön sayfasında göstermek için OiSepet.yol() kullan. */
(function () {
  const V = window.OI_VERI;
  const ANAHTAR = "oi_sepet";
  const KOK = "../../site/";
  const dinleyiciler = [];
  const KOMBI = Object.fromEntries(V.kombinasyonlar.map(k => [k.sku, k]));

  function oku() { try { return JSON.parse(localStorage.getItem(ANAHTAR) || "[]"); } catch (e) { return []; } }
  function yaz(s) { try { localStorage.setItem(ANAHTAR, JSON.stringify(s)); } catch (e) {} dinleyiciler.forEach(f => f(sayi())); }
  function sayi() { return oku().reduce((a, s) => a + (s.adet || 1), 0); }
  function toplam() { return oku().reduce((a, s) => a + s.fiyat * (s.adet || 1), 0); }
  function ekle(oge) {
    const s = oku(), ayni = s.find(x => x.anahtar === oge.anahtar);
    if (ayni) ayni.adet++; else s.push({ ...oge, adet: 1 });
    yaz(s);
  }
  function kombiAd(sku) {
    const k = KOMBI[sku]; if (!k) return sku;
    const g = V.renkler[k.govde].ad, b = V.renkler[k.bel].ad;
    return k.govde === k.bel ? g : `${g} gövde, ${b} bel`;
  }
  const fmt = n => n.toLocaleString("tr-TR") + " TL";

  window.OiSepet = {
    V, KOMBI, kombiAd, fmt, sayi, toplam, oku,
    yol: p => KOK + p,
    dinle: f => { dinleyiciler.push(f); f(sayi()); },
    sepeteGit: () => { location.href = KOK + "index.html#/sepet"; },
    sayfaUrl: id => KOK + "index.html#/sayfa/" + id,
    tekli(sku, beden) {
      ekle({ anahtar: `T|${sku}|${beden}`, tip: "TEKLI", ad: "Tekli · KOVAN", detay: `${kombiAd(sku)} · ${beden} · Fişek tüp`,
        sku: `${sku}-${beden}`, fiyat: V.fiyat.TEKLI, img: KOMBI[sku].img_k });
    },
    set(setId, beden) {
      const st = V.setler.find(x => x.id === setId);
      ekle({ anahtar: `S|${st.id}|${beden}`, tip: "SET7", ad: `Tam Dolu 7'li · ${st.ad}`, detay: `7 × KOVAN · ${beden} · tambur kutu`,
        sku: `OI7S-${st.id}-${beden}`, fiyat: V.fiyat.SET7, img: "img/kutu/03_7li_ustten.webp", hazneler: st.hazneler });
    },
    ozel(skus, beden) {
      if (skus.length !== 7 || skus.some(s => !KOMBI[s])) throw new Error("Yedi hazne dolu olmalı.");
      const kod = "OI7C-" + beden + "-" + skus.map(s => s.slice(6).replace("-", "")).join("").slice(0, 10); // ana siteyle aynı kod
      ekle({ anahtar: "C|" + skus.join("|") + "|" + beden, tip: "CUSTOM7", ad: "Kendi Tamburun", detay: `7 × KOVAN · ${beden} · ${skus.map(kombiAd).join(", ")}`,
        sku: kod, fiyat: V.fiyat.CUSTOM7, img: "img/tambur/kapali_ust_1x.webp", hazneler: skus });
    }
  };
  addEventListener("storage", e => { if (e.key === ANAHTAR) dinleyiciler.forEach(f => f(sayi())); });
})();
