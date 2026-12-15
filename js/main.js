/* SEUMIM 메인페이지 */
(() => {
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (t) => 1 - Math.pow(1 - t, 3);

  /* ---------- 단위 (스크롤바 제외)
     uf : 배경용, 화면 폭 / 1920
     u  : 요소용, uf × --k (css :root 의 --k 로 안쪽 요소 크기 조절) ---------- */
  let u = 1;
  let uf = 1;
  const K = parseFloat(getComputedStyle(root).getPropertyValue('--k')) || 1;
  const setUnit = () => {
    uf = root.clientWidth / 1920;
    u = uf * K;
    root.style.setProperty('--uf', uf + 'px');
    root.style.setProperty('--u', u + 'px');
  };
  setUnit();

  /* USER TEST 배치 : 상단바(80) 아래 남는 높이가 모자라면
     ① 제목-카드 간격(56→28) ② 위아래 여백(30→8) ③ 머리(라벨+제목) 크기(1→0.75, 그 이하로는 안 줄임)
     ④ 그래도 모자랄 때만 카드를 살짝 줄임 */
  const fitTrial = () => {
    const head = document.querySelector('.trial__head');
    const cardsBox = document.querySelector('.trial__cards');
    if (!head || !cardsBox || reduce) return;
    const vh = window.innerHeight;
    const GNB = 56 * u, CARDS = 700 * uf, HEAD = 234 * u; // 카드는 화면 가득(uf)
    let gap = 56 * u, margin = 30 * u, scale = 1;
    let over = GNB + margin * 2 + HEAD + gap + CARDS - vh; // 넘치는 높이
    const take = (cur, min) => { const d = Math.min(Math.max(over, 0), cur - min); over -= d; return cur - d; };
    gap = take(gap, 28 * u);
    if (over > 0) { const m = take(margin * 2, 16 * u); margin = m / 2; }
    if (over > 0) { scale = Math.max(0.75, (HEAD - over) / HEAD); over -= HEAD * (1 - scale); }
    const cardScale = over > 0 ? (CARDS - over) / CARDS : 1;
    const used = HEAD * scale + gap + CARDS * cardScale;
    const top = GNB + Math.max(margin, (vh - GNB - used) / 2);
    head.style.top = top + 'px';
    head.style.scale = String(scale);
    cardsBox.style.top = top + HEAD * scale + gap + 'px';
    cardsBox.style.scale = String(cardScale);
  };
  fitTrial();

  /* ---------- 상단바 ---------- */
  const gnb = document.getElementById('gnb');
  const hero = document.querySelector('.hero');
  /* 히어로 텍스트 : 폰트와 배경 이미지가 준비된 뒤 등장 (늦어져도 1.5초 뒤엔 시작) */
  if (hero) {
    let ready = false;
    const start = () => { if (ready) return; ready = true; requestAnimationFrame(() => hero.classList.add('is-ready')); };
    const heroImg = hero.querySelector('.hero__bg img');
    const imgLoaded = !heroImg || heroImg.complete ? Promise.resolve() : new Promise((r) => { heroImg.addEventListener('load', r); heroImg.addEventListener('error', r); });
    Promise.all([document.fonts ? document.fonts.ready : null, imgLoaded]).then(start);
    setTimeout(start, 1500);
  }
  document.querySelectorAll('[data-scroll-top]').forEach((a) =>
    a.addEventListener('click', (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    })
  );
  // 아직 연결 안 된 링크는 맨 위로 튀지 않게
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (a && a.getAttribute('href') === '#' && !a.hasAttribute('data-scroll-top')) e.preventDefault();
  });

  /* ---------- 스크롤 등장 ---------- */
  // 같은 묶음 안의 data-reveal 은 순서대로 조금씩 늦게
  document.querySelectorAll('.journey__list li[data-reveal]').forEach((el, i) => el.style.setProperty('--delay', i * 0.2 + 's'));
  document.querySelectorAll('.product[data-reveal]').forEach((el, i) => el.style.setProperty('--delay', i * 0.2 + 's'));
  document.querySelectorAll('[data-text-reveal]').forEach((sec) =>
    sec.querySelectorAll('.reveal-line > span').forEach((s, i) => s.style.setProperty('--delay', 0.15 + i * 0.2 + 's'))
  );

  const revealTargets = document.querySelectorAll('[data-reveal], [data-diag], [data-text-reveal], .recommend__body');
  // 지치는 순간 칸 : 버튼 자체는 크기가 없어서 안의 사진·영문 제목이 보일 때 버튼에 is-visible 을 붙임
  const momentParts = document.querySelectorAll('.moment__img, .moment__en');
  if (reduce || !('IntersectionObserver' in window)) {
    revealTargets.forEach((el) => el.classList.add('is-visible'));
    momentParts.forEach((el) => el.closest('.moment').classList.add('is-visible'));
  } else {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((en) => {
        if (!en.isIntersecting) return;
        (en.target.closest('.moment') || en.target).classList.add('is-visible');
        io.unobserve(en.target);
      }),
      { rootMargin: '0px 0px -20% 0px', threshold: 0 }
    );
    revealTargets.forEach((el) => io.observe(el));
    momentParts.forEach((el) => io.observe(el));
  }

  /* 고정 섹션 진행도 : 섹션 윗변이 화면 위에 닿을 때 0, 고정이 풀릴 때 1 */
  const progressOf = (sec) => {
    const r = sec.getBoundingClientRect();
    const pad = parseFloat(getComputedStyle(sec).paddingBottom) || 0; // 아래 여백은 진행도에서 제외
    const run = r.height - pad - window.innerHeight;
    return run > 0 ? clamp(-r.top / run) : 1;
  };

  /* ---------- 0.1MM ELASTIC COREWEAR : 대각선 마스크 리빌 — 첫 카드는 왼쪽 아래에서, 두 번째 카드는 오른쪽 아래에서 열리며 덮음 ---------- */
  const diagstack = document.getElementById('diagstack');
  const diagCards = diagstack ? [...diagstack.querySelectorAll('.diag')] : [];
  const updateDiag = (p) => {
    if (!diagstack || reduce) return;
    const smooth = (x) => x * x * (3 - 2 * x); // 천천히 시작해 천천히 끝남
    // 0~35% : 첫 카드 마스크가 열림 / 35~50% : 잠시 머묾 / 50~95% : 두 번째 카드 마스크가 열리며 덮음
    const a = smooth(clamp(p / 0.35));
    const t = smooth(clamp((p - 0.5) / 0.45));
    diagCards[0].style.setProperty('--a', a.toFixed(4));
    diagCards[0].style.setProperty('--d', t.toFixed(4));
    diagCards[1].style.setProperty('--t', t.toFixed(4));
  };

  /* ---------- 04 Daily Relief : 작은 이미지가 올라오며 화면을 채움 ---------- */
  const relief = document.getElementById('relief');
  const reliefMedia = relief && relief.querySelector('.relief__media');
  const reliefHead = relief && relief.querySelector('.relief__head');
  const updateRelief = (p) => {
    if (!relief || reduce) return;
    const vw = root.clientWidth;
    const vh = window.innerHeight;
    // 시작 상자 : 디자인 이미지 크기(1130×1412), 제목 아래(531)에 멈췄다가 화면 가득
    const boxW = 1130 * u;
    const boxH = 1412 * u;
    const restTop = Math.min(531 * u, vh * 0.55);
    // 천천히 시작해 천천히 끝나는 곡선 (시작 속도 0 → 갑자기 커지는 느낌 없음)
    const smooth = (t) => t * t * (3 - 2 * t);
    const rise = smooth(clamp(p / 0.3)); // 0~.3 : 아래에서 올라옴
    const grow = smooth(clamp((p - 0.18) / 0.62)); // .18~.8 : 올라오는 끝부분과 겹쳐 서서히 화면 가득
    const lerp = (a, b, t) => a + (b - a) * t;
    const s = reliefMedia.style;
    s.left = lerp((vw - boxW) / 2, 0, grow) + 'px';
    s.top = lerp(vh + (restTop - vh) * rise, 0, grow) + 'px';
    s.width = lerp(boxW, vw, grow) + 'px';
    s.height = lerp(boxH, vh, grow) + 'px';
    reliefHead.style.opacity = String(1 - smooth(clamp((p - 0.25) / 0.4)));
    // 문구(이미지 상자 안)는 이미지가 올라오는 동안 함께 서서히 나타나, 화면이 다 차기 전에 또렷해짐
    relief.style.setProperty('--cap', String(smooth(clamp((p - 0.12) / 0.4))));
  };

  /* ---------- USER TEST : 카드가 하나씩 위에 덮으며 쌓임 ---------- */
  const trial = document.getElementById('trial');
  const cards = trial ? [...trial.querySelectorAll('.tcard')] : [];
  const updateTrial = (p) => {
    if (!trial || reduce) return;
    const seg = 1 / cards.length;
    // 카드마다 구간의 80% 동안 천천히 들어옴 (작을수록 빠름)
    const ts = cards.map((_, i) => ease(clamp((p - i * seg * 0.9) / (seg * 0.8))));
    cards.forEach((card, i) => {
      card.style.setProperty('--t', ts[i].toFixed(4));
      card.style.setProperty('--d', (ts[i + 1] || 0).toFixed(4));
      card.classList.toggle('is-on', ts[i] > 0);
    });
  };

  /* ---------- STEP 01 사진 : 화면을 지나는 동안 1.08 → 1 로 천천히 물러남 ---------- */
  const stepPhoto = document.querySelector('.step1__photo');
  const photoProgress = (el) => {
    const r = el.getBoundingClientRect();
    return clamp((window.innerHeight - r.top) / (window.innerHeight + r.height));
  };
  const updatePhoto = (p) => {
    if (reduce) return;
    stepPhoto.style.setProperty('--z', (1.08 - 0.08 * p).toFixed(4));
  };

  /* ---------- 스크롤 루프 ----------
     고정 섹션 진행도는 스크롤을 바로 따라가지 않고 살짝 늦게 따라감 (FOLLOW : 프레임당 따라가는 비율, 작을수록 더 늦음) */
  const FOLLOW = 0.14;
  const cur = { diag: 0, relief: 0, trial: 0, photo: 0 };
  let ticking = false;
  let first = true;
  const frame = () => {
    ticking = false;
    gnb.classList.toggle('is-scrolled', window.scrollY > hero.offsetHeight - 80 * u); // 기준은 원래 높이(80) 고정 : 얇아지며 깜빡이지 않게
    let moving = false;
    [['diag', diagstack, updateDiag], ['relief', relief, updateRelief], ['trial', trial, updateTrial], ['photo', stepPhoto, updatePhoto, photoProgress]].forEach(([key, sec, update, progress = progressOf]) => {
      if (!sec) return;
      const target = progress(sec);
      const diff = target - cur[key];
      cur[key] = first || Math.abs(diff) < 0.0005 ? target : cur[key] + diff * FOLLOW;
      if (cur[key] !== target) moving = true;
      update(cur[key]);
    });
    first = false;
    if (moving) onScroll();
  };
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(frame);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => { setUnit(); fitTrial(); onScroll(); });
  onScroll();

  /* ---------- 3대 시그니처 : 제품 클릭 → 상세페이지 (data-href 비어 있으면 이동 안 함) ---------- */
  document.querySelectorAll('.product[data-href]').forEach((card) => {
    const href = card.dataset.href.trim();
    const link = card.querySelector('.product__link');
    if (href) link.setAttribute('href', href);
    card.querySelectorAll('.product__img, .product__panel').forEach((el) =>
      el.addEventListener('click', () => { if (href) window.location.href = href; })
    );
  });

  /* ---------- STEP 01 : 지치는 순간 고르면 위쪽 이미지·추천 조합 교체 ---------- */
  // monitor 만 디자인 문구, 나머지 3개는 임시 문구
  const MOMENTS = {
    monitor: {
      for: '모니터 근무 직장인 추천 조합 2종',
      set: '0.1mm 심리스 넥 & 숄더 밴드 + 척추 정렬 조끼',
      desc: '키보드 타건 시 발생하는 전방 두부 쏠림 하중을 승모근 뒤쪽으로 빠르게 분산',
    },
    driving: {
      for: '장거리 운전·출장 추천 조합 2종',
      set: '에어셀 벨트 + 척추 정렬 조끼',
      desc: '운전석에서 뒤로 말리는 골반을 세워 요추 곡선과 좌우 균형을 지켜줍니다',
    },
    standing: {
      for: '오래 서 있는 날 추천 조합 2종',
      set: '척추 정렬 조끼 + 에어셀 벨트',
      desc: '한쪽 다리로 쏠리는 체중을 골반 중심으로 되돌려 허리와 하체의 피로를 덜어줍니다',
    },
    precision: {
      for: '정밀 작업자 추천 조합 2종',
      set: '0.1mm 심리스 넥 & 숄더 밴드 + 척추 정렬 조끼',
      desc: '손끝에 집중할수록 앞으로 쏠리는 어깨와 목을 뒤로 받쳐 손목·승모근 부담을 줄입니다',
    },
  };
  const step1 = document.getElementById('step1');
  const view = document.getElementById('momentView');
  const photos = view ? [...view.querySelectorAll('[data-moment]')] : [];
  const body = view && view.querySelector('.recommend__body');
  const buttons = [...document.querySelectorAll('[data-select]')];
  let current = 'monitor';
  let swapTimer;

  /* 아래 '지치는 순간' 칸에 들어갈 내용 (장면이 서로 자리를 바꾸므로 4개 모두 필요)
     칸마다 줄 나눔이 달라서 문장을 2줄·3줄 두 벌로 둠. monitor 칸 문구는 디자인에 없어 임시 */
  const CARDS = {
    monitor: {
      img: 'images/moment-monitor.png',
      en: ['Long Hours', 'at the Monitor'],
      desc2: ['모니터 앞에 오래 앉아 있다 보면,', '어느새 목이 앞으로 빠지고 어깨가 뭉치는 순간'],
      desc3: ['모니터 앞에 오래 앉아 있다 보면,', '어느새 목이 앞으로 빠지고', '어깨가 단단하게 뭉치는 순간'],
      tags: '거북목 · 승모근 긴장 · 라운드 숄더',
    },
    driving: {
      img: 'images/moment-driving.png',
      en: ['Long-Distance', 'Driving'],
      desc2: ['장시간 운전과 출장으로 허리가 뻐근해지고', '나도 모르게 다리를 꼬게 되는 순간'],
      desc3: ['장시간 운전과 출장으로', '허리가 뻐근해지고 나도 모르게', '다리를 꼬게 되는 순간'],
      tags: '골반 불균형 · 요추 굴곡 · 자세 비대칭',
    },
    standing: {
      img: 'images/moment-standing.png',
      en: ['Standing', 'for a long time'],
      desc2: ['오래 서 있거나 이동이 많은 날, 허리와 골반이 뻐근하고', '몸의 균형이 흐트러짐을 느끼는 순간'],
      desc3: ['오래 서 있거나 이동이 많은 날,', '허리와 골반이 뻐근하고', '몸의 균형이 흐트러짐을 느끼는 순간'],
      tags: '허리 통증 · 골반 불균형 · 하체 피로',
    },
    precision: {
      img: 'images/moment-precision.png',
      en: ['Precision', 'Work'],
      desc2: ['손끝에 집중해 작업을 이어가다,', '어느새 손목과 어깨가 무겁게 느껴지는 순간'],
      desc3: ['손끝에 집중해 작업을 이어가다,', '어느새 손목과 어깨가', '무겁게 느껴지는 순간'],
      tags: '손목 과부하 · 승모근 긴장 · 경추 부담',
    },
  };
  // 칸 모양 : 왼쪽 위(운전 자리) = 영문 2줄 · 설명 자동 줄바꿈 / 가운데(서있기 자리) = 영문 2줄 · 설명 3줄 / 아래(정밀 자리) = 영문 1줄 · 설명 2줄
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const fillSlot = (btn, key) => {
    const c = CARDS[key];
    const slot = btn.classList.contains('moment--driving') ? 'wrap' : btn.classList.contains('moment--standing') ? 'three' : 'two';
    btn.dataset.select = key;
    btn.querySelector('.moment__img img').src = c.img;
    btn.querySelector('.moment__en').innerHTML = slot === 'two' ? esc(c.en.join(' ')) : c.en.map(esc).join('<br />');
    btn.querySelector('.moment__desc').innerHTML =
      slot === 'wrap' ? esc(c.desc2.join(' ')) : (slot === 'three' ? c.desc3 : c.desc2).map(esc).join('<br />');
    btn.querySelector('.moment__tags').textContent = c.tags;
  };

  // 위쪽 큰 이미지 · 추천 조합 교체
  const showTop = (key) => {
    const data = MOMENTS[key];
    body.classList.add('is-visible');
    photos.forEach((img) => img.classList.toggle('is-active', img.dataset.moment === key));
    const fill = () => body.querySelectorAll('[data-field]').forEach((el) => { el.textContent = data[el.dataset.field]; });
    clearTimeout(swapTimer);
    if (reduce) { fill(); return; }
    body.classList.add('is-changing');
    swapTimer = setTimeout(() => { fill(); body.classList.remove('is-changing'); }, 350);
  };

  // 위쪽으로 스크롤한 뒤, 도착하면 done 실행 (중간에 멈춰도 1.5초 뒤엔 실행)
  let arriveId = 0;
  const scrollToView = (done) => {
    const id = ++arriveId; // 이동 중에 다른 장면을 고르면 이전 것은 취소
    const y = window.scrollY;
    // 추천 카드 아랫변을 화면 아래에 맞춰 사진과 추천 문구가 함께 보이게. 화면이 더 높으면 섹션 맨 위
    const top = Math.round(Math.max(step1.getBoundingClientRect().top + y, view.getBoundingClientRect().bottom + y - window.innerHeight));
    window.scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
    if (reduce) { done(); return; }
    const started = performance.now();
    const check = () => {
      if (id !== arriveId) return;
      if (Math.abs(window.scrollY - top) < 2 || performance.now() - started > 1500) done();
      else requestAnimationFrame(check);
    };
    requestAnimationFrame(check);
  };

  // 클릭한 장면은 위로 올라가고, 위에 있던 장면이 클릭한 칸으로 들어옴
  const selectMoment = (btn) => {
    const key = btn.dataset.select;
    if (!MOMENTS[key] || key === current) return;
    const prev = current;
    current = key;
    scrollToView(() => showTop(key));
    if (reduce) { fillSlot(btn, prev); return; }
    btn.classList.add('is-swapping');
    setTimeout(() => { fillSlot(btn, prev); btn.classList.remove('is-swapping'); }, 450);
  };
  buttons.forEach((b) => b.addEventListener('click', () => selectMoment(b)));

  /* ---------- FAQ : 한 번에 하나만 열림 ---------- */
  const items = [...document.querySelectorAll('.faq__item')];
  const setItem = (item, open) => {
    item.classList.toggle('is-open', open);
    const q = item.querySelector('.faq__q');
    q.setAttribute('aria-expanded', String(open));
    q.querySelector('span').textContent = open ? '↑' : '↓';
  };
  items.forEach((item) => {
    setItem(item, item.classList.contains('is-open'));
    item.querySelector('.faq__q').addEventListener('click', () => {
      const willOpen = !item.classList.contains('is-open');
      items.forEach((other) => setItem(other, other === item && willOpen));
    });
  });
})();
