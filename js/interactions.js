'use strict';

window.App = window.App || {};

/* Subtle Web Audio API Ambient Pad & Interactive SFX (Default OFF) */
window.App.AudioAmbience = (function () {
  let ctx = null;
  let masterGain = null;
  let osc1 = null;
  let osc2 = null;
  let enabled = false;

  function ensureContext() {
    if (ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    ctx = new AudioCtx();
    masterGain = ctx.createGain();
    masterGain.gain.value = 0;
    masterGain.connect(ctx.destination);

    osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.value = 110;

    osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = 164.81;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;

    const g1 = ctx.createGain();
    g1.gain.value = 0.045;
    const g2 = ctx.createGain();
    g2.gain.value = 0.02;

    osc1.connect(g1).connect(filter);
    osc2.connect(g2).connect(filter);
    filter.connect(masterGain);

    osc1.start();
    osc2.start();
  }

  function toggle() {
    enabled = !enabled;
    const btn = document.getElementById('btn-audio-toggle');
    const label = document.getElementById('audio-label');
    const icon = document.getElementById('audio-icon');

    if (enabled) {
      ensureContext();
      if (ctx && ctx.state === 'suspended') ctx.resume();
      if (masterGain && ctx) masterGain.gain.setTargetAtTime(0.65, ctx.currentTime, 0.35);
    } else if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
    }

    if (btn) {
      btn.setAttribute('aria-pressed', String(enabled));
      btn.classList.toggle('is-active', enabled);
    }
    if (label) label.textContent = enabled ? 'Âm thanh: Bật' : 'Âm thanh: Tắt';
    if (icon) {
      icon.setAttribute('data-lucide', enabled ? 'volume-2' : 'volume-x');
      if (typeof lucide !== 'undefined') lucide.createIcons();
    }
  }

  function playTone(freq, dur) {
    if (!enabled || !ctx) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.035, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + dur);
  }

  return {
    toggle,
    playClick: () => playTone(523.25, 0.12),
    playTransition: () => playTone(329.63, 0.22)
  };
})();

