/**
 * ARCHIT PORTFOLIO — HIGH-PERFORMANCE SCROLL ANIMATION & INTERACTION ENGINE
 * Seamlessly synchronizes 94 frame video scrub with hero parallax and component transitions.
 */

(() => {
  const FRAME_COUNT = 94;
  const LERP_FACTOR = 0.085; // Butter-smooth easing factor
  const FRAME_PATH = (idx) => `frames/frame_${String(idx + 1).padStart(4, '0')}.png?v=2`;

  // DOM Elements
  const canvas = document.getElementById('scroll-canvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  const loader = document.getElementById('loader');
  const loaderProgress = document.getElementById('loader-progress');
  const loaderBar = document.getElementById('loader-bar');
  const heroTrack = document.getElementById('hero-track');
  const heroContent = document.querySelector('.hero-content');
  const giantText = document.querySelector('.giant-portfolio-text');
  const scrollHint = document.getElementById('scroll-hint');

  // Animation State
  const images = new Array(FRAME_COUNT);
  let loadedCount = 0;
  let targetFrame = 0;
  let currentFrame = 0;
  let lastRenderedIndex = -1;
  let isInitialFrameRendered = false;

  /**
   * Handle responsive high-DPI (Retina) Canvas resizing
   */
  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const displayWidth = window.innerWidth;
    const displayHeight = window.innerHeight;

    if (canvas.width !== displayWidth * dpr || canvas.height !== displayHeight * dpr) {
      canvas.width = displayWidth * dpr;
      canvas.height = displayHeight * dpr;
    }

    // Force redraw on resize
    lastRenderedIndex = -1;
    drawFrame(Math.round(currentFrame));
  }

  /**
   * Draw specific frame maintaining aspect-ratio (object-fit: cover)
   */
  function drawFrame(frameIndex) {
    const img = getAvailableFrame(frameIndex);
    if (!img) return;

    const imgWidth = img.naturalWidth || 1920;
    const imgHeight = img.naturalHeight || 1080;
    const imgRatio = imgWidth / imgHeight;
    const canvasRatio = canvas.width / canvas.height;

    let drawWidth, drawHeight, offsetX, offsetY;

    if (canvasRatio > imgRatio) {
      // Screen is wider than 16:9 image
      drawWidth = canvas.width;
      drawHeight = canvas.width / imgRatio;
      offsetX = 0;
      offsetY = (canvas.height - drawHeight) / 2;
    } else {
      // Screen is taller than 16:9 image (mobile / tablet portrait)
      drawHeight = canvas.height;
      drawWidth = canvas.height * imgRatio;
      offsetX = (canvas.width - drawWidth) / 2;
      offsetY = 0;
    }

    ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
    lastRenderedIndex = frameIndex;
  }

  /**
   * Nearest loaded frame fallback to prevent blank frames or dropped visuals
   */
  function getAvailableFrame(targetIndex) {
    targetIndex = Math.max(0, Math.min(FRAME_COUNT - 1, targetIndex));

    if (images[targetIndex] && images[targetIndex].complete && images[targetIndex].naturalWidth > 0) {
      return images[targetIndex];
    }

    // Bidirectional scan for closest ready frame
    for (let offset = 1; offset < FRAME_COUNT; offset++) {
      const prev = targetIndex - offset;
      if (prev >= 0 && images[prev] && images[prev].complete && images[prev].naturalWidth > 0) {
        return images[prev];
      }
      const next = targetIndex + offset;
      if (next < FRAME_COUNT && images[next] && images[next].complete && images[next].naturalWidth > 0) {
        return images[next];
      }
    }
    return null;
  }

  /**
   * Calculate target frame and handle hero parallax on scroll
   */
  function onScroll() {
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
    
    // Scrub frames across the hero track
    const trackHeight = heroTrack ? heroTrack.offsetHeight : window.innerHeight * 2.5;
    const maxHeroScroll = Math.max(1, trackHeight - window.innerHeight);
    const heroProgress = Math.min(Math.max(scrollTop / maxHeroScroll, 0), 1);

    // Map scroll progress to target frame
    targetFrame = heroProgress * (FRAME_COUNT - 1);

    // Hero Text Parallax & Fade
    if (heroContent) {
      const fadeThreshold = 0.55;
      const textProgress = Math.min(heroProgress / fadeThreshold, 1);
      const textOpacity = Math.max(0, 1 - textProgress * 1.3);
      const textTranslate = textProgress * 60;

      heroContent.style.opacity = textOpacity.toFixed(3);
      heroContent.style.transform = `translateY(-${textTranslate}px)`;
      heroContent.style.pointerEvents = textOpacity < 0.1 ? 'none' : 'auto';
    }

    if (giantText) {
      const giantFade = Math.min(heroProgress / 0.7, 1);
      const giantOpacity = Math.max(0.1, 0.95 - giantFade * 0.85);
      giantText.style.opacity = giantOpacity.toFixed(3);
    }

    // Scroll Hint toggle
    if (scrollHint) {
      if (scrollTop > 50) {
        scrollHint.classList.add('hidden');
      } else {
        scrollHint.classList.remove('hidden');
      }
    }
  }

  /**
   * Main Render Loop (60/120fps with Lerp smoothing)
   */
  function loop() {
    const delta = targetFrame - currentFrame;
    if (Math.abs(delta) > 0.001) {
      currentFrame += delta * LERP_FACTOR;
    } else {
      currentFrame = targetFrame;
    }

    const frameToDraw = Math.round(currentFrame);
    if (frameToDraw !== lastRenderedIndex) {
      drawFrame(frameToDraw);
    }

    requestAnimationFrame(loop);
  }

  /**
   * Progressive preloader
   */
  function preloadFrames() {
    let completed = 0;

    // Load Frame 1 immediately
    const firstImg = new Image();
    firstImg.src = FRAME_PATH(0);
    images[0] = firstImg;

    firstImg.onload = () => {
      completed++;
      loadedCount++;
      const percent = Math.floor((completed / FRAME_COUNT) * 100);
      if (loaderProgress) loaderProgress.textContent = `${percent}%`;
      if (loaderBar) loaderBar.style.width = `${percent}%`;

      if (!isInitialFrameRendered) {
        resizeCanvas();
        drawFrame(0);
        isInitialFrameRendered = true;
      }
      loadRemainingFrames();
    };

    firstImg.onerror = () => {
      loadRemainingFrames();
    };

    function loadRemainingFrames() {
      for (let i = 1; i < FRAME_COUNT; i++) {
        const img = new Image();
        img.src = FRAME_PATH(i);
        images[i] = img;

        img.onload = () => {
          completed++;
          loadedCount++;
          const percent = Math.floor((completed / FRAME_COUNT) * 100);

          if (loaderProgress) loaderProgress.textContent = `${percent}%`;
          if (loaderBar) loaderBar.style.width = `${percent}%`;

          const activeIndex = Math.round(currentFrame);
          if (activeIndex === i) {
            drawFrame(i);
          }

          if (completed === FRAME_COUNT) {
            onAllLoaded();
          }
        };

        img.onerror = () => {
          completed++;
          if (completed === FRAME_COUNT) {
            onAllLoaded();
          }
        };
      }
    }

    function onAllLoaded() {
      setTimeout(() => {
        if (loader) loader.classList.add('loaded');
      }, 200);
    }
  }

  // Event Listeners
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', resizeCanvas, { passive: true });

  // Init
  resizeCanvas();
  onScroll();
  preloadFrames();
  loop();
})();
