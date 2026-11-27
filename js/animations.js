'use strict';

window.App = window.App || {};

window.App.AnimationManager = (function () {
  let activeTimeline = null;
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function clearActiveTimeline() {
    if (activeTimeline) {
      activeTimeline.kill();
      activeTimeline = null;
    }
  }

  function animateSceneEntrance(sceneIndex) {
    if (typeof gsap === 'undefined') return;
    clearActiveTimeline();

    const section = document.querySelector(`.scene[data-scene-index="${sceneIndex}"]`);
    if (!section) return;

    if (reducedMotion) {
      gsap.set(section.querySelectorAll('.text-mask-inner, .card-dark, .card-light, .world-card, .pillar-card, .debate-side, .choice-group, .pressure-quote'), {
        clearProps: 'all'
      });
      return;
    }

    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    activeTimeline = tl;

    switch (sceneIndex) {
      case 0: {
        // Text mask upward wipe + aside card depth reveal
        tl.fromTo(section.querySelector('.anim-s1-kicker'), { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.65 })
          .fromTo(section.querySelectorAll('.anim-s1-line'), { yPercent: 115 }, { yPercent: 0, duration: 0.85, stagger: 0.1 }, '-=0.35')
          .fromTo(section.querySelector('.anim-s1-sub'), { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7 }, '-=0.45')
          .fromTo(section.querySelector('.anim-s1-card'), { x: 40, opacity: 0 }, { x: 0, opacity: 1, duration: 0.8 }, '-=0.5');
        break;
      }
      case 1: {
        // Staggered converging quote clouds
        tl.fromTo(section.querySelector('.anim-s2-title'), { clipPath: 'inset(0 100% 0 0)', opacity: 0.3 }, { clipPath: 'inset(0 0% 0 0)', opacity: 1, duration: 0.85 })
          .fromTo(section.querySelectorAll('.pressure-quote:not(.is-dissolved)'), { x: 55, rotateY: -12, opacity: 0 }, { x: 0, rotateY: 0, opacity: 1, duration: 0.7, stagger: 0.14 }, '-=0.45')
          .fromTo('#s2-core-question', { scaleX: 0.92, opacity: 0 }, { scaleX: 1, opacity: 1, duration: 0.65 }, '-=0.35');
        break;
      }
      case 2: {
        // Split horizontal opposing arrival
        tl.fromTo('#world-card-a', { x: -60, opacity: 0 }, { x: 0, opacity: 1, duration: 0.8 })
          .fromTo('#world-card-b', { x: 60, opacity: 0 }, { x: 0, opacity: 1, duration: 0.8 }, '<')
          .fromTo('#s3-merge-banner', { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.65 }, '-=0.35');
        break;
      }
      case 3: {
        // Architectural column rise + image clip wipe
        tl.fromTo(section.querySelectorAll('.s4-hotspot-btn'), { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55, stagger: 0.09 })
          .fromTo('#s4-detail-panel .s4-detail-media', { clipPath: 'inset(100% 0 0 0 round 18px)' }, { clipPath: 'inset(0% 0 0 0 round 18px)', duration: 0.85 }, '-=0.4');
        break;
      }
      case 4: {
        // Isometric stepped cascade + editorial showcase frame wipe
        tl.fromTo(section.querySelectorAll('.branch-tab'), { y: 24, x: -16, opacity: 0 }, { y: 0, x: 0, opacity: 1, duration: 0.5, stagger: 0.08 })
          .fromTo('#s5-showcase-card', { y: 35, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7 }, '-=0.35');
        break;
      }
      case 5: {
        // Radial expansion of the 4 pillars
        tl.fromTo('#s6-focus-panel', { x: -32, opacity: 0 }, { x: 0, opacity: 1, duration: 0.7 })
          .fromTo(section.querySelectorAll('.pillar-card'), { scale: 0.88, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.6, stagger: { amount: 0.35, from: 'center' } }, '-=0.4');
        break;
      }
      case 6: {
        // Tension inward slide of Debate A & B + synthesis lift
        tl.fromTo('#debate-side-a', { x: -45, rotateZ: -1.5, opacity: 0 }, { x: 0, rotateZ: 0, opacity: 1, duration: 0.75 })
          .fromTo('#debate-side-b', { x: 45, rotateZ: 1.5, opacity: 0 }, { x: 0, rotateZ: 0, opacity: 1, duration: 0.75 }, '<')
          .fromTo('#s7-synthesis', { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7 }, '-=0.3');
        break;
      }
      case 7: {
        // Compass chips cascade + reflection card rise
        tl.fromTo(section.querySelectorAll('.choice-group'), { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, stagger: 0.08 })
          .fromTo('.s8-compass-result', { x: 32, opacity: 0 }, { x: 0, opacity: 1, duration: 0.7 }, '-=0.35');
        break;
      }
      case 8: {
        // Horizon grand finale expansion
        tl.fromTo(section.querySelector('h2.display-xl'), { letterSpacing: '0.12em', opacity: 0, y: 24 }, { letterSpacing: '-0.02em', opacity: 1, y: 0, duration: 1.0 })
          .fromTo('.s9-quote', { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8 }, '-=0.45')
          .fromTo('.s9-qa-box', { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7 }, '-=0.4');
        break;
      }
      default:
        break;
    }
  }

  function animateImageSwap(imgElement, newSrc, newAlt) {
    if (!imgElement) return;
    if (typeof gsap === 'undefined' || reducedMotion) {
      imgElement.src = newSrc;
      imgElement.alt = newAlt || '';
      return;
    }

    const frame = imgElement.closest('.image-mask-reveal') || imgElement;
    gsap.killTweensOf(frame);
    gsap.to(frame, {
      clipPath: 'inset(0 0 100% 0 round 18px)',
      duration: 0.25,
      ease: 'power2.in',
      onComplete: () => {
        imgElement.src = newSrc;
        imgElement.alt = newAlt || '';
        gsap.fromTo(
          frame,
          { clipPath: 'inset(100% 0 0 0 round 18px)' },
          { clipPath: 'inset(0% 0 0 0 round 18px)', duration: 0.5, ease: 'power3.out' }
        );
      }
    });
  }

  function animateLayoutFlip(container, mutateFn) {
    if (typeof Flip !== 'undefined' && typeof gsap !== 'undefined' && !reducedMotion) {
      gsap.registerPlugin(Flip);
      const state = Flip.getState(container.children);
      mutateFn();
      Flip.from(state, {
        duration: 0.65,
        ease: 'power3.inOut',
        stagger: 0.05
      });
    } else {
      mutateFn();
    }
  }

  function bind3DHoverCards() {
    if (reducedMotion) return;
    document.querySelectorAll('.tilt-3d').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = `perspective(1000px) rotateX(${(-y * 5).toFixed(2)}deg) rotateY(${(x * 6).toFixed(2)}deg) translateY(-2px)`;
      });
      card.addEventListener('pointerleave', () => {
        card.style.transform = '';
      });
    });
  }

  function init() {
    if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
      gsap.registerPlugin(ScrollTrigger);
    }
    bind3DHoverCards();
  }

  return {
    init,
    animateSceneEntrance,
    animateImageSwap,
    animateLayoutFlip
  };
})();