/* Scene Interactive Logic */
window.App.InteractionManager = (function () {
  const UNI_ZONES = [
    {
      tag: '01 · KIẾN THỨC CHUYÊN SÂU',
      title: 'Nền tảng học thuật bài bản',
      img: 'assets/images/uni-zone-1-knowledge.svg',
      alt: 'Kiến thức chuyên sâu tại thư viện đại học',
      body: 'Trang bị kiến thức gốc rễ và có hệ thống — điều bắt buộc với ngành y, luật, kỹ thuật cao hay nghiên cứu khoa học.',
      evidence: '<strong>Ví dụ:</strong> Bác sĩ hay kỹ sư cầu đường cần nhiều năm đào tạo chuẩn mực và thực hành phòng lab.'
    },
    {
      tag: '02 · PHÁT TRIỂN TƯ DUY',
      title: 'Tư duy phản biện & tự học',
      img: 'assets/images/uni-zone-2-thinking.svg',
      alt: 'Phát triển tư duy phản biện và phân tích',
      body: 'Rèn cách đặt câu hỏi, kiểm chứng thông tin và giải quyết vấn đề phức tạp thay vì chỉ học thuộc lòng.',
      evidence: '<strong>Ví dụ:</strong> Kiến thức cũ có thể thay đổi nhanh, nhưng phương pháp tư duy sẽ theo tụi mình suốt đời.'
    },
    {
      tag: '03 · MỞ RỘNG CƠ HỘI NGHỀ NGHIỆP',
      title: 'Cánh cửa vào các tổ chức lớn',
      img: 'assets/images/uni-zone-3-career.svg',
      alt: 'Mở rộng cơ hội nghề nghiệp và kết nối',
      body: 'Nhiều doanh nghiệp, học bổng và cơ quan dùng bằng đại học làm điều kiện xét tuyển ban đầu.',
      evidence: '<strong>Ví dụ:</strong> Sinh viên được tiếp cận kỳ thực tập sớm, ngày hội việc làm và mạng lưới cựu sinh viên.'
    },
    {
      tag: '04 · MÔI TRƯỜNG PHÁT TRIỂN',
      title: 'Trưởng thành cùng bạn bè & thầy cô',
      img: 'assets/images/uni-zone-4-environment.svg',
      alt: 'Môi trường phát triển toàn diện tại đại học',
      body: 'Nơi tập sống tự lập, làm việc nhóm đa dạng và thử sức trong câu lạc bộ, dự án cộng đồng.',
      evidence: '<strong>Ví dụ:</strong> Nhiều tình bạn tri kỷ và cộng sự khởi nghiệp bắt đầu ngay từ những năm tháng sinh viên.'
    }
  ];

  const BEYOND_BRANCHES = [
    {
      kicker: 'NHÁNH 01 · GIÁO DỤC NGHỀ NGHIỆP',
      title: 'Tay nghề vững, vào nghề sớm',
      img: 'assets/images/branch-vocational.jpg',
      alt: 'Xưởng đào tạo nghề kỹ thuật chính xác',
      desc: 'Cao đẳng nghề, trung cấp kỹ thuật chú trọng thực hành trực tiếp: cơ khí, điện tự động, thiết kế, ẩm thực, điều dưỡng.',
      pros: 'Thời gian ngắn, chi phí nhẹ, sớm có thu nhập và tay nghề thật.',
      challenge: 'Vẫn còn định kiến xã hội và đòi hỏi tự cập nhật công nghệ liên tục.'
    },
    {
      kicker: 'NHÁNH 02 · TỰ HỌC & ĐÀO TẠO CHUYÊN MÔN',
      title: 'Chứng chỉ chuyên sâu & sản phẩm thật',
      img: 'assets/images/branch-selflearn.jpg',
      alt: 'Không gian studio tự học sáng tạo và công nghệ',
      desc: 'Thiết kế đồ họa, lập trình, dựng phim, marketing số chú trọng năng lực và hồ sơ sản phẩm (portfolio).',
      pros: 'Linh hoạt thời gian, bám sát nhu cầu thực tế của ngành công nghệ – sáng tạo.',
      challenge: 'Cần kỷ luật tự học cực cao và dễ nản nếu thiếu người dẫn dắt.'
    },
    {
      kicker: 'NHÁNH 03 · KHỞI NGHIỆP & KINH DOANH',
      title: 'Dấn thân từ ý tưởng & thị trường',
      img: 'assets/images/branch-startup.jpg',
      alt: 'Nhóm bạn trẻ trao đổi nguyên mẫu sản phẩm khởi nghiệp',
      desc: 'Khởi sự từ mô hình nhỏ hoặc dịch vụ số, học trực tiếp qua phản hồi của khách hàng và dòng tiền thật.',
      pros: 'Rèn bản lĩnh làm chủ, tư duy tổng hợp và khả năng nắm bắt cơ hội.',
      challenge: 'Rủi ro tài chính cao và áp lực vận hành lớn khi chưa có nhiều kinh nghiệm.'
    },
    {
      kicker: 'NHÁNH 04 · ĐI LÀM & TÍCH LŨY KINH NGHIỆM',
      title: 'Học việc thực chiến từ năm 18 tuổi',
      img: 'assets/images/branch-work.svg',
      alt: 'Môi trường làm việc chuyên nghiệp và tích lũy kinh nghiệm',
      desc: 'Làm trợ lý, học việc sớm giúp va chạm quy trình thật và hiểu rõ bản thân hợp nghề gì.',
      pros: 'Có thu nhập sớm, hiểu thực tế công việc trước khi quyết định học nâng cao.',
      challenge: 'Áp lực thu nhập ban đầu và dễ chạm trần thăng tiến nếu ngừng học thêm.'
    }
  ];

  const PILLARS = [
    {
      kicker: 'TRỤ CỘT 01 · ĐANG CHIẾU SÁNG 3D',
      title: 'NĂNG LỰC — Giải quyết việc thật',
      body: 'Xã hội cần giá trị và năng lực làm việc thực chất, không chỉ nhìn vào tên trường trên bằng cấp.'
    },
    {
      kicker: 'TRỤ CỘT 02 · ĐANG CHIẾU SÁNG 3D',
      title: 'SỰ PHÙ HỢP — Đúng nơi mới tỏa sáng',
      body: 'Người khéo tay sẽ thăng hoa ở xưởng sáng tạo; người thích nghiên cứu sẽ hợp giảng đường. Đúng hướng quan trọng hơn chạy theo số đông.'
    },
    {
      kicker: 'TRỤ CỘT 03 · ĐANG CHIẾU SÁNG 3D',
      title: 'TINH THẦN HỌC HỎI — Chống lại tụt hậu',
      body: 'Dù vào đại học hay đi làm nghề, ai ngừng học hỏi cũng sẽ bị công nghệ và thời đại bỏ lại phía sau.'
    },
    {
      kicker: 'TRỤ CỘT 04 · ĐANG CHIẾU SÁNG 3D',
      title: 'SỰ KIÊN TRÌ — Đi qua những khúc quanh',
      body: 'Con đường nào cũng có lúc chông chênh. Thành công thuộc về người đủ bền bỉ để đi tới cùng lựa chọn của mình.'
    }
  ];

  const QA_PROMPTS = [
    '“Nếu không bị áp lực so sánh với bạn bè, sau lớp 12 bạn muốn thử con đường nào đầu tiên — và vì sao?”',
    '“Theo bạn, điều gì khó hơn: vượt qua kỳ thi đại học hay giữ kỷ luật tự học suốt 5 năm ngoài giảng đường?”',
    '“Là học sinh lớp 11 đang chuẩn bị cho năm cuối cấp, bạn muốn nói điều gì với bố mẹ về ước mơ của mình?”'
  ];
  let qaIdx = 0;

  const userProfile = {
    interest: 'research',
    strength: 'academic',
    family: 'supportive',
    goal: 'specialist'
  };

  function updateChoiceCompass() {
    const summaryEl = document.getElementById('s8-profile-summary');
    const questionsEl = document.getElementById('s8-reflection-questions');
    if (!summaryEl || !questionsEl) return;

    const { interest, strength, family, goal } = userProfile;
    let lensSummary = '';
    let angle = 0;

    if (interest === 'research' || goal === 'specialist') {
      lensSummary = 'Bạn hợp với môi trường đào tạo hệ thống chiều sâu — nơi giảng đường đại học giúp phát huy thế mạnh rõ rệt.';
      angle = -0.6;
    } else if (interest === 'craft' || goal === 'artisan') {
      lensSummary = 'Bạn có hứng thú với thực hành và tạo sản phẩm cụ thể — cao đẳng nghề hoặc chương trình thiên thực chiến rất đáng cân nhắc.';
      angle = 0.8;
    } else {
      lensSummary = 'Bạn linh hoạt, thích kết nối và tự chủ — dù học đại học quản trị hay khởi sự thực tế, kỷ luật bản thân vẫn là chìa khóa.';
      angle = 2.1;
    }

    if (family === 'urgent') {
      lensSummary += ' Nếu cần tự lập sớm, hãy tìm hiểu thêm các khóa nghề ngắn hạn, học bổng hoặc mô hình vừa học vừa làm.';
    }

    summaryEl.textContent = lensSummary;

    const questions = [
      strength === 'hands-on'
        ? '1. Bạn đã thử trải nghiệm thực tế công việc mình thích ít nhất 1–2 tuần chưa?'
        : '1. Điều gì khiến bạn đủ say mê để theo đuổi ngành này trong suốt 4 năm?',
      family === 'supportive'
        ? '2. Khi gia đình ủng hộ, bạn sẽ rèn thêm kỹ năng thực tế nào ngoài sách vở?'
        : '2. Bạn đã tìm hiểu các suất học bổng hoặc lộ trình học liên thông linh hoạt chưa?',
      '3. Sau 3 năm nữa, bạn muốn mình làm được việc cụ thể gì?'
    ];

    questionsEl.innerHTML = questions.map((q) => `<div class="reflection-q">${q}</div>`).join('');

    if (window.App.ThreeSceneManager) {
      window.App.ThreeSceneManager.setS8ProfileAngle(angle);
    }
  }

  function init() {
    const audioBtn = document.getElementById('btn-audio-toggle');
    if (audioBtn) audioBtn.addEventListener('click', () => window.App.AudioAmbience.toggle());

    // Scene 02 Pressure Dissolve / Restore
    const dissolveBtn = document.getElementById('btn-s2-dissolve');
    const restoreBtn = document.getElementById('btn-s2-restore');
    const quotes = document.querySelectorAll('#s2-quotes-cluster .pressure-quote');
    const coreQ = document.getElementById('s2-core-question');

    quotes.forEach((q) => {
      q.addEventListener('click', () => {
        window.App.AudioAmbience.playClick();
        q.classList.toggle('is-dissolved');
        const allDissolved = Array.from(quotes).every((item) => item.classList.contains('is-dissolved'));
        if (coreQ) coreQ.classList.toggle('is-spotlight', allDissolved);
        window.App.ThreeSceneManager.setS2Dissolved(allDissolved);
      });
    });

    if (dissolveBtn) {
      dissolveBtn.addEventListener('click', () => {
        window.App.AudioAmbience.playClick();
        quotes.forEach((q) => q.classList.add('is-dissolved'));
        if (coreQ) coreQ.classList.add('is-spotlight');
        window.App.ThreeSceneManager.setS2Dissolved(true);
      });
    }
    if (restoreBtn) {
      restoreBtn.addEventListener('click', () => {
        window.App.AudioAmbience.playClick();
        quotes.forEach((q) => q.classList.remove('is-dissolved'));
        if (coreQ) coreQ.classList.remove('is-spotlight');
        window.App.ThreeSceneManager.setS2Dissolved(false);
      });
    }

    // Scene 03 Split / Merge Worlds (Clear visual + 3D Bridge sync)
    const worldA = document.getElementById('world-card-a');
    const worldB = document.getElementById('world-card-b');
    const splitBtn = document.getElementById('btn-s3-split');
    const mergeBtn = document.getElementById('btn-s3-merge');
    const splitGrid = document.getElementById('s3-split-grid');
    const unifiedCard = document.getElementById('s3-unified-card');
    const s3Copy = document.getElementById('s3-synthesis-copy');

    if (worldA) {
      worldA.addEventListener('click', () => {
        window.App.AudioAmbience.playClick();
        worldA.classList.add('is-selected');
        if (worldB) worldB.classList.remove('is-selected');
        window.App.ThreeSceneManager.setS3Mode('A');
        if (s3Copy) s3Copy.innerHTML = '<strong>Đang soi World A:</strong> Giảng đường rèn tư duy nền tảng, đọc sâu và nghiên cứu bài bản.';
      });
    }
    if (worldB) {
      worldB.addEventListener('click', () => {
        window.App.AudioAmbience.playClick();
        worldB.classList.add('is-selected');
        if (worldA) worldA.classList.remove('is-selected');
        window.App.ThreeSceneManager.setS3Mode('B');
        if (s3Copy) s3Copy.innerHTML = '<strong>Đang soi World B:</strong> Xưởng nghề và công việc thật rèn đôi tay khéo léo và phản xạ thị trường.';
      });
    }
    if (mergeBtn && splitGrid && unifiedCard) {
      mergeBtn.addEventListener('click', () => {
        window.App.AudioAmbience.playClick();
        splitGrid.hidden = true;
        unifiedCard.hidden = false;
        if (typeof gsap !== 'undefined') {
          gsap.fromTo(unifiedCard, { scale: 0.94, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.55, ease: 'power3.out' });
        }
        if (splitBtn) splitBtn.classList.remove('is-active');
        mergeBtn.classList.add('is-active');
        window.App.ThreeSceneManager.setS3Mode('merge');
        if (s3Copy) s3Copy.innerHTML = '<strong>Đã hợp nhất 2 thế giới:</strong> Cầu 3D nối liền giảng đường và xưởng thực hành — hai con đường khác nhau nhưng bổ trợ cho nhau.';
      });
    }
    if (splitBtn && splitGrid && unifiedCard) {
      splitBtn.addEventListener('click', () => {
        window.App.AudioAmbience.playClick();
        unifiedCard.hidden = true;
        splitGrid.hidden = false;
        if (typeof gsap !== 'undefined') {
          gsap.fromTo(splitGrid, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.45, ease: 'power2.out' });
        }
        splitBtn.classList.add('is-active');
        if (mergeBtn) mergeBtn.classList.remove('is-active');
        window.App.ThreeSceneManager.setS3Mode('split');
        if (s3Copy) s3Copy.innerHTML = 'Nhấn từng thế giới để khám phá, rồi bấm <strong>Hợp nhất 2 thế giới</strong> để nối cầu 3D giữa hai con đường.';
      });
    }

    // Scene 04 University Hotspots (Dedicated illustration per zone!)
    const s4Btns = document.querySelectorAll('.s4-hotspot-btn');
    s4Btns.forEach((btn) => {
      btn.addEventListener('click', () => {
        window.App.AudioAmbience.playClick();
        const idx = parseInt(btn.dataset.uniZone, 10);
        s4Btns.forEach((b, i) => {
          b.classList.toggle('is-active', i === idx);
          b.setAttribute('aria-selected', String(i === idx));
        });
        const data = UNI_ZONES[idx];
        if (data) {
          document.getElementById('s4-zone-tag').textContent = data.tag;
          document.getElementById('s4-zone-title').textContent = data.title;
          document.getElementById('s4-zone-body').textContent = data.body;
          document.getElementById('s4-zone-evidence').innerHTML = data.evidence;
          window.App.AnimationManager.animateImageSwap(document.getElementById('s4-zone-img'), data.img, data.alt);
        }
        window.App.ThreeSceneManager.setS4Zone(idx);
      });
    });

    // Scene 05 Beyond University Isometric Branches
    const s5Btns = document.querySelectorAll('.branch-tab');
    s5Btns.forEach((btn) => {
      btn.addEventListener('click', () => {
        window.App.AudioAmbience.playClick();
        const idx = parseInt(btn.dataset.branch, 10);
        s5Btns.forEach((b, i) => {
          b.classList.toggle('is-active', i === idx);
          b.setAttribute('aria-selected', String(i === idx));
        });
        const br = BEYOND_BRANCHES[idx];
        if (br) {
          document.getElementById('s5-branch-kicker').textContent = br.kicker;
          document.getElementById('s5-branch-title').textContent = br.title;
          document.getElementById('s5-branch-desc').textContent = br.desc;
          document.getElementById('s5-branch-pros').textContent = br.pros;
          document.getElementById('s5-branch-challenge').textContent = br.challenge;
          window.App.AnimationManager.animateImageSwap(document.getElementById('s5-branch-img'), br.img, br.alt);
        }
        window.App.ThreeSceneManager.setS5Branch(idx);
      });
    });

    // Scene 06 Pillars
    const s6Btns = document.querySelectorAll('.pillar-card');
    s6Btns.forEach((btn) => {
      btn.addEventListener('click', () => {
        window.App.AudioAmbience.playClick();
        const idx = parseInt(btn.dataset.pillar, 10);
        s6Btns.forEach((b, i) => b.classList.toggle('is-active', i === idx));
        const p = PILLARS[idx];
        if (p) {
          document.getElementById('s6-focus-kicker').textContent = p.kicker;
          document.getElementById('s6-focus-title').textContent = p.title;
          document.getElementById('s6-focus-body').textContent = p.body;
        }
        window.App.ThreeSceneManager.setS6Pillar(idx);
      });
    });

    // Scene 07 Debate Sides
    const sideA = document.getElementById('debate-side-a');
    const sideB = document.getElementById('debate-side-b');
    const s7Box = document.getElementById('s7-analysis-box');
    if (sideA && sideB) {
      sideA.addEventListener('click', () => {
        window.App.AudioAmbience.playClick();
        sideA.classList.add('is-active');
        sideB.classList.remove('is-active');
        if (s7Box) s7Box.innerHTML = '<strong>Đang xem — Góc nhìn A:</strong> Giảng đường giúp đi sâu và đi chắc, nhưng không tự bảo đảm thành công nếu thiếu nỗ lực.';
        window.App.ThreeSceneManager.setS7Side('A');
      });
      sideB.addEventListener('click', () => {
        window.App.AudioAmbience.playClick();
        sideB.classList.add('is-active');
        sideA.classList.remove('is-active');
        if (s7Box) s7Box.innerHTML = '<strong>Đang xem — Góc nhìn B:</strong> Con đường ngoài đại học tôn trọng sự khác biệt, nhưng đòi hỏi bản lĩnh tự học và tự chịu trách nhiệm cao.';
        window.App.ThreeSceneManager.setS7Side('B');
      });
    }

    // Scene 08 Choice Reflection Builder
    document.querySelectorAll('.choice-options').forEach((groupEl) => {
      const groupName = groupEl.dataset.choiceGroup;
      const chips = groupEl.querySelectorAll('.choice-chip');
      chips.forEach((chip) => {
        chip.addEventListener('click', () => {
          window.App.AudioAmbience.playClick();
          chips.forEach((c) => c.classList.remove('is-selected'));
          chip.classList.add('is-selected');
          userProfile[groupName] = chip.dataset.val;
          updateChoiceCompass();
        });
      });
    });
    updateChoiceCompass();

    // Scene 09 Q&A cycler
    const qaBtn = document.getElementById('btn-s9-next-qa');
    const qaPromptEl = document.getElementById('s9-qa-prompt');
    if (qaBtn && qaPromptEl) {
      qaBtn.addEventListener('click', () => {
        window.App.AudioAmbience.playClick();
        qaIdx = (qaIdx + 1) % QA_PROMPTS.length;
        qaPromptEl.textContent = QA_PROMPTS[qaIdx];
      });
    }
  }

  return { init };
})();
