/* ==========================================================
   game/90-ui-misc.js — Toast ve pencereler
   ========================================================== */
(() => {
  'use strict';
  const N = (window.OkeyGame = window.OkeyGame || {});
  const { dom, M } = N;
  function toast(message) {
    dom.toast.textContent = message;
    dom.toast.hidden = false;
    dom.toast.classList.add('is-visible');
    window.clearTimeout(M.toastTimer);
    /* v0.6.58.1 (U1): iç içe setTimeout İPTAL edilemiyordu; hızlı ardışık
       mesajda yeni toast `hidden=true` kalıyordu. Artık iki timer da
       temizleniyor. */
    window.clearTimeout(M.toastHideTimer);
    M.toastTimer = window.setTimeout(() => {
      dom.toast.classList.remove('is-visible');
      M.toastHideTimer = window.setTimeout(() => {
        dom.toast.hidden = true;
        M.toastHideTimer = null;
      }, 220);
    }, 1700);
  }

  /* ---------- Geri bildirim yardimcilari (3c-3) ----------
     Tek bir sinif adini nesneye ekler, animasyon bitince kaldirir.
     Ayni sinif tekrar uygulanabilsin diye once cikarilip yeniden eklenir. */
  function pulse(el, cls, ms) {
    if (!el || !cls) return;
    if (typeof N.prefersReducedMotion === 'function' && N.prefersReducedMotion()) return;
    el.classList.remove(cls);
    void el.offsetWidth; // reflow: animasyonu yeniden baslat
    el.classList.add(cls);
    window.setTimeout(() => el.classList.remove(cls), ms);
  }

  /* Hatali hamle: hedef ogeyi sars */
  function shake(el) {
    pulse(el || dom.seats.you, 'is-shake', 380);
  }

  /* Gecersiz hedef: kirmizi red parlamasi */
  function rejectFlash(el) {
    pulse(el, 'is-reject', 460);
  }

  /* Gecerli hedef / basarili islem: altin onay parlamasi */
  function acceptFlash(el) {
    pulse(el, 'is-accept', 500);
  }

  /* Hatali hamle: kisa sarsinti + toast (tek cagri) */
  function fail(message, el) {
    toast(message);
    shake(el);
  }

  /* 3c-4: kapanış animasyonu. Açılış anında; kapanış 180 ms solma +
     hafif aşağı kayma. `immediate` verilirse (yeni el başlangıcı gibi
     akış kritik yerlerde) veya reduce-motion açıksa anında kapanır. */
  const MODAL_CLOSE_MS = 180;

  function openModal(modal) {
    if (!modal) return;
    if (modal._closeTimer) {
      window.clearTimeout(modal._closeTimer);
      modal._closeTimer = null;
    }
    modal.classList.remove('is-closing');
    modal.hidden = false;
  }

  function closeModal(modal, immediate) {
    if (!modal || modal.hidden) return;
    const reduce =
      (typeof N.prefersReducedMotion === 'function' && N.prefersReducedMotion()) ||
      document.documentElement.classList.contains('no-anim');
    if (immediate || reduce) {
      if (modal._closeTimer) {
        window.clearTimeout(modal._closeTimer);
        modal._closeTimer = null;
      }
      modal.classList.remove('is-closing');
      modal.hidden = true;
      return;
    }
    if (modal._closeTimer) return;
    modal.classList.add('is-closing');
    modal._closeTimer = window.setTimeout(() => {
      modal._closeTimer = null;
      modal.classList.remove('is-closing');
      modal.hidden = true;
    }, MODAL_CLOSE_MS);
  }


  Object.assign(N, {
    toast,
    pulse,
    shake,
    rejectFlash,
    acceptFlash,
    fail,
    openModal,
    closeModal,
  });
})();
