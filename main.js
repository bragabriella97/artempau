/* ── JS READY FLAG ───────────────────────────── */
document.documentElement.classList.add('js-ready');

/* ── NAV SCROLL EFFECT ───────────────────────── */
const nav = document.getElementById('nav');
const heroWrapper = document.querySelector('.hero-scroll-wrapper');

window.addEventListener('scroll', () => {
  // Only show the nav after the user has finished scrubbing through the hero section
  const threshold = heroWrapper ? heroWrapper.offsetHeight - window.innerHeight : 40;
  nav.classList.toggle('scrolled', window.scrollY > threshold);
}, { passive: true });

/* ── MOBILE BURGER ───────────────────────────── */
const burger = document.getElementById('navBurger');
const mobileMenu = document.getElementById('navMobile');
burger.addEventListener('click', () => {
  const open = mobileMenu.classList.toggle('open');
  burger.setAttribute('aria-expanded', open);
  const [s1, s2] = burger.querySelectorAll('span');
  if (open) {
    s1.style.transform = 'translateY(7px) rotate(45deg)';
    s2.style.transform = 'translateY(-0px) rotate(-45deg)';
  } else {
    s1.style.transform = '';
    s2.style.transform = '';
  }
});
// Close on link click
mobileMenu.querySelectorAll('a').forEach(a =>
  a.addEventListener('click', () => {
    mobileMenu.classList.remove('open');
    burger.querySelectorAll('span').forEach(s => s.style.transform = '');
  })
);

/* ── SCROLL REVEAL ───────────────────────────── */
const revealEls = document.querySelectorAll('.reveal, .reveal-right, .reveal-left');

function revealElement(el, delay = 0) {
  el.style.transitionDelay = `${delay}ms`;
  el.classList.add('is-visible');
}

const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      // Compute stagger index among un-revealed siblings
      const siblings = Array.from(
        entry.target.parentElement.querySelectorAll('.reveal, .reveal-right, .reveal-left')
      ).filter(s => !s.classList.contains('is-visible'));
      const idx = siblings.indexOf(entry.target);
      const delay = Math.min(idx, 5) * 90; // cap at 5 items
      revealElement(entry.target, delay);
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.08, rootMargin: '0px 0px -20px 0px' });

// Intersection Observation setup
function checkInitialVisibility() {
  revealEls.forEach(el => {
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) {
      revealElement(el, 0);
    } else {
      observer.observe(el);
    }
  });
} 
revealEls.forEach(el => observer.observe(el));

/* ── ACTIVE NAV LINK HIGHLIGHTING ────────────── */
const sections = document.querySelectorAll('section[id]');
const navLinks = document.querySelectorAll('.nav__links a[href^="#"]');

const sectionObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const id = entry.target.getAttribute('id');
      navLinks.forEach(link => {
        link.style.color = link.getAttribute('href') === `#${id}` ? 'var(--accent)' : '';
      });
    }
  });
}, { threshold: 0.4 });

sections.forEach(s => sectionObserver.observe(s));

/* ── FORM HANDLING ───────────────────────────── */
const form = document.getElementById('contactForm');
const submitBtn = document.getElementById('submitBtn');

form.addEventListener('submit', (e) => {
  e.preventDefault();
  // Basic validation
  let valid = true;
  form.querySelectorAll('[required]').forEach(field => {
    field.style.borderColor = '';
    if (!field.value.trim()) {
      field.style.borderColor = '#c0392b';
      valid = false;
    }
  });
  if (!valid) return;

  // Simulate submission
  submitBtn.disabled = true;
  submitBtn.querySelector('.btn__label').textContent = 'A enviar…';
  submitBtn.querySelector('.btn__arrow').textContent = '';

  setTimeout(() => {
    submitBtn.querySelector('.btn__label').textContent = 'Mensagem enviada!';
    submitBtn.style.background = 'var(--accent)';
    setTimeout(() => {
      form.reset();
      submitBtn.disabled = false;
      submitBtn.querySelector('.btn__label').textContent = 'Enviar pedido';
      submitBtn.querySelector('.btn__arrow').textContent = '→';
      submitBtn.style.background = '';
    }, 3000);
  }, 1200);
});

/* ── SCROLL-DRIVEN HERO (CANVAS SEQUENCE) ────── */
let targetProgress = 0;
let currentProgress = 0;
let lastFrameIndex = -1; 
const LERP_AMOUNT = 0.18; 
const SNAP_THRESHOLD = 0.008; 
const START_FRAME = 38;
const END_FRAME = 120;
const TOTAL_FRAMES = 83;

