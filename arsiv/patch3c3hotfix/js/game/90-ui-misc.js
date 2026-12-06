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
    M.toastTimer = window.setTimeout(() => {
      dom.toast.classList.remove('is-visible');
      window.setTimeout(() => {
        dom.toast.hidden = true;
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

  function openModal(modal) {
    modal.hidden = false;
  }

  function closeModal(modal) {
    modal.hidden = true;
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
