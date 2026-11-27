'use strict';

window.App = window.App || {};

window.App.NavigationManager = (function () {
  const TOTAL_SCENES = 9;
  let currentScene = 0;
  let isProgrammaticScroll = false;
  let navSeqId = 0;
  let switchTimer = null;
  let lenis = null;
  let sections = [];

  const SCENE_META = [
    { id: 'scene-01', title: 'The Question', time: '01:15', desc: 'Câu hỏi mở đầu của học sinh lớp 11 trước ngưỡng cửa tương lai.' },
    { id: 'scene-02', title: 'The Pressure', time: '01:15', desc: 'Áp lực quanh tụi mình và câu hỏi thật sự cho bản thân.' },
    { id: 'scene-03', title: 'Two Different Lives', time: '01:45', desc: 'Tách và hợp nhất 2 thế giới: Giảng đường & xưởng thực hành.' },
    { id: 'scene-04', title: 'The Value of University', time: '01:45', desc: 'Bốn giá trị thật sự của giáo dục đại học với 4 minh họa.' },
    { id: 'scene-05', title: 'Beyond University', time: '02:45', desc: 'Khám phá 3D Isometric bốn ngã rẽ ngoài giảng đường.' },
    { id: 'scene-06', title: 'What Defines Success?', time: '01:30', desc: 'Bốn trụ cột quyết định thành công đường dài.' },
    { id: 'scene-07', title: 'The Debate', time: '01:45', desc: 'Đối thoại hai chiều và phản biện công bằng.' },
    { id: 'scene-08', title: 'Your Choice', time: '01:30', desc: 'La bàn lựa chọn không phán xét dành cho từng bạn.' },
    { id: 'scene-09', title: 'The Final Message', time: '01:15', desc: 'Thông điệp đúc kết và câu hỏi giao lưu cùng lớp.' }
  ];

  function isTypingTarget(target) {
    if (!target) return false;
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
  }

  function syncUI(index) {
    const meta = SCENE_META[index];
    const section = sections[index];

    const counterEl = document.getElementById('scene-counter');
    const nameEl = document.getElementById('scene-name-pill');
    const fillEl = document.getElementById('top-progress-fill');
    const prevBtn = document.getElementById('btn-prev-scene');
    const nextBtn = document.getElementById('btn-next-scene');

    if (counterEl) counterEl.textContent = `${String(index + 1).padStart(2, '0')} / 0${TOTAL_SCENES}`;
    if (nameEl) nameEl.textContent = meta.title;
    if (fillEl) fillEl.style.width = `${((index + 1) / TOTAL_SCENES) * 100}%`;
    if (prevBtn) prevBtn.disabled = index === 0;
    if (nextBtn) nextBtn.disabled = index === TOTAL_SCENES - 1;

    document.querySelectorAll('.dock-dot').forEach((dot, idx) => {
      dot.classList.toggle('is-active', idx === index);
      dot.setAttribute('aria-current', idx === index ? 'step' : 'false');
    });

    document.querySelectorAll('.chapter-card').forEach((card, idx) => {
      card.classList.toggle('is-current', idx === index);
    });

    const theme = section ? section.dataset.theme : 'dark';
    document.body.classList.toggle('theme-light', theme === 'light');
    document.body.classList.toggle('theme-dark', theme !== 'light');

    if (window.App.ThreeSceneManager) {
      window.App.ThreeSceneManager.setActiveScene(index);
    }
    if (window.App.AnimationManager) {
      window.App.AnimationManager.animateSceneEntrance(index);
    }
    if (window.App.PresentationManager) {
      window.App.PresentationManager.updateNotes(index);
    }
  }

  function triggerSwitchVeil() {
    document.body.classList.add('is-scene-switching');
    clearTimeout(switchTimer);
    switchTimer = setTimeout(() => {
      document.body.classList.remove('is-scene-switching');
    }, 360);
  }

  function goToScene(index, opts = {}) {
    const clamped = Math.max(0, Math.min(TOTAL_SCENES - 1, index));
    const targetSection = sections[clamped];
    if (!targetSection) return;

    const changed = clamped !== currentScene;
    currentScene = clamped;

    if (changed || opts.force) {
      triggerSwitchVeil();
      syncUI(clamped);
      if (window.App.AudioAmbience) {
        window.App.AudioAmbience.playTransition();
      }
    }

    navSeqId += 1;
    const seqAtStart = navSeqId;
    isProgrammaticScroll = true;
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isPresentationMode = document.body.classList.contains('mode-presentation');

    if (lenis && !reduced && !isPresentationMode) {
      lenis.scrollTo(targetSection, {
        duration: 0.95,
        force: true,
        onComplete: () => {
          if (navSeqId === seqAtStart) {
            isProgrammaticScroll = false;
          }
        }
      });
    } else {
      window.scrollTo({
        top: targetSection.offsetTop,
        behavior: reduced ? 'auto' : 'smooth'
      });
      setTimeout(() => {
        if (navSeqId === seqAtStart) {
          isProgrammaticScroll = false;
        }
      }, 650);
    }
  }

  function nextScene() {
    if (currentScene < TOTAL_SCENES - 1) goToScene(currentScene + 1);
  }

  function prevScene() {
    if (currentScene > 0) goToScene(currentScene - 1);
  }

  function buildChapterAndDots() {
    const dotsContainer = document.getElementById('dock-dots');
    const chapterGrid = document.getElementById('chapter-grid');

    if (dotsContainer) {
      dotsContainer.innerHTML = '';
      SCENE_META.forEach((meta, idx) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = `dock-dot${idx === 0 ? ' is-active' : ''}`;
        dot.setAttribute('aria-label', `Đi tới phân cảnh ${idx + 1}: ${meta.title}`);
        dot.title = `${String(idx + 1).padStart(2, '0')} · ${meta.title}`;
        dot.addEventListener('click', () => goToScene(idx));
        dotsContainer.appendChild(dot);
      });
    }

    if (chapterGrid) {
      chapterGrid.innerHTML = '';
      SCENE_META.forEach((meta, idx) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = `chapter-card${idx === 0 ? ' is-current' : ''}`;
        card.innerHTML = `
          <span class="chapter-num">SCENE ${String(idx + 1).padStart(2, '0')}</span>
          <span class="chapter-name">${meta.title}</span>
          <span class="chapter-desc">${meta.desc}</span>
          <span class="chapter-time">Thời lượng gợi ý: ${meta.time}</span>
        `;
        card.addEventListener('click', () => {
          closeChapterMenu();
          goToScene(idx);
        });
        chapterGrid.appendChild(card);
      });
    }
  }

  function openChapterMenu() {
    const overlay = document.getElementById('chapter-overlay');
    const btn = document.getElementById('btn-chapter-menu');
    if (overlay) overlay.classList.add('is-open');
    if (btn) btn.setAttribute('aria-expanded', 'true');
  }

  function closeChapterMenu() {
    const overlay = document.getElementById('chapter-overlay');
    const btn = document.getElementById('btn-chapter-menu');
    if (overlay) overlay.classList.remove('is-open');
    if (btn) btn.setAttribute('aria-expanded', 'false');
  }

  function setupScrollCoordination() {
    if (typeof Lenis !== 'undefined') {
      lenis = new Lenis({
        duration: 1.1,
        smoothWheel: true,
        wheelMultiplier: 0.95
      });

      if (typeof ScrollTrigger !== 'undefined') {
        lenis.on('scroll', ScrollTrigger.update);
        if (typeof gsap !== 'undefined') {
          gsap.ticker.add((time) => {
            lenis.raf(time * 1000);
          });
          gsap.ticker.lagSmoothing(0);
        }
      } else {
        const raf = (time) => {
          lenis.raf(time);
          requestAnimationFrame(raf);
        };
        requestAnimationFrame(raf);
      }
    }

    if (typeof ScrollTrigger !== 'undefined') {
      sections.forEach((section, idx) => {
        ScrollTrigger.create({
          trigger: section,
          start: 'top 52%',
          end: 'bottom 48%',
          onEnter: () => {
            if (!isProgrammaticScroll && currentScene !== idx) {
              currentScene = idx;
              syncUI(idx);
            }
          },
          onEnterBack: () => {
            if (!isProgrammaticScroll && currentScene !== idx) {
              currentScene = idx;
              syncUI(idx);
            }
          },
          onUpdate: (self) => {
            if (currentScene === idx && window.App.ThreeSceneManager) {
              window.App.ThreeSceneManager.updateScrollProgress(self.progress);
            }
          }
        });
      });
    }
  }

  function bindEvents() {
    const prevBtn = document.getElementById('btn-prev-scene');
    const nextBtn = document.getElementById('btn-next-scene');
    if (prevBtn) prevBtn.addEventListener('click', prevScene);
    if (nextBtn) nextBtn.addEventListener('click', nextScene);

    document.querySelectorAll('[data-goto-scene]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        const targetIdx = parseInt(el.dataset.gotoScene, 10);
        if (!Number.isNaN(targetIdx)) goToScene(targetIdx);
      });
    });

    const chapterBtn = document.getElementById('btn-chapter-menu');
    const chapterClose = document.getElementById('btn-chapter-close');
    const chapterOverlay = document.getElementById('chapter-overlay');
    if (chapterBtn) chapterBtn.addEventListener('click', openChapterMenu);
    if (chapterClose) chapterClose.addEventListener('click', closeChapterMenu);
    if (chapterOverlay) {
      chapterOverlay.addEventListener('click', (e) => {
        if (e.target === chapterOverlay) closeChapterMenu();
      });
    }

    window.addEventListener('wheel', (e) => {
      if (!document.body.classList.contains('mode-presentation')) return;
      if (chapterOverlay && chapterOverlay.classList.contains('is-open')) return;
      e.preventDefault();
      if (isProgrammaticScroll) return;
      if (Math.abs(e.deltaY) < 18) return;
      if (e.deltaY > 0) nextScene();
      else prevScene();
    }, { passive: false });

    window.addEventListener('keydown', (e) => {
      if (isTypingTarget(e.target)) return;

      const chapterOpen = chapterOverlay && chapterOverlay.classList.contains('is-open');
      if (e.key === 'Escape' && chapterOpen) {
        closeChapterMenu();
        return;
      }

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        nextScene();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        prevScene();
      } else if (e.code === 'Space') {
        // Space advances slide unless user is focused on an interactive button
        if (e.target && e.target.tagName === 'BUTTON') return;
        e.preventDefault();
        nextScene();
      } else if (e.key === 'Home') {
        e.preventDefault();
        goToScene(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        goToScene(TOTAL_SCENES - 1);
      } else if (e.key === 'f' || e.key === 'F') {
        if (window.App.PresentationManager) window.App.PresentationManager.toggleFullscreen();
      } else if (e.key === 'n' || e.key === 'N') {
        if (window.App.PresentationManager) window.App.PresentationManager.toggleNotes();
      }
    });
  }

  function setPresentationLock(locked) {
    if (!lenis) return;
    if (locked) {
      lenis.stop();
      // Snap cleanly to active scene inside locked viewport
      const target = sections[currentScene];
      if (target) window.scrollTo({ top: target.offsetTop, behavior: 'auto' });
    } else {
      lenis.start();
    }
  }

  function init() {
    sections = Array.from(document.querySelectorAll('.scene'));
    buildChapterAndDots();
    bindEvents();
    setupScrollCoordination();
    syncUI(0);
  }

  return {
    init,
    goToScene,
    nextScene,
    prevScene,
    setPresentationLock,
    getCurrentScene: () => currentScene,
    getMeta: () => SCENE_META
  };
})();
