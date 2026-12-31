// Guarda o app para abrir sem internet e avisa quando há versão nova
if ('serviceWorker' in navigator && location.protocol !== 'file:') addEventListener('load', async () => {
  try {
    const had = !!navigator.serviceWorker.controller, r = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }); let asked = false;
    const ready = (w) => { if (had && window.novaVersao) window.novaVersao(() => { asked = true; w.postMessage('troca'); }); };
    if (r.waiting) ready(r.waiting);
    r.addEventListener('updatefound', () => { const w = r.installing; if (w) w.addEventListener('statechange', () => { if (w.state === 'installed') ready(w); }); });
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (asked) location.reload(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); });
  } catch { /* sem suporte: o app funciona, só precisa de internet para abrir */ }
});
