'use strict';

window.App = window.App || {};

window.App.PresentationManager = (function () {
  let mode = 'exploration';
  let notesOpen = false;
  let timerSeconds = 0;
  let timerRunning = false;
  let timerInterval = null;

  // Authentic Grade 11 student spoken script (10-15 min) — rich talking points while slides stay crisp!
  const PRESENTER_NOTES = [
    {
      badge: 'SCENE 01 / 09 · MỞ ĐẦU',
      title: 'The Question — Ngã rẽ trước mắt lớp 11',
      pacing: '0:00 – 1:15 (1 phút 15 giây)',
      script: 'Em xin chào thầy cô và các bạn ạ. Tụi mình đang ngồi ở năm lớp 11 — nghe thì có vẻ còn xa, nhưng thật ra chỉ hơn một năm nữa thôi là cả lớp sẽ bước vào kỳ thi tốt nghiệp THPT. Dạo gần đây, chắc nhiều bạn cũng giống em: mở mạng xã hội thấy anh chị khoe giấy báo trúng tuyển, về nhà lại nghe họ hàng hỏi "Lớp 11 rồi định thi trường đại học nào?". Chính từ những băn khoăn rất thật ấy, em chọn làm bài thuyết trình này để cùng cả lớp đặt câu hỏi: Học đại học có phải là con đường duy nhất để kiến tạo tương lai hay không?',
      cue: 'Gợi ý: Đứng thẳng, nhìn quanh lớp, nhấn vào chữ "CON ĐƯỜNG DUY NHẤT" trên màn hình rồi bấm nút "Bắt đầu hành trình" (hoặc phím Space).'
    },
    {
      badge: 'SCENE 02 / 09 · ĐẶT VẤN ĐỀ',
      title: 'The Pressure — Những kỳ vọng quanh tụi mình',
      pacing: '1:15 – 2:30 (1 phút 15 giây)',
      script: 'Ở tuổi 17 của tụi mình, áp lực không chỉ đến từ điểm số mà còn từ những câu nói cứ lặp đi lặp lại xung quanh: "Không vào đại học thì làm gì?", "Phải có bằng cấp mới thành công", hay câu nặng lòng nhất là "Bố mẹ đã kỳ vọng rất nhiều". Mình hiểu bố mẹ thương con nên mới lo, nhưng đôi khi quá nhiều lời khuyên lại biến thành tiếng ồn khiến mình rối bời. [Nhấn "Gạt bỏ tạp âm kỳ vọng"] Nhưng nếu mình thử tạm gạt hết những tiếng ồn ấy sang một bên một chút... thì câu hỏi thật sự còn lại trong đầu mỗi người là: Đây là ước mơ của chính bạn, hay chỉ là kỳ vọng của người khác?',
      cue: 'Nhịp bấm nút: Nói hết câu "...tiếng ồn khiến mình rối bời." -> dừng 1 nhịp -> bấm "Gạt bỏ tạp âm kỳ vọng" đúng lúc nói "thử tạm gạt hết những tiếng ồn ấy sang một bên".'
    },
    {
      badge: 'SCENE 03 / 09 · SO SÁNH BỐI CẢNH',
      title: 'Two Different Lives — Tách & Hợp nhất 2 thế giới',
      pacing: '2:30 – 4:15 (1 phút 45 giây)',
      script: 'Hãy thử nhìn hai bức tranh rất quen trong cuộc sống quanh ta. Bên trái là World A: một bạn trẻ bước vào khuôn viên đại học, ngày ngày nghe giảng, đọc sách ở thư viện, làm bài nghiên cứu. Bên phải là World B: một bạn trẻ khác bước vào xưởng thực hành, học nghề cơ khí, thiết kế hoặc làm việc trực tiếp ngay sau cấp 3. Lúc tách riêng ra, nhiều người hay so sánh bên nào "oai" hơn. Nhưng khi mình bấm "Hợp nhất 2 thế giới", các bạn sẽ thấy cây cầu nối hai bên lại: xã hội vận hành được là nhờ cả người nghiên cứu lý thuyết lẫn người trực tiếp tạo ra sản phẩm. Vậy liệu có thể phán xét ngay ai chắc chắn có tương lai tốt hơn ai không?',
      cue: 'Thao tác: Click World A -> click World B -> bấm nút "Hợp nhất 2 thế giới" để hiện cây cầu 3D nối liền hai mô hình.'
    },
    {
      badge: 'SCENE 04 / 09 · GIÁ TRỊ ĐẠI HỌC',
      title: 'The Value of University — Nhìn nhận công bằng',
      pacing: '4:15 – 6:00 (1 phút 45 giây)',
      script: 'Tới đây có thể có bạn nghĩ: "Vậy tụi mình có nên bỏ đại học không?". Câu trả lời của em là KHÔNG HỀ. Bảo đại học không phải con đường duy nhất không có nghĩa là phủ nhận đại học. Đại học có bốn giá trị cực kỳ rõ rệt: Thứ nhất là kiến thức chuyên sâu — thử tưởng tượng một bác sĩ phẫu thuật hay kỹ sư xây cầu nếu không được đào tạo bài bản thì không ai dám giao sinh mạng hay công trình cho họ. Thứ hai là rèn tư duy phản biện, biết tự tìm tòi. Thứ ba là mở rộng cơ hội nghề nghiệp, thực tập và học bổng. Thứ tư là môi trường để tụi mình trưởng thành, kết bạn và tự lập.',
      cue: 'Thao tác: Lần lượt nhấn qua 4 ô 01 → 04 để đổi hình minh họa riêng và xoay camera thư viện 3D.'
    },
    {
      badge: 'SCENE 05 / 09 · MỞ RỘNG TẦM NHÌN',
      title: 'Beyond University — Bốn ngã rẽ ngoài giảng đường',
      pacing: '6:00 – 8:45 (2 phút 45 giây)',
      script: 'Nhưng nếu một bạn học sinh lớp 11 nhận ra thế mạnh của mình không nằm ở việc ngồi nghiên cứu hàn lâm 4–5 năm, thì sao? Ngoài đại học còn 4 hướng đi rất rõ ràng mà các bạn có thể thấy trên 4 hòn đảo 3D Isometric: Một là Giáo dục nghề nghiệp — học nghề kỹ thuật, ẩm thực, điều dưỡng, cơ khí chính xác với thời gian ngắn và tay nghề vững. Hai là Tự học và đào tạo chuyên môn — như thiết kế, lập trình, dựng phim, nơi người ta đánh giá bằng sản phẩm thật. Ba là Khởi nghiệp kinh doanh từ quy mô nhỏ. Bốn là Đi làm sớm để tích lũy kinh nghiệm. Tuy nhiên, em cũng muốn nói thật: không có con đường nào "dễ" hơn đại học cả — mỗi nhánh đều có ưu điểm và thử thách riêng rất khắc nghiệt.',
      cue: 'Thao tác: Trọng tâm bài nói — bấm từng Nhánh 01 → 04 để camera Isometric bay giữa 4 đảo 3D và phân tích cả Ưu điểm lẫn Thách thức.'
    },
    {
      badge: 'SCENE 06 / 09 · THƯỚC ĐO THÀNH CÔNG',
      title: 'What Defines Success? — 4 trụ cột quyết định',
      pacing: '8:45 – 10:15 (1 phút 30 giây)',
      script: 'Vậy cuối cùng, điều gì mới quyết định tương lai của tụi mình? Theo em, không phải tờ giấy báo trúng tuyển hay tấm bằng treo trên tường, mà là bốn yếu tố luôn xoay quanh bản thân mình: Năng lực giải quyết việc thật; Sự phù hợp giữa sở trường cá nhân với nghề nghiệp; Tinh thần học hỏi suốt đời vì thế giới thay đổi từng ngày; và cuối cùng là Sự kiên trì — bởi dù học đại học hay học nghề, năm đầu tiên bước vào đời lúc nào cũng đầy bỡ ngỡ và vấp ngã.',
      cue: 'Thao tác: Click qua từng khối trụ cột (Năng lực, Sự phù hợp, Tinh thần học hỏi, Sự kiên trì) để chiếu sáng mô hình 3D tương ứng.'
    },
    {
      badge: 'SCENE 07 / 09 · PHẢN BIỆN HAI CHIỀU',
      title: 'The Debate — Đối thoại công bằng',
      pacing: '10:15 – 12:00 (1 phút 45 giây)',
      script: 'Để bài nghị luận không bị phiến diện, tụi mình cùng đặt hai luồng ý kiến lên bàn cân. Góc nhìn A nói: đại học rất cần thiết để đi chắc và đi sâu. Điều đó đúng, nhưng phản biện lại là: nếu vào đại học chỉ để cho có bằng, học đối phó thì ra trường vẫn chật vật như thường. Góc nhìn B nói: không học đại học vẫn thành công được. Điều đó cũng có cơ sở thực tế, nhưng phản biện lại là: rời ghế phổ thông mà không học đại học thì kỷ luật tự học phải cao gấp đôi nếu không muốn bị tụt lại. Từ đó, em rút ra kết luận: Đại học có giá trị quan trọng, nhưng không thể là thước đo duy nhất để đánh giá một con người.',
      cue: 'Thao tác: Nhấn Góc nhìn A, rồi Góc nhìn B để chiếc cân 3D nghiêng sang từng phía trước khi đọc câu kết luận chung.'
    },
    {
      badge: 'SCENE 08 / 09 · TRẢI NGHIỆM CÁ NHÂN',
      title: 'Your Choice — Hiểu mình trước năm lớp 12',
      pacing: '12:00 – 13:30 (1 phút 30 giây)',
      script: 'Phần này em muốn mời một bạn trong lớp thử bấm chọn 4 yếu tố: sở thích, năng lực, điều kiện gia đình và mục tiêu của riêng bạn ấy. Mọi người thấy đấy, website không hề phán xét là "bạn phải thi đại học" hay "bạn nên đi học nghề", mà chỉ gợi mở những câu hỏi để chính tụi mình tự đối thoại với bản thân ngay từ năm lớp 11 này. Bởi điều quan trọng nhất là hiểu mình và dám chịu trách nhiệm với lựa chọn của chính mình.',
      cue: 'Thao tác: Mời 1 bạn cùng lớp chọn thử 4 ô bên trái để xoay kim la bàn 3D và đọc câu hỏi gợi mở bên phải.'
    },
    {
      badge: 'SCENE 09 / 09 · KẾT LUẬN & GIAO LƯU',
      title: 'The Final Message — Hành trang trên mọi con đường',
      pacing: '13:30 – 14:45 (1 phút 15 giây)',
      script: 'Khép lại phần trình bày hôm nay, dù năm sau tụi mình chọn giảng đường đại học, chọn trường nghề, hay chọn một lối đi sáng tạo khác, em mong cả lớp sẽ luôn nhớ: "Đại học không phải con đường duy nhất để kiến tạo tương lai, nhưng học tập và nỗ lực không ngừng là hành trang không thể thiếu trên mọi con đường." Em xin cảm ơn thầy cô và các bạn đã lắng nghe, rất mong nhận được góp ý và chia sẻ từ mọi người ạ!',
      cue: 'Thao tác: Nếu còn thời gian, bấm "Đổi câu hỏi giao lưu" để mời thầy cô và các bạn cùng trao đổi nhanh.'
    }
  ];

  function setMode(newMode) {
    mode = newMode;
    const isPresentation = mode === 'presentation';
    document.body.classList.toggle('mode-presentation', isPresentation);
    document.body.classList.toggle('mode-exploration', !isPresentation);

    const exploreBtn = document.getElementById('btn-mode-explore');
    const presentBtn = document.getElementById('btn-mode-present');
    if (exploreBtn) exploreBtn.classList.toggle('is-active', !isPresentation);
    if (presentBtn) presentBtn.classList.toggle('is-active', isPresentation);

    if (window.App.NavigationManager) {
      window.App.NavigationManager.setPresentationLock(isPresentation);
    }
  }

  function toggleFullscreen() {
    const icon = document.getElementById('fullscreen-icon');
    if (!document.fullscreenElement) {
      const target = document.documentElement;
      if (target.requestFullscreen) target.requestFullscreen().catch(() => {});
      if (icon) icon.setAttribute('data-lucide', 'minimize-2');
    } else {
      if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
      if (icon) icon.setAttribute('data-lucide', 'maximize-2');
    }
    if (typeof lucide !== 'undefined') lucide.createIcons();
  }

  function toggleNotes(forceState) {
    notesOpen = typeof forceState === 'boolean' ? forceState : !notesOpen;
    const drawer = document.getElementById('notes-drawer');
    const btn = document.getElementById('btn-notes-toggle');
    if (drawer) drawer.classList.toggle('is-open', notesOpen);
    if (btn) {
      btn.classList.toggle('is-active', notesOpen);
      btn.setAttribute('aria-expanded', String(notesOpen));
    }
  }

  function updateNotes(sceneIndex) {
    const note = PRESENTER_NOTES[sceneIndex] || PRESENTER_NOTES[0];
    const badge = document.getElementById('notes-scene-badge');
    const title = document.getElementById('notes-scene-title');
    const pacing = document.getElementById('notes-pacing-cue');
    const script = document.getElementById('notes-script-content');
    const cue = document.getElementById('notes-interaction-cue');

    if (badge) badge.textContent = note.badge;
    if (title) title.textContent = note.title;
    if (pacing) pacing.textContent = note.pacing;
    if (script) script.textContent = note.script;
    if (cue) cue.textContent = note.cue;
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function toggleTimer() {
    const btn = document.getElementById('btn-timer-toggle');
    const val = document.getElementById('presenter-timer');
    timerRunning = !timerRunning;

    if (timerRunning) {
      if (btn) btn.textContent = 'Tạm dừng';
      timerInterval = setInterval(() => {
        timerSeconds += 1;
        if (val) val.textContent = formatTime(timerSeconds);
      }, 1000);
    } else {
      if (btn) btn.textContent = 'Tiếp tục';
      clearInterval(timerInterval);
    }
  }

  function resetTimer() {
    clearInterval(timerInterval);
    timerRunning = false;
    timerSeconds = 0;
    const btn = document.getElementById('btn-timer-toggle');
    const val = document.getElementById('presenter-timer');
    if (btn) btn.textContent = 'Bắt đầu';
    if (val) val.textContent = '00:00';
  }

  function init() {
    const exploreBtn = document.getElementById('btn-mode-explore');
    const presentBtn = document.getElementById('btn-mode-present');
    const fsBtn = document.getElementById('btn-fullscreen');
    const notesBtn = document.getElementById('btn-notes-toggle');
    const notesClose = document.getElementById('btn-notes-close');
    const timerToggle = document.getElementById('btn-timer-toggle');
    const timerReset = document.getElementById('btn-timer-reset');

    if (exploreBtn) exploreBtn.addEventListener('click', () => setMode('exploration'));
    if (presentBtn) presentBtn.addEventListener('click', () => {
      setMode('presentation');
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    });
    if (fsBtn) fsBtn.addEventListener('click', toggleFullscreen);
    if (notesBtn) notesBtn.addEventListener('click', () => toggleNotes());
    if (notesClose) notesClose.addEventListener('click', () => toggleNotes(false));
    if (timerToggle) timerToggle.addEventListener('click', toggleTimer);
    if (timerReset) timerReset.addEventListener('click', resetTimer);

    updateNotes(0);
  }

  return {
    init,
    setMode,
    toggleFullscreen,
    toggleNotes,
    updateNotes
  };
})();
