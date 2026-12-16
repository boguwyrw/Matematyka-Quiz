
const WORKER_URL = "https://ai-quiz-worker.boguwyrw.workers.dev";

const quizData = [
  {
    id: 1,
    question: "Odcinek $AB$ ma długość $18\\text{ cm}$. Punkt $C$ należy do tego odcinka i dzieli go w stosunku $1:2$. Jaka jest długość krótszego z powstałych odcinków?",
    options: ["6 cm", "9 cm", "12 cm", "4.5 cm"],
    correct: 0,
    hint: "Podziel odcinek na 1 + 2 = 3 równe części.",
    explanation: "Stosunek 1:2 oznacza podział na 3 części. $18\\text{ cm} / 3 = 6\\text{ cm}$ (krótszy odcinek)."
  },
  {
    id: 2,
    question: "Dwa kąty są przyległe, a jeden z nich jest o $40^\\circ$ większy od drugiego. Ile wynosi miara mniejszego kąta?",
    options: ["70°", "80°", "110°", "140°"],
    correct: 0,
    hint: "Suma kątów przyległych wynosi $180^\\circ$. Ułóż równanie $x + (x + 40^\\circ) = 180^\\circ$.",
    explanation: "$2x + 40^\\circ = 180^\\circ$ ⇒ $2x = 140^\\circ$ ⇒ $x = 70^\\circ$."
  }
];

let userScore = 0;
const answeredQuestions = new Set();
const quizStartedAt = performance.now();

// Inicjalizacja quizu
function initQuiz() {
  const container = document.getElementById('quiz-container');
  container.innerHTML = '';
  document.getElementById('total').innerText = quizData.length;

  quizData.forEach((q, index) => {
    const card = document.createElement('div');
    card.className = 'card';
    card.id = `card-${index}`;

    let optionsHTML = '';

    q.options.forEach((opt, optIdx) => {
      optionsHTML += `<button class="btn-option" onclick="checkAnswer(${index}, ${optIdx}, this)">${opt}</button>`;
    });

    card.innerHTML = `
      <div class="question-title">${index + 1}. ${q.question}</div>
      <div class="options-grid">${optionsHTML}</div>
      <div class="action-row">
        <button class="btn btn-hint" onclick="toggleHint(${index})">💡 Podpowiedź</button>
      </div>
      <div class="box box-hint" id="hint-${index}">${q.hint}</div>
      <div class="box box-explanation" id="exp-${index}">
        <strong>Wyjaśnienie:</strong> ${q.explanation}
      </div>
    `;

    container.appendChild(card);
  });

  if (window.MathJax) {
    MathJax.typesetPromise();
  }
}

// Sprawdzanie odpowiedzi
function checkAnswer(qIdx, selectedIdx, btn) {
  if (answeredQuestions.has(qIdx)) return;

  answeredQuestions.add(qIdx);

  const q = quizData[qIdx];
  const card = document.getElementById(`card-${qIdx}`);
  const buttons = card.querySelectorAll('.btn-option');

  buttons.forEach(b => b.disabled = true);

  if (selectedIdx === q.correct) {
    btn.classList.add('correct');
    userScore++;
    document.getElementById('score').innerText = userScore;
  } else {
    btn.classList.add('incorrect');
    buttons[q.correct].classList.add('correct');
  }

  document.getElementById(`exp-${qIdx}`).style.display = 'block';

  if (window.MathJax) {
    MathJax.typesetPromise();
  }
}

// Wyświetlanie podpowiedzi
function toggleHint(qIdx) {
  const hintBox = document.getElementById(`hint-${qIdx}`);

  hintBox.style.display =
    hintBox.style.display === 'block' ? 'none' : 'block';
}

// Normalizacja treści zadania
function normalizeQuestion(question) {
  return question
    .normalize('NFC')
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/[$?!]/g, '')
    .trim();
}

// Sprawdzanie duplikatów
function isDuplicate(question) {
  const normalized = normalizeQuestion(question);

  return [...quizData, ...taskQueue].some(q =>
    normalizeQuestion(q.question) === normalized
  );
}

// Generowanie nowego zadania
let isGenerating = false;

