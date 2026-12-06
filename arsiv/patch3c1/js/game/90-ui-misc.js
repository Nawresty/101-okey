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

  function openModal(modal) {
    modal.hidden = false;
  }

  function closeModal(modal) {
    modal.hidden = true;
  }


  Object.assign(N, {
    toast,
    openModal,
    closeModal,
  });
})();