function initScrollHero() {
  const container = document.querySelector('.hero-scroll-wrapper');
  const hero = document.getElementById('hero');
  const canvas = document.getElementById('heroCanvas');
  const loader = document.getElementById('loader');
  const loadBar = document.getElementById('loadProgress');
  
  if (!container || !canvas) return;
  const ctx = canvas.getContext('2d');
  const textElements = hero.querySelectorAll('.section-eyebrow, .hero__headline, .hero__body, .hero__actions');

  // Mobile Fallback: < 1024px
  if (window.innerWidth < 1024) {
    if (loader) {
      loader.classList.add('fade-out');
      document.body.classList.remove('is-loading');
    }
    const videoFallback = hero.querySelector('.hero__video-fallback');
    if (videoFallback) videoFallback.play().catch(() => {});
    return;
  }

  // 1. FRAME PRELOADING
  const frames = [];
  let loadedCount = 0;

  function preloadFrames() {
    for (let i = START_FRAME; i <= END_FRAME; i++) {
      const img = new Image();
      const frameNum = i.toString().padStart(4, '0');
      img.src = `frames/frame_${frameNum}.jpg`; 
      img.onload = () => {
        loadedCount++;
        const percent = (loadedCount / TOTAL_FRAMES) * 100;
        if (loadBar) loadBar.style.width = `${percent}%`;
        
        if (loadedCount === TOTAL_FRAMES) {
          startHeroInteractions();
        }
      };
      img.onerror = () => {
        console.error(`Failed to load frame_${frameNum}.jpg`);
        loadedCount++; // prevent stall
      };
      frames.push(img);
    }
  }

  function startHeroInteractions() {
    // Hide loader
    if (loader) {
      loader.classList.add('fade-out');
      document.body.classList.remove('is-loading');
    }

    // Initial draw
    drawFrame(0);
    
    // Start LERP loop
    requestAnimationFrame(renderLoop);
    updateTargetProgress();
  }

  function updateTargetProgress() {
    const scrollY = window.scrollY;
    // Calculate progress (0 to 1) relative to container runway
    const runway = container.offsetHeight - window.innerHeight;
    targetProgress = Math.min(Math.max(scrollY / runway, 0), 1);
  }

  function drawFrame(index) {
    if (frames[index] && frames[index].complete) {
      ctx.drawImage(frames[index], 0, 0, canvas.width, canvas.height);
    }
  }

  function renderLoop() {
    // 1. LERP + Snap
    const delta = targetProgress - currentProgress;
    if (Math.abs(delta) < SNAP_THRESHOLD) {
      currentProgress = targetProgress;
    } else {
      currentProgress += delta * LERP_AMOUNT;
    }

    // 2. Draw Frame if moved
    const frameIndex = Math.round(currentProgress * (TOTAL_FRAMES - 1));
    if (frameIndex !== lastFrameIndex) {
      drawFrame(frameIndex);
      lastFrameIndex = frameIndex;
    }

    // 3. Text transitions
    const milestones = [[0.00, 0.08], [0.01, 0.10], [0.02, 0.12], [0.03, 0.14]];
    textElements.forEach((el, i) => {
      const [start, end] = milestones[i];
      const localProgress = Math.min(Math.max((currentProgress - start) / (end - start), 0), 1);
      const opacity = 1 - localProgress;
      el.style.opacity = opacity;
      el.style.transform = `translateY(${-localProgress * 40}px)`;
      // Interaction is now managed purely by CSS z-index and pointer-events: none on overlays
      // el.style.pointerEvents = (opacity < 0.1 && i < 3) ? 'none' : 'auto';
    });

    requestAnimationFrame(renderLoop);
  }

  // Kickoff
  preloadFrames();
  window.addEventListener('scroll', updateTargetProgress, { passive: true });
}

// Initialize all
document.addEventListener('DOMContentLoaded', () => {
  initScrollHero();
  if (typeof checkInitialVisibility === 'function') checkInitialVisibility();
});

/* ── PORTFOLIO CAROUSEL ──────────────────────── */
const portfolioTrack = document.getElementById('portfolioTrack');
if (portfolioTrack) {
  const slides = document.querySelectorAll('.portfolio__slide');
  const btnPrev = document.getElementById('portfolioPrev');
  const btnNext = document.getElementById('portfolioNext');
  const dotsContainer = document.getElementById('portfolioDots');
  
  let currentSlideIndex = 0;
  const numSlides = slides.length;

  for (let i = 0; i < numSlides; i++) {
    const dot = document.createElement('div');
    dot.classList.add('portfolio__dot');
    if (i === 0) dot.classList.add('is-active');
    dot.addEventListener('click', () => goToSlide(i));
    dotsContainer.appendChild(dot);
  }
  const dots = document.querySelectorAll('.portfolio__dot');

  function goToSlide(index) {
    if (index < 0) index = numSlides - 1;
    if (index >= numSlides) index = 0;
    currentSlideIndex = index;
    
    portfolioTrack.style.transform = `translateX(-${currentSlideIndex * 100}%)`;
    
    dots.forEach(d => d.classList.remove('is-active'));
    dots[currentSlideIndex].classList.add('is-active');
  }

  btnPrev.addEventListener('click', () => goToSlide(currentSlideIndex - 1));
  btnNext.addEventListener('click', () => goToSlide(currentSlideIndex + 1));

  let startX = 0;
  portfolioTrack.addEventListener('touchstart', e => {
    startX = e.changedTouches[0].clientX;
  }, {passive: true});
  portfolioTrack.addEventListener('touchend', e => {
    const endX = e.changedTouches[0].clientX;
    const diff = startX - endX;
    if (diff > 50) goToSlide(currentSlideIndex + 1);
    if (diff < -50) goToSlide(currentSlideIndex - 1);
  }, {passive: true});
}