async function generateNewTask() {
  if (isGenerating) return;

  const btn = document.getElementById('generate-ai-btn');
  const originalText = btn.innerHTML;

  isGenerating = true;

  if (taskQueue.length === 0) {
    btn.disabled = true;
    btn.innerHTML = `<span class="loader"></span> Generowanie...`;
  }
  
  try {
    const newQ = taskQueue.shift() ?? await fetchTask();
    newQ.id = quizData.length + 1;
    quizData.push(newQ);
  
    document.getElementById('total').innerText = quizData.length;

    const container = document.getElementById('quiz-container');
    const qIdx = quizData.length - 1;

    const card = document.createElement('div');
    card.className = 'card';
    card.id = `card-${qIdx}`;

    let optionsHTML = '';

    newQ.options.forEach((opt, optIdx) => {
      optionsHTML += `<button class="btn-option" onclick="checkAnswer(${qIdx}, ${optIdx}, this)">${opt}</button>`;
    });

    card.innerHTML = `
      <div class="question-title">
        ${newQ.id}. ${newQ.question}
        <span style="font-size:0.8rem; background:#8b5cf6; color:#fff; padding:2px 6px; border-radius:4px;">AI</span>
      </div>
      <div class="options-grid">${optionsHTML}</div>
      <div class="action-row">
        <button class="btn btn-hint" onclick="toggleHint(${qIdx})">💡 Podpowiedź</button>
      </div>
      <div class="box box-hint" id="hint-${qIdx}">${newQ.hint}</div>
      <div class="box box-explanation" id="exp-${qIdx}">
        <strong>Wyjaśnienie:</strong> ${newQ.explanation}
      </div>
    `;

    container.appendChild(card);

    card.scrollIntoView({
      behavior: 'smooth'
    });

    if (window.MathJax) {
      MathJax.typesetPromise();
    }

  } catch (err) {
    alert("Błąd generowania zadania:\n" + err.message);
    console.error(err);

  } finally {
    isGenerating = false;
    btn.disabled = false;
    btn.innerHTML = originalText;
  }
}

// Uruchomienie quizu
window.onload = () => {
  initQuiz();
  refillQueue();
};

// Podsumowanie wyników quizu
function showSummary() {
  const answered = answeredQuestions.size;
  const total = quizData.length;
  const incorrect = answered - userScore;

  const percent = answered
    ? Math.round(userScore / answered * 100)
    : 0;

  const elapsed = Math.floor(
    (performance.now() - quizStartedAt) / 1000
  );

  const minutes = String(
    Math.floor(elapsed / 60)
  ).padStart(2, '0');

  const seconds = String(
    elapsed % 60
  ).padStart(2, '0');

  document.getElementById('summary-percent').textContent =
    `${percent}%`;

  document.getElementById('summary-ring').style.setProperty(
    '--progress', `${percent}%`
  );

  document.getElementById('summary-answered').textContent =
    `${answered} / ${total}`;

  document.getElementById('summary-time').textContent =
    `${minutes}:${seconds}`;

  document.getElementById('summary-correct').textContent =
    userScore;

  document.getElementById('summary-incorrect').textContent =
    incorrect;

  document.getElementById('summary-unanswered').textContent =
    total - answered;

  const dialog = document.getElementById('summary-dialog');

  if (!dialog.open) dialog.showModal();
}

async function fetchTask() {
  const maxAttempts = 3;
  let newQ = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const response = await fetch(WORKER_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        topic: "geometria płaska",
        previousQuestions: [...quizData, ...taskQueue].map(q => q.question)
      })
    });

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`HTTP ${response.status}: ${errorData}`);
    }

    const candidate = await response.json();

    if (
      !candidate ||
      typeof candidate.question !== 'string' ||
      !candidate.question.trim() ||
      !Array.isArray(candidate.options) ||
      candidate.options.length !== 4 ||
      !candidate.options.every(opt => typeof opt === 'string') ||
      !Number.isInteger(candidate.correct) ||
      candidate.correct < 0 ||
      candidate.correct > 3 ||
      typeof candidate.hint !== 'string' ||
      typeof candidate.explanation !== 'string'
    ) {
      console.warn("Nieprawidłowa struktura zadania.");
      continue;
    }

    if (isDuplicate(candidate.question)) {
      console.warn(`Wykryto duplikat. Próba ${attempt}/${maxAttempts}`);
      continue;
    }

    newQ = candidate;
    break;
  }

  if (!newQ) {
    throw new Error("Nie udało się wygenerować nowego, unikalnego zadania po 3 próbach.");
  }

  newQ.options = newQ.options.map(option => {
    option = option.trim();

    if (/\$|\\\(|\\\[/.test(option)) {
      return option;
    }

    const wrappedText = option.match(/^\\text\{([\s\S]*)\}$/);

    if (wrappedText && /\\(?:sqrt|frac|dfrac|tfrac)\b/.test(wrappedText[1])) {
      option = wrappedText[1].replace(
        /\s+(mm|cm|dm|m|km)\s*$/,
        '\\,\\text{$1}'
      );
    }

    return /\\[a-zA-Z]+/.test(option)
      ? `$${option}$`
      : option;
  });

  return newQ;
}

const QUEUE_SIZE = 5;
const taskQueue = [];
let isRefilling = false;

async function refillQueue() {
  if (isRefilling) return;
  isRefilling = true;

  try {
    while (taskQueue.length < QUEUE_SIZE) {
      taskQueue.push(await fetchTask());
    }
  } catch (e) {
    console.error(e); // bez alertu, kolejna próba przy następnym kliknięciu
  } finally {
    isRefilling = false;
  }
}

// Zamknięcie podsumowania
function closeSummary() {
  document.getElementById('summary-dialog').close();
}
