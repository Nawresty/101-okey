/* ==========================================================
   game/15-flip.js — FLIP animasyon motoru
   ----------------------------------------------------------
   First  : render oncesi taslarin ekran konumlarini kaydet
   Last   : render sonrasi ayni taslarin yeni konumunu oku
   Invert : yeni konumdaki tasa eski konumuna goturen ters transform
   Play   : transform'u sifira animasyonla gotur

   Sadece `transform` ve `opacity` animasyonlanir (GPU).
   `prefers-reduced-motion: reduce` -> hic animasyon yok.
   ========================================================== */
(() => {
  'use strict';
  const N = (window.OkeyGame = window.OkeyGame || {});

  /* Sinematik sureler (ms) */
  const DUR = {
    deal: 340,        // desteden istakaya dagitim (tas basina)
    dealStagger: 36,  // dagitimda taslar arasi gecikme
    move: 400,        // bir yerden bir yere (atma, isleme, takas)
    enter: 430,       // yeni tas belirme (cekilen tas)
    exit: 260,        // kaybolan tas (hayalet ucusu)
    fade: 240,        // konum degistirmeyen yeni tas
  };

  /* Yumusak, hafif yayli easing */
  const EASE = 'cubic-bezier(0.22, 0.9, 0.28, 1)';
  /* v0.6.51: bir karede üretilebilecek en fazla hayalet (savunma sınırı). */
  const GHOST_LIMIT = 6;
  const EASE_IN = 'cubic-bezier(0.4, 0, 0.9, 0.6)';

  let reducedQuery = null;

  function prefersReduced() {
    /* v0.6.55: animasyon ayarları kaldırıldı. Animasyonlar her zaman açık;
       OS `prefers-reduced-motion` bilinçli olarak yok sayılır (animasyonlar
       kısa, öğretici ve oyunun anlaşılması için gerekli). */
    return false;
  }

  function centerOf(rect) {
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  }

  /* Kaynak belirteci -> DOMRect
     Kabul edilenler: Element | DOMRect | null */
  function rectOf(source) {
    if (!source) return null;
    if (typeof source.getBoundingClientRect === 'function') {
      return source.getBoundingClientRect();
    }
    if (typeof source.left === 'number' && typeof source.width === 'number') {
      return source;
    }
    return null;
  }

  /* Tum taslarin konumunu topla (render ONCESI) */
  function captureTiles() {
    const map = new Map();
    if (prefersReduced()) return map;
    const nodes = document.querySelectorAll('[data-tile-id]');
    for (const el of nodes) {
      /* v0.6.2 DÜZELTME: "Geri Bırak" mini kopyası da data-tile-id taşır.
         Buradan kaydedilirse, ıstaka taşının "önceki konumu" çöpün yanı çıkar ve
         taş her render'da oradan uçuyormuş gibi sıçrar (Seri Diz'e her basışta). */
      if (el.closest('.return-taken')) continue;
      const id = el.dataset.tileId;
      if (!id) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) continue;
      if (!map.has(id)) map.set(id, rect);
    }
    return map;
  }

  /* Animasyonu calistir (render SONRASI)
     opts:
       from       : yeni taslarin geldigi kaynak (deste / koltuk / cop)
       to         : kaybolan taslarin gittigi hedef (cop kutusu)
       duration   : hareket suresi
       stagger    : yeni taslar arasi gecikme (dagitim icin)
       maxStagger : toplam stagger ust siniri
       noFade     : kaynaksiz yeni taslari animasyonlama
       scale      : tas boyutu degisimini de animasyonla
                    (istakadan masaya gecis: 40px -> ~15px)
     Donus: animasyonlanan tas sayisi */
  function playTiles(first, opts = {}) {
    if (prefersReduced()) return 0;

    const fromRect = rectOf(opts.from);
    const toRect = rectOf(opts.to);
    const dur = opts.duration || DUR.move;
    const stagger = opts.stagger || 0;
    const maxStagger = opts.maxStagger || 900;
    const noFade = !!opts.noFade;
    const useScale = !!opts.scale;

    let animated = 0;
    let order = 0;
    /* v0.6.5: animate() çağrılarını tek karede topla (batch). */
    const queue = [];
    /* v0.6.51 DÜZELTME:
       `presentIds` = bu render'da DOM'da GERÇEKTEN bulunan taşlar (temizlenmez).
       v0.6.2'de tek bir `seen` seti kullanılıp ikinci geçişten önce
       `seen.clear()` çağrılıyordu. Bu yüzden "kaybolan taş" döngüsünde set boş
       görünüyor, ıstakadaki 22 taşın tamamı "kayboldu" sanılıp her biri için
       çöpe uçan `flip-ghost` üretiliyordu (taş atınca tüm el çöpe uçuyordu). */
    const presentIds = new Set();
    /* v0.6.2: önce TÜM ölçümler, sonra TÜM yazımlar (layout thrash önlenir). */
    const nodes = [];
    for (const el of document.querySelectorAll('[data-tile-id]')) {
      if (el.closest('.return-taken')) continue;
      const id = el.dataset.tileId;
      if (!id || presentIds.has(id)) continue;
      presentIds.add(id);
      nodes.push(el);
    }
    const rects = new Map();
    for (const el of nodes) rects.set(el, el.getBoundingClientRect());

    for (const el of nodes) {
      const id = el.dataset.tileId;
      const last = rects.get(el);
      if (last.width === 0 && last.height === 0) continue;

      const prev = first.get(id);
      let frames = null;
      let delay = 0;
      let easing = EASE;
      let duration = dur;

      if (prev) {
        /* --- Var olan tas: yer degistirdi mi? ---
           Merkez farki kullanilir: transform-origin 'center' oldugu icin
           olcekleme merkezi sabit tutar, boylece translate + scale
           ayni karede dogru baslangic noktasini verir. */
        const pc = centerOf(prev);
        const lc = centerOf(last);
        const dx = pc.x - lc.x;
        const dy = pc.y - lc.y;

        let sx = 1;
        let sy = 1;
        if (useScale && last.width > 0 && last.height > 0) {
          // Asiri sapmalari sinirla (ornek: 4x buyume/kuculme)
          sx = Math.min(Math.max(prev.width / last.width, 0.25), 4);
          sy = Math.min(Math.max(prev.height / last.height, 0.25), 4);
        }

        const moved = Math.abs(dx) >= 0.75 || Math.abs(dy) >= 0.75;
        const scaled = Math.abs(sx - 1) > 0.02 || Math.abs(sy - 1) > 0.02;
        if (!moved && !scaled) {
          order += 1;
          continue; // yerinde duruyor
        }

        frames = [
          { transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` },
          { transform: 'translate(0px, 0px) scale(1, 1)' },
        ];
        delay = Math.min(order * 6, 120);
      } else if (fromRect) {
        /* --- Yeni tas: kaynaktan ucarak gelsin ---
           Gecikme boyunca TAMAMEN gorunmez (fill: backwards ilk kareyi tutar),
           boylece destede hayalet tas yigilmasi olmaz.

           v0.6.55: duz cizgi yerine HAFIF YAY. Tas havada "nereden nereye"
           gittigi anlasilir sekilde suzulur; varista kucuk bir oturma olur. */
        const from = centerOf(fromRect);
        const to = centerOf(last);
        const dx = from.x - to.x;
        const dy = from.y - to.y;
        const arc = Math.min(90, Math.max(24, Math.hypot(dx, dy) * 0.12));
        frames = [
          { transform: `translate(${dx}px, ${dy}px) scale(0.72)`, opacity: '0' },
          {
            transform: `translate(${dx * 0.5}px, ${dy * 0.5 - arc}px) scale(0.9)`,
            opacity: '1',
            offset: 0.55,
          },
          { transform: 'translate(0px, 0px) scale(1)', opacity: '1' },
        ];
        delay = stagger ? Math.min(order * stagger, maxStagger) : Math.min(order * 6, 120);
      } else if (!noFade) {
        /* --- Yeni tas, kaynak yok: yumusak belir --- */
        frames = [
          { opacity: '0', transform: 'scale(0.9)' },
          { opacity: '1', transform: 'scale(1)' },
        ];
        duration = DUR.fade;
        delay = Math.min(order * 6, 120);
      }

      if (!frames) {
        order += 1;
        continue;
      }

      try {
        /* v0.6.5: will-change YOK (28 taş → 28 GPU katmanı → S8/Opera'da
         bellek baskısı). Yalnız yığın sırası için sınıf eklenir. */
      el.classList.add('is-flipping');
      queue.push({ el, frames, opts: { duration, delay, easing, fill: 'backwards' } });
        animated += 1;
      } catch (err) {
        /* Web Animations desteklenmiyorsa sessizce gec */
      }
      order += 1;
    }

    /* --- Kaybolan taslar: hedefe dogru hayalet ucusu ---
       Yalnızca bu render'da DOM'da BULUNMAYAN (gerçekten kaybolan) taşlar.
       `presentIds` temizlenmediği için doğru çalışır. */
    if (toRect) {
      let ghosts = 0;
      for (const [id, prevRect] of first) {
        if (presentIds.has(id)) continue;
        if (prevRect.width === 0 && prevRect.height === 0) continue;
        if (ghosts >= GHOST_LIMIT) break; // savunma: karede en fazla N hayalet
        animateGhost(prevRect, toRect, opts.ghostClass);
        ghosts += 1;
        animated += 1;
      }
    }

    /* Tek rAF'ta hepsini başlat: 28 ayrı senkron animate() yerine bir yığın. */
    for (const item of queue) {
      const anim = item.el.animate(item.frames, item.opts);
      anim.addEventListener('finish', () => item.el.classList.remove('is-flipping'));
      anim.addEventListener('cancel', () => item.el.classList.remove('is-flipping'));
    }

    noteAnimations(animated, dur);
    return animated;
  }

  /* Disa acilan: tek bir "ucan tas" kopyasi.
     AI'nin desteden cekmesi (deste -> koltuk) veya cope atmasi
     (koltuk -> cop) icin kullanilir; taş DOM'da hic gorunmez.
     from / to: Element | DOMRect. */
  function flyGhost(from, to, opts = {}) {
    if (prefersReduced()) return false;
    const fromRect = rectOf(from);
    const toRect = rectOf(to);
    if (!fromRect || !toRect) return false;
    if (fromRect.width === 0 || toRect.width === 0) return false;
    animateGhost(fromRect, toRect, opts.className);
    return true;
  }

  /* Kaybolan tas icin gecici bir kopya uc..
     Gercek DOM'a dokunmaz; isi bitince kendini siler. */
  function animateGhost(fromRect, toRect, className) {
    if (prefersReduced()) return;

    const ghost = document.createElement('div');
    ghost.className = `flip-ghost ${className || ''}`.trim();
    ghost.setAttribute('aria-hidden', 'true');
    ghost.style.left = `${fromRect.left}px`;
    ghost.style.top = `${fromRect.top}px`;
    ghost.style.width = `${fromRect.width}px`;
    ghost.style.height = `${fromRect.height}px`;
    document.body.appendChild(ghost);

    const from = centerOf(fromRect);
    const to = centerOf(toRect);
    const dx = to.x - from.x;
    const dy = to.y - from.y;

    const anim = ghost.animate(
      [
        { transform: 'translate(0px, 0px) scale(1)', opacity: '0.95' },
        { transform: `translate(${dx}px, ${dy}px) scale(0.5)`, opacity: '0' },
      ],
      { duration: DUR.exit, easing: EASE_IN, fill: 'forwards' },
    );

    const cleanup = () => ghost.remove();
    anim.addEventListener('finish', cleanup);
    anim.addEventListener('cancel', cleanup);
    // Emniyet: animasyon olayi gelmezse yine de temizle
    window.setTimeout(cleanup, DUR.exit + 150);
  }

  /* --- Disa acilan yardimcilar --- */
  /* v0.6.1: teşhis/test için animasyon istatistikleri */
  const animStats = { lastCount: 0, lastDuration: 0, lastAt: 0, total: 0 };
  function noteAnimations(count, duration) {
    animStats.lastCount = count;
    animStats.lastDuration = duration;
    animStats.lastAt = Date.now();
    animStats.total += count;
  }

  Object.assign(N, {
    animStats: () => ({ ...animStats }),
    noteAnimations,
    flipDurations: DUR,
    prefersReducedMotion: prefersReduced,
    captureTiles,
    playTiles,
    flyGhost,
  });
})();
