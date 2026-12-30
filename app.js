const SUBJECTS = [
  { id: "english_language", name: "English Language", isLangLit: true },
  { id: "english_literature", name: "English Literature", isLangLit: true },
  { id: "physics", name: "Physics", isLangLit: false },
  { id: "chemistry", name: "Chemistry", isLangLit: false },
  { id: "maths", name: "Maths", isLangLit: false },
  { id: "computer_science", name: "Computer Science", isLangLit: false }
];

let allTestsData = {};
let allResourcesData = {};

let currentSubject = null;
let currentTestIndex = 0;
let currentTestQuestions = [];
let userAnswers = {};
let currentQuestionIdx = 0;
let timerInterval = null;
let remainingSeconds = 3600;

async function initPortal() {
  try {
    const [testsRes, resRes] = await Promise.all([
      fetch("tests.json"),
      fetch("resources.json")
    ]);
    allTestsData = await testsRes.json();
    allResourcesData = await resRes.json();
  } catch (err) {
    console.error("Failed to load JSON data:", err);
  }
  renderSubjects();
}

function showView(viewId) {
  document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
  document.getElementById(viewId).classList.add("active");
  const homeBtn = document.getElementById("home-btn");
  homeBtn.classList.toggle("hidden", viewId === "view-home");
  window.scrollTo(0, 0);
}

function goHome() {
  stopTimer();
  showView("view-home");
}

function openSubjects() {
  stopTimer();
  showView("view-subjects");
}

function renderSubjects() {
  const grid = document.getElementById("subjects-grid");
  grid.innerHTML = "";
  SUBJECTS.forEach(subj => {
    const box = document.createElement("div");
    box.className = "rect-box";
    box.innerHTML = `
      <div class="card-title">${subj.name}</div>
      <div class="card-actions">
        <button class="primary-btn" onclick="openTests('${subj.id}')">Mock Tests</button>
        <button class="secondary-btn" onclick="openResources('${subj.id}')">Download Resources</button>
      </div>
    `;
    grid.appendChild(box);
  });
}

function openTests(subjectId) {
  currentSubject = SUBJECTS.find(s => s.id === subjectId);
  document.getElementById("tests-subject-title").textContent = `${currentSubject.name} – Mock Tests`;
  document.getElementById("tests-subject-subtitle").textContent = currentSubject.isLangLit
    ? "20 MCQs • No time limit"
    : "30 MCQs • 60 Minutes";

  const grid = document.getElementById("tests-grid");
  grid.innerHTML = "";

  const subjectTests = allTestsData[subjectId] || [];

  for (let i = 0; i < 20; i++) {
    const testBlock = subjectTests[i];
    const isAvailable =
      testBlock &&
      Array.isArray(testBlock.questions) &&
      testBlock.questions.length > 0;

    const card = document.createElement("div");
    card.className = `rect-box test-card ${isAvailable ? "available" : "unavailable"}`;
    const title = (testBlock && testBlock.title) ? testBlock.title : `Mock Test ${i + 1}`;

    card.innerHTML = `
      <div class="card-title">${title}</div>
      <span class="status-pill ${isAvailable ? "status-available" : "status-unavailable"}">
        ${isAvailable ? "Available" : "Not available yet"}
      </span>
    `;

    if (isAvailable) {
      card.onclick = () => openInstructions(i, testBlock);
    }
    grid.appendChild(card);
  }

  showView("view-tests");
}

function openResources(subjectId) {
  currentSubject = SUBJECTS.find(s => s.id === subjectId);
  document.getElementById("resources-subject-title").textContent = `${currentSubject.name} – Resources`;

  const grid = document.getElementById("resources-grid");
  grid.innerHTML = "";

  const items = allResourcesData[subjectId] || [];

  if (items.length === 0) {
    grid.innerHTML = `<div class="rect-box"><p class="muted">No resources uploaded for ${currentSubject.name} yet.</p></div>`;
  } else {
    items.forEach(item => {
      const card = document.createElement("div");
      card.className = "rect-box";
      card.innerHTML = `
        <div class="card-title">${item.name}</div>
        <a href="${item.file}" download class="download-btn">Download</a>
      `;
      grid.appendChild(card);
    });
  }

  showView("view-resources");
}

