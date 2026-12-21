// Vídeos da vitrine: tocam só quando visíveis e nunca com "reduzir movimento".
(() => {
  const videos = document.querySelectorAll('.janela video');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((itens) => {
    for (const { target, isIntersecting } of itens) {
      if (isIntersecting) target.play().catch(() => {});
      else target.pause();
    }
  }, { threshold: 0.25 });
  videos.forEach((v) => io.observe(v));
})();
