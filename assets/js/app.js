/* WireGuard Course — interactive shell + per-module quiz */
(function () {
  "use strict";

  const STORAGE_KEY = "wg-course-progress-v1";
  const data = window.COURSE_DATA;
  if (!data || !Array.isArray(data.modules)) {
    console.error("COURSE_DATA missing");
    return;
  }

  const modules = data.modules;
  let currentIndex = 0;
  let quizState = null;

  function loadProgress() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    } catch {
      return {};
    }
  }

  function saveProgress(p) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  }

  function getProgress() {
    const p = loadProgress();
    if (!p.quizzes) p.quizzes = {};
    if (!p.read) p.read = {};
    return p;
  }

  function markRead(id) {
    const p = getProgress();
    p.read[id] = true;
    saveProgress(p);
    updateGlobalProgress();
    renderNav();
  }

  function markQuiz(id, score, total) {
    const p = getProgress();
    const prev = p.quizzes[id];
    if (!prev || score >= prev.score) {
      p.quizzes[id] = { score, total, at: Date.now() };
      saveProgress(p);
    }
    updateGlobalProgress();
    renderNav();
  }

  function updateGlobalProgress() {
    const p = getProgress();
    const quizMods = modules.filter((m) => m.hasQuiz);
    let passed = 0;
    quizMods.forEach((m) => {
      const q = p.quizzes[m.id];
      if (q && q.score >= Math.ceil(q.total * 0.7)) passed += 1;
    });
    const el = document.getElementById("globalProgress");
    if (el) {
      el.textContent = `${passed}/${quizMods.length}`;
    }
  }

  function $(id) {
    return document.getElementById(id);
  }

  function renderNav() {
    const list = $("moduleNav");
    if (!list) return;
    const p = getProgress();
    list.innerHTML = "";

    function addSection(label) {
      const div = document.createElement("div");
      div.className = "sidebar-section";
      div.style.paddingTop = "12px";
      div.textContent = label;
      list.appendChild(div);
    }

    function addItem(m, idx) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.dataset.index = String(idx);
      const q = p.quizzes[m.id];
      const done =
        (m.hasQuiz && q && q.score >= Math.ceil((q.total || 6) * 0.7)) ||
        (!m.hasQuiz && p.read[m.id]);
      if (idx === currentIndex) btn.classList.add("active");
      if (done) btn.classList.add("done");

      const num = document.createElement("span");
      num.className = "num";
      num.textContent = done ? "✓" : m.id;

      const title = document.createElement("span");
      title.textContent = m.title;

      btn.appendChild(num);
      btn.appendChild(title);

      if (m.hasQuiz) {
        const badge = document.createElement("span");
        badge.className = "badge";
        badge.textContent = q ? `${q.score}/${q.total}` : "quiz";
        btn.appendChild(badge);
      }

      btn.addEventListener("click", () => {
        openModule(idx);
        closeMobileNav();
      });
      list.appendChild(btn);
    }

    modules.forEach((m, idx) => {
      if (m.id === "01") addSection("Модулі 1–12");
      if (m.id === "13") addSection("Практика");
      addItem(m, idx);
    });
  }

  function openModule(index, opts) {
    if (index < 0 || index >= modules.length) return;
    currentIndex = index;
    const m = modules[index];
    markRead(m.id);

    const header = $("moduleHeader");
    const body = $("lessonBody");
    const quizRoot = $("quizRoot");

    header.innerHTML = `
      <div class="meta">
        <span class="chip blue">Модуль ${m.id}</span>
        ${m.hasQuiz ? '<span class="chip yellow">6 питань quiz</span>' : '<span class="chip green">Практика</span>'}
        <span class="chip">WireGuard · macOS · MikroTik</span>
      </div>
      <h2>${escapeHtml(m.title)}</h2>
      <p>Теорія → практика → перевірка. Формат курсу: одна ідея → команда → висновок.</p>
    `;

    body.innerHTML = m.html || "<p>Немає вмісту.</p>";

    // footer nav
    const prevBtn = $("prevModule");
    const nextBtn = $("nextModule");
    prevBtn.disabled = index === 0;
    nextBtn.disabled = index === modules.length - 1;
    prevBtn.onclick = () => openModule(index - 1);
    nextBtn.onclick = () => openModule(index + 1);

    renderNav();
    initQuiz(m, quizRoot);

    if (!opts || !opts.keepScroll) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }

    // hash
    history.replaceState(null, "", `#module-${m.id}`);
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function initQuiz(module, root) {
    if (!root) return;
    if (!module.hasQuiz || !module.quiz || !module.quiz.length) {
      root.innerHTML = `
        <div class="no-quiz-note">
          У цьому розділі немає окремого quiz — використайте чеклісти в тексті як самоперевірку.
          Після лабораторних поверніться до модулів 1–12 і закрийте всі quiz.
        </div>
      `;
      quizState = null;
      return;
    }

    const questions = module.quiz;
    quizState = {
      moduleId: module.id,
      questions,
      index: 0,
      score: 0,
      answered: false,
      finished: false,
    };

    root.innerHTML = `
      <section class="quiz-section" aria-label="Quiz модуля">
        <div class="quiz-head">
          <div>
            <h3>Quiz · Модуль ${escapeHtml(module.id)}</h3>
            <p>Одна правильна відповідь. Після вибору з’явиться пояснення. 6 питань за методикою Creator_quiz.</p>
          </div>
          <div class="scorebox" aria-live="polite">
            <strong id="quizScore">0/${questions.length}</strong>
            <span>правильних</span>
          </div>
        </div>
        <div class="progress-wrap">
          <div class="progress-track" aria-hidden="true">
            <div class="progress-fill" id="quizProgress"></div>
          </div>
          <div class="counter" id="quizCounter">Питання 1 з ${questions.length}</div>
        </div>
        <div class="quiz-body" id="quizPanel">
          <div class="q-tag" id="qTag"></div>
          <h4 id="qText"></h4>
          <div class="options" id="qOptions" role="group" aria-label="Варіанти відповідей"></div>
          <div class="feedback" id="qFeedback"></div>
        </div>
        <div class="quiz-controls" id="quizControls">
          <button type="button" class="btn btn-text" id="quizRestart">Почати спочатку</button>
          <button type="button" class="btn btn-filled" id="quizNext" disabled>Наступне питання</button>
        </div>
        <div class="quiz-result" id="quizResult">
          <div class="ring" id="resultRing"><span id="resultPct">0%</span></div>
          <h3 id="resultTitle"></h3>
          <p id="resultText"></p>
          <button type="button" class="btn btn-filled" id="resultRestart">Повторити quiz</button>
        </div>
      </section>
    `;

    $("quizRestart").addEventListener("click", () => resetQuiz());
    $("resultRestart").addEventListener("click", () => resetQuiz());
    $("quizNext").addEventListener("click", () => onNext());

    renderQuestion();
  }

  function resetQuiz() {
    if (!quizState) return;
    quizState.index = 0;
    quizState.score = 0;
    quizState.answered = false;
    quizState.finished = false;
    $("quizPanel").style.display = "";
    $("quizControls").style.display = "";
    $("quizResult").classList.remove("visible");
    $("quizScore").textContent = `0/${quizState.questions.length}`;
    renderQuestion();
  }

  function renderQuestion() {
    const st = quizState;
    const q = st.questions[st.index];
    const total = st.questions.length;

    $("qTag").textContent = q.title || `Питання ${st.index + 1}`;
    $("qText").textContent = q.question;
    $("quizCounter").textContent = `Питання ${st.index + 1} з ${total}`;
    $("quizProgress").style.width = `${(st.index / total) * 100}%`;
    $("quizScore").textContent = `${st.score}/${total}`;

    const box = $("qOptions");
    box.innerHTML = "";
    st.answered = false;
    $("quizNext").disabled = true;
    $("quizNext").textContent =
      st.index === total - 1 ? "Показати результат" : "Наступне питання";

    const fb = $("qFeedback");
    fb.className = "feedback";
    fb.innerHTML = "";

    q.options.forEach((opt, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option";
      btn.textContent = opt;
      btn.setAttribute("aria-label", `Варіант ${i + 1}: ${opt}`);
      btn.addEventListener("click", () => selectAnswer(i));
      box.appendChild(btn);
    });
  }

  function selectAnswer(choice) {
    const st = quizState;
    if (!st || st.answered || st.finished) return;
    st.answered = true;
    const q = st.questions[st.index];
    const buttons = $("qOptions").querySelectorAll(".option");
    buttons.forEach((b, i) => {
      b.disabled = true;
      if (i === q.correct) b.classList.add("correct");
      if (i === choice && choice !== q.correct) b.classList.add("wrong");
    });

    const ok = choice === q.correct;
    if (ok) st.score += 1;

    const fb = $("qFeedback");
    fb.className = `feedback visible ${ok ? "ok" : "bad"}`;
    fb.innerHTML = `<strong>${ok ? "Правильно" : "Неправильно"}</strong>${escapeHtml(
      q.feedback || ""
    )}`;

    $("quizScore").textContent = `${st.score}/${st.questions.length}`;
    $("quizNext").disabled = false;
    $("quizProgress").style.width = `${((st.index + 1) / st.questions.length) * 100}%`;
  }

  function onNext() {
    const st = quizState;
    if (!st || !st.answered) return;
    if (st.index < st.questions.length - 1) {
      st.index += 1;
      renderQuestion();
      return;
    }
    showResult();
  }

  function showResult() {
    const st = quizState;
    st.finished = true;
    const total = st.questions.length;
    const score = st.score;
    const pct = Math.round((score / total) * 100);

    markQuiz(st.moduleId, score, total);

    $("quizPanel").style.display = "none";
    $("quizControls").style.display = "none";
    const res = $("quizResult");
    res.classList.add("visible");
    $("resultRing").style.setProperty("--pct", `${pct}%`);
    $("resultPct").textContent = `${pct}%`;

    let title, text;
    if (pct >= 90) {
      title = "Відмінний результат";
      text = "Ви впевнено володієте матеріалом модуля. Можна переходити далі.";
    } else if (pct >= 70) {
      title = "Добрий результат";
      text = "База є. Перегляньте feedback до помилок і закріпіть практику командами.";
    } else if (pct >= 50) {
      title = "Варто продовжити практику";
      text = "Повторіть теорію модуля, пройдіть практику ще раз і перездайте quiz.";
    } else {
      title = "Рекомендуємо повторити матеріал";
      text = "Пройдіть урок зверху вниз, виконайте команди в lab-середовищі й спробуйте quiz знову.";
    }
    $("resultTitle").textContent = title;
    $("resultText").textContent = `${score} з ${total} правильних. ${text}`;
  }

  function openMobileNav() {
    document.body.classList.add("nav-open");
  }
  function closeMobileNav() {
    document.body.classList.remove("nav-open");
  }

  function initLanding() {
    const grid = $("moduleCards");
    if (!grid) return;
    modules.forEach((m, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "card";
      btn.innerHTML = `
        <div class="n">${m.id}</div>
        <h3>${escapeHtml(m.title)}</h3>
        <p>${m.hasQuiz ? "Урок + quiz (6 питань)" : "Чеклісти та критерії"}</p>
      `;
      btn.addEventListener("click", () => {
        location.href = `course.html#module-${m.id}`;
      });
      grid.appendChild(btn);
      // silence unused
      void idx;
    });
  }

  function bootCourse() {
    const menuBtn = $("menuBtn");
    const overlay = $("sidebarOverlay");
    if (menuBtn) menuBtn.addEventListener("click", () => {
      if (document.body.classList.contains("nav-open")) closeMobileNav();
      else openMobileNav();
    });
    if (overlay) overlay.addEventListener("click", closeMobileNav);

    updateGlobalProgress();
    renderNav();

    let start = 0;
    const hash = location.hash || "";
    const m = hash.match(/module-(\d+)/);
    if (m) {
      const id = m[1].padStart(2, "0");
      const idx = modules.findIndex((x) => x.id === id);
      if (idx >= 0) start = idx;
    }
    openModule(start, { keepScroll: true });
  }

  document.addEventListener("DOMContentLoaded", () => {
    if (document.body.dataset.page === "landing") {
      initLanding();
      updateGlobalProgress();
    } else if (document.body.dataset.page === "course") {
      bootCourse();
    }
  });
})();
