const heroVideo = document.querySelector(".hero-media video");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const minimumVisible = .05;
let visible = false;

function syncHeroVideo() {
  if (reducedMotion.matches) {
    if (heroVideo.hasAttribute("src")) {
      heroVideo.removeAttribute("src");
      heroVideo.load();
    }
    return;
  }

  if (!visible) {
    heroVideo.pause();
    return;
  }

  if (!heroVideo.hasAttribute("src")) {
    heroVideo.src = window.matchMedia("(max-width: 36rem)").matches
      ? heroVideo.dataset.srcMobile
      : heroVideo.dataset.src;
  }
  void heroVideo.play().catch(() => {});
}

reducedMotion.addEventListener("change", syncHeroVideo);
new IntersectionObserver(([entry]) => {
  visible = entry.intersectionRatio >= minimumVisible;
  syncHeroVideo();
}, { threshold: minimumVisible }).observe(heroVideo);