/* ── TESTIMONIALS CAROUSEL ────────────────────── */
const testimonialsTrack = document.getElementById('testimonialsTrack');
if (testimonialsTrack) {
  const slides = document.querySelectorAll('.testimonials__slide');
  const dotsContainer = document.getElementById('testimonialsDots');
  
  let currentSlideIndex = 0;
  const numSlides = slides.length;

  for (let i = 0; i < numSlides; i++) {
    const dot = document.createElement('div');
    dot.classList.add('portfolio__dot'); // Reuse styling
    if (i === 0) dot.classList.add('is-active');
    dot.addEventListener('click', () => goToSlide(i));
    dotsContainer.appendChild(dot);
  }
  // Store them in an array to avoid querying all portfolio dots
  const dots = Array.from(dotsContainer.children);

  function goToSlide(index) {
    if (index < 0) index = numSlides - 1;
    if (index >= numSlides) index = 0;
    currentSlideIndex = index;
    
    testimonialsTrack.style.transform = `translateX(-${currentSlideIndex * 100}%)`;
    
    dots.forEach(d => d.classList.remove('is-active'));
    dots[currentSlideIndex].classList.add('is-active');
  }

  let startX = 0;
  testimonialsTrack.addEventListener('touchstart', e => {
    startX = e.changedTouches[0].clientX;
  }, {passive: true});
  testimonialsTrack.addEventListener('touchend', e => {
    const endX = e.changedTouches[0].clientX;
    const diff = startX - endX;
    if (diff > 50) goToSlide(currentSlideIndex + 1);
    if (diff < -50) goToSlide(currentSlideIndex - 1);
  }, {passive: true});
}

/* ── LIGHTBOX FOR PORTFOLIO ──────────────────── */
const lightbox = document.getElementById('lightbox');
if (lightbox) {
  const lightboxImg = document.getElementById('lightboxImg');
  const lightboxCaption = document.getElementById('lightboxCaption');
  const btnClose = lightbox.querySelector('.lightbox__close');
  const btnPrev = lightbox.querySelector('.lightbox__prev');
  const btnNext = lightbox.querySelector('.lightbox__next');
  
  const items = document.querySelectorAll('.portfolio-item');
  let currentIndex = 0;

  function openLightbox(index) {
    if (index < 0) index = items.length - 1;
    if (index >= items.length) index = 0;
    
    currentIndex = index;
    const item = items[currentIndex];
    const imgUrl = item.querySelector('img').src;
    const title = item.querySelector('h4').textContent;
    const subtitle = item.querySelector('p').textContent;
    
    lightboxImg.style.opacity = '0';
    lightboxImg.style.transform = 'scale(0.98)';
    
    setTimeout(() => {
      lightboxImg.src = imgUrl;
      lightboxCaption.innerHTML = `<strong style="font-family: var(--font-heading); font-size: 1.2rem;">${title}</strong><br><span style="font-size:0.9rem; opacity:0.8">${subtitle}</span>`;
      
      lightboxImg.onload = () => {
        lightboxImg.style.opacity = '1';
        lightboxImg.style.transform = 'scale(1)';
      };
    }, 200);

    lightbox.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    lightbox.classList.remove('is-open');
    document.body.style.overflow = '';
  }

  items.forEach((item, index) => {
    item.style.cursor = 'zoom-in';
    item.addEventListener('click', () => openLightbox(index));
  });

  btnClose.addEventListener('click', closeLightbox);
  btnPrev.addEventListener('click', (e) => { e.stopPropagation(); openLightbox(currentIndex - 1); });
  btnNext.addEventListener('click', (e) => { e.stopPropagation(); openLightbox(currentIndex + 1); });

  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox || e.target === lightbox.querySelector('.lightbox__content') || e.target === lightboxCaption) {
      closeLightbox();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (!lightbox.classList.contains('is-open')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') openLightbox(currentIndex - 1);
    if (e.key === 'ArrowRight') openLightbox(currentIndex + 1);
  });
}

/* ── SMOOTH SCROLL FOR ANCHOR LINKS ──────────── */
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', (e) => {
    const target = document.querySelector(anchor.getAttribute('href'));
    if (target) {
      e.preventDefault();
      const heroWrapper = document.querySelector('.hero-scroll-wrapper');
      const heroHeight = heroWrapper ? heroWrapper.offsetHeight : 0;
      const targetTop = target.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: targetTop, behavior: 'smooth' });
    }
  });
});
