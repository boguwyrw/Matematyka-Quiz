// ADRES TWOJEGO WORKERA CLOUDFLARE (wklej tutaj swój prawdziwy link z Cloudflare)
const WORKER_URL = "https://ai-quiz-worker.boguwyrw.workers.dev";

// Początkowe pytania statyczne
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
    explanation: "$2x + 40^\\circ = 180^\\circ \\implies 2x = 140^\\circ \\implies x = 70^\\circ$."
  },
  {
    id: 3,
    question: "W trójkącie równoramiennym kąt między ramionami ma miarę $50^\\circ$. Ile wynosi miara kąta przy podstawie?",
    options: ["65°", "50°", "80°", "130°"],
    correct: 0,
    hint: "Suma kątów w trójkącie to $180^\\circ$, a kąty przy podstawie są równe.",
    explanation: "$(180^\\circ - 50^\\circ) / 2 = 130^\\circ / 2 = 65^\\circ$."
  },
  {
    id: 4,
    question: "Ile wynosi miara jednego kąta wewnętrznego w sześciokącie foremnym?",
    options: ["120°", "108°", "135°", "720°"],
    correct: 0,
    hint: "Wzór na kąt wewnętrzny n-kąta foremnego to $((n-2) \\cdot 180^\\circ) / n$.",
    explanation: "Dla $n=6$: $((6-2) \\cdot 180^\\circ) / 6 = (4 \\cdot 180^\\circ) / 6 = 720^\\circ / 6 = 120^\\circ$."
  }
];

let userScore = 0;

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

function checkAnswer(qIdx, selectedIdx, btn) {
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

function toggleHint(qIdx) {
  const hintBox = document.getElementById(`hint-${qIdx}`);
  hintBox.style.display = hintBox.style.display === 'block' ? 'none' : 'block';
}

async function generateNewTask() {
  const btn = document.getElementById('generate-ai-btn');
  const originalText = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = `<span class="loader"></span> Generowanie...`;

  try {
    const response = await fetch(WORKER_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic: "geometria płaska" })
    });

    if (!response.ok) throw new Error("Błąd podczas połączenia z AI");

    const newQ = await response.json();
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
      <div class="question-title">${newQ.id}. ${newQ.question} <span style="font-size:0.8rem; background:#8b5cf6; color:#fff; padding:2px 6px; border-radius:4px;">AI</span></div>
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
    card.scrollIntoView({ behavior: 'smooth' });

    if (window.MathJax) {
      MathJax.typesetPromise();
    }

  } catch (err) {
    alert("Nie udało się wygenerować nowego zadania. Upewnij się, że wkleiłeś poprawny link w stałej WORKER_URL oraz klucz GEMINI_API_KEY w Cloudflare.");
    console.error(err);
  } finally {
    btn.disabled = false;
    btn.innerHTML = originalText;
  }
}

// Uruchomienie inicjalizacji quizu po załadowaniu drzewa DOM
window.onload = initQuiz;