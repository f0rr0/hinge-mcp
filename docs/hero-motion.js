const heroVideo = document.querySelector(".hero-media video");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function syncHeroVideo() {
  if (reducedMotion.matches) {
    if (heroVideo.hasAttribute("src")) {
      heroVideo.removeAttribute("src");
      heroVideo.load();
    }
    return;
  }

  heroVideo.src = window.matchMedia("(max-width: 36rem)").matches
    ? heroVideo.dataset.srcMobile
    : heroVideo.dataset.src;
}

reducedMotion.addEventListener("change", syncHeroVideo);
syncHeroVideo();
