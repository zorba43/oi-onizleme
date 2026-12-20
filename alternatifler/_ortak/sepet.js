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

  // O03: tutar her okuyuşta ürün verisinden (V.fiyat) gelir; ana site de aynı kuralı kullanır
  const birim = s => (V.fiyat && V.fiyat[s.tip]) ?? s.fiyat;
  function oku() { try { return JSON.parse(localStorage.getItem(ANAHTAR) || "[]").map(s => ({ ...s, fiyat: birim(s) })); } catch (e) { return []; } }
  function yaz(s) { try { localStorage.setItem(ANAHTAR, JSON.stringify(s)); } catch (e) {} dinleyiciler.forEach(f => f(sayi())); }
  function sayi() { return oku().reduce((a, s) => a + (s.adet || 1), 0); }
  function toplam() { return oku().reduce((a, s) => a + s.fiyat * (s.adet || 1), 0); }
  function ekle(oge) {
    const s = oku(), ayni = s.find(x => x.anahtar === oge.anahtar);
    if (ayni) ayni.adet++; else s.push({ ...oge, adet: 1 });
    yaz(s);
  }
  // O05: satır adedi, silme ve kişisel tamburu yerinde güncelleme (yeni satır açmadan)
  function adet(anahtar, n) { let s = oku(); const x = s.find(y => y.anahtar === anahtar); if (!x) return; if (n < 1) s = s.filter(y => y !== x); else x.adet = Math.min(99, n); yaz(s); }
  function sil(anahtar) { yaz(oku().filter(y => y.anahtar !== anahtar)); }
  function kombiAd(sku) {
    const k = KOMBI[sku]; if (!k) return sku;
    const g = V.renkler[k.govde].ad, b = V.renkler[k.bel].ad;
    return k.govde === k.bel ? g : `${g} gövde, ${b} bel`;
  }
  const fmt = n => n.toLocaleString("tr-TR") + " TL";

  window.OiSepet = {
    V, KOMBI, kombiAd, fmt, sayi, toplam, oku, adet, sil,
    beden: oge => String(oge.anahtar || "").split("|").pop(),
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
    ozel(skus, beden, eskiAnahtar) {
      if (skus.length !== 7 || skus.some(s => !KOMBI[s])) throw new Error("Yedi hazne dolu olmalı.");
      if (eskiAnahtar) { // düzenle → kaydet: aynı satır güncellenir; aynısı zaten varsa adetler birleşir
        const s = oku(), i = s.findIndex(x => x.anahtar === eskiAnahtar);
        if (i >= 0) { const eski = s[i], yeni = ozelOge(skus, beden), es = s.find((x, j) => j !== i && x.anahtar === yeni.anahtar);
          if (es) { es.adet += eski.adet || 1; s.splice(i, 1); } else s[i] = { ...yeni, adet: eski.adet || 1 };
          yaz(s); return; } }
      ekle(ozelOge(skus, beden));
    }
  };
  function ozelOge(skus, beden) {
      const kod = "OI7C-" + beden + "-" + skus.map(s => s.slice(6).replace("-", "")).join("").slice(0, 10); // ana siteyle aynı kod
      return { anahtar: "C|" + skus.join("|") + "|" + beden, tip: "CUSTOM7", ad: "Kendi Tamburun", detay: `7 × KOVAN · ${beden} · ${skus.map(kombiAd).join(", ")}`,
        sku: kod, fiyat: V.fiyat.CUSTOM7, img: "img/tambur/kapali_ust_1x.webp", hazneler: skus };
  }
  addEventListener("storage", e => { if (e.key === ANAHTAR) dinleyiciler.forEach(f => f(sayi())); });
})();