function openInstructions(index, testBlock) {
  currentTestIndex = index;
  currentTestQuestions = testBlock.questions;
  document.getElementById("inst-title").textContent =
    `${currentSubject.name} – ${testBlock.title || `Mock Test ${index + 1}`}`;

  const list = document.getElementById("inst-list");
  if (currentSubject.isLangLit) {
    list.innerHTML = `
      <li>• Attend 20 MCQs</li>
      <li>• No time limit</li>
      <li>• Score will be shown at last</li>
      <li>• Total marks : 20</li>
      <li>• +1 for each right attempt</li>
      <li>• 0 for wrong / unattempted</li>
    `;
  } else {
    list.innerHTML = `
      <li>• Attend 30 MCQs in 60 min</li>
      <li>• Time limit : 60 minutes</li>
      <li>• Score will be shown at last</li>
      <li>• Total marks : 30</li>
      <li>• +1 for each right attempt</li>
      <li>• 0 for wrong / unattempted</li>
    `;
  }

  showView("view-instructions");
}

function backToTestsList() {
  openTests(currentSubject.id);
}

function startTest() {
  userAnswers = {};
  currentQuestionIdx = 0;

  document.getElementById("exam-title").textContent =
    `${currentSubject.name} • Mock Test ${currentTestIndex + 1}`;

  const timerEl = document.getElementById("exam-timer");
  if (currentSubject.isLangLit) {
    timerEl.classList.add("hidden");
    stopTimer();
  } else {
    remainingSeconds = 60 * 60;
    timerEl.classList.remove("hidden");
    updateTimerDisplay();
    startTimer();
  }

  renderQuestion();
  showView("view-exam");
}

function startTimer() {
  stopTimer();
  timerInterval = setInterval(() => {
    remainingSeconds--;
    updateTimerDisplay();
    if (remainingSeconds <= 0) {
      stopTimer();
      alert("Time is over! Your mock test will be submitted automatically.");
      submitTest();
    }
  }, 1000);
}

function stopTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function updateTimerDisplay() {
  const mins = Math.floor(remainingSeconds / 60);
  const secs = remainingSeconds % 60;
  document.getElementById("exam-timer").textContent =
    `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function renderQuestion() {
  const total = currentTestQuestions.length;
  const q = currentTestQuestions[currentQuestionIdx];

  document.getElementById("q-counter").textContent = `Question ${currentQuestionIdx + 1} of ${total}`;
  document.getElementById("q-text").textContent = q.q;

  const optsContainer = document.getElementById("options-container");
  optsContainer.innerHTML = "";

  ["a", "b", "c", "d"].forEach(letter => {
    const btn = document.createElement("button");
    btn.className = `option-btn ${userAnswers[currentQuestionIdx] === letter ? "selected" : ""}`;
    btn.textContent = `${letter}) ${q.options[letter]}`;
    btn.onclick = () => selectOption(letter);
    optsContainer.appendChild(btn);
  });

  document.getElementById("prev-btn").style.visibility = currentQuestionIdx === 0 ? "hidden" : "visible";

  const isLast = currentQuestionIdx === total - 1;
  document.getElementById("skip-btn").classList.toggle("hidden", isLast);
  document.getElementById("finish-btn").classList.toggle("hidden", !isLast);
}

function selectOption(letter) {
  userAnswers[currentQuestionIdx] = letter;
  renderQuestion();
}

function prevQuestion() {
  if (currentQuestionIdx > 0) {
    currentQuestionIdx--;
    renderQuestion();
  }
}

function nextQuestion() {
  if (currentQuestionIdx < currentTestQuestions.length - 1) {
    currentQuestionIdx++;
    renderQuestion();
  }
}

function openSubmitModal() {
  document.getElementById("submit-modal").classList.remove("hidden");
}

function closeSubmitModal() {
  document.getElementById("submit-modal").classList.add("hidden");
}

function submitTest() {
  closeSubmitModal();
  stopTimer();

  const totalMarks = currentSubject.isLangLit ? 20 : 30;
  let score = 0;

  const keyGrid = document.getElementById("answer-key-grid");
  keyGrid.innerHTML = "";

  currentTestQuestions.forEach((q, idx) => {
    const correctAns = q.answer.toLowerCase();
    const chosen = userAnswers[idx];
    const isRight = chosen === correctAns;
    if (isRight) score++;

    const div = document.createElement("div");
    div.className = `key-item ${isRight ? "correct" : ""}`;
    div.textContent = `${idx + 1}. ${correctAns}`;
    keyGrid.appendChild(div);
  });

  document.getElementById("final-score").textContent = score;
  document.getElementById("total-marks").textContent = totalMarks;
  document.getElementById("result-subtitle").textContent =
    `${currentSubject.name} • Mock Test ${currentTestIndex + 1}`;

  showView("view-results");
}

initPortal();
