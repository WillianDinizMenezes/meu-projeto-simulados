// Application State
const state = {
    questions: [],
    currentExam: null,
    examResults: null,
    stats: {
        totalExams: 0,
        totalCorrect: 0,
        totalQuestions: 0
    }
};

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    loadStateFromStorage();
    initializeEventListeners();
    updateStats();
    renderQuestionsList();
});

// Load state from localStorage
function loadStateFromStorage() {
    const savedQuestions = localStorage.getItem('awsCloudPrepQuestions');
    const savedStats = localStorage.getItem('awsCloudPrepStats');

    if (savedQuestions) {
        state.questions = JSON.parse(savedQuestions);
    }

    if (savedStats) {
        state.stats = JSON.parse(savedStats);
    }
}

// Save state to localStorage
function saveStateToStorage() {
    localStorage.setItem('awsCloudPrepQuestions', JSON.stringify(state.questions));
    localStorage.setItem('awsCloudPrepStats', JSON.stringify(state.stats));
}

// Initialize Event Listeners
function initializeEventListeners() {
    // Navigation
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const screen = e.target.dataset.screen;
            navigateToScreen(screen);
        });
    });

    // Hero actions
    document.querySelector('[data-action="start-exam"]')?.addEventListener('click', () => {
        navigateToScreen('exam');
    });

    document.querySelector('[data-action="manage-questions"]')?.addEventListener('click', () => {
        navigateToScreen('manage');
    });

    // Reset stats
    document.getElementById('resetStatsBtn')?.addEventListener('click', resetStats);

    // Tabs
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const tab = e.target.dataset.tab;
            switchTab(tab);
        });
    });

    // Question Form
    const questionForm = document.getElementById('questionForm');
    questionForm?.addEventListener('submit', handleQuestionSubmit);

    document.getElementById('addOptionBtn')?.addEventListener('click', addOption);
    document.getElementById('resetFormBtn')?.addEventListener('click', resetQuestionForm);
    document.getElementById('deleteAllQuestionsBtn')?.addEventListener('click', deleteAllQuestions);

    // Question type change
    document.querySelectorAll('input[name="questionType"]').forEach(radio => {
        radio.addEventListener('change', updateQuestionTypeUI);
    });

    // JSON Import
    document.getElementById('importJsonBtn')?.addEventListener('click', handleJsonImport);
    document.getElementById('clearJsonBtn')?.addEventListener('click', () => {
        document.getElementById('jsonInput').value = '';
        document.getElementById('jsonFileInput').value = '';
        document.getElementById('fileName').textContent = 'Nenhum arquivo selecionado';
    });

    // File upload
    document.getElementById('jsonFileInput')?.addEventListener('change', handleFileUpload);

    // Exam
    document.getElementById('startExamBtn')?.addEventListener('click', startExam);
    document.getElementById('prevQuestionBtn')?.addEventListener('click', () => navigateQuestion(-1));
    document.getElementById('nextQuestionBtn')?.addEventListener('click', () => navigateQuestion(1));
    document.getElementById('finishExamBtn')?.addEventListener('click', finishExam);
    document.getElementById('exitExamBtn')?.addEventListener('click', exitExam);

    // Results
    document.getElementById('newExamBtn')?.addEventListener('click', () => {
        navigateToScreen('exam');
        resetExam();
    });
    document.getElementById('reviewAnswersBtn')?.addEventListener('click', toggleReview);
}

// Navigation
function navigateToScreen(screenName) {
    // Update nav buttons
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.screen === screenName);
    });

    // Update screens
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
    });

    const targetScreen = document.getElementById(`${screenName}Screen`);
    if (targetScreen) {
        targetScreen.classList.add('active');
    }

    // Special handling for manage screen
    if (screenName === 'manage') {
        renderQuestionsList();
    }
}

function switchTab(tabName) {
    // Update tab buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === tabName);
    });

    // Update tab content
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });

    const targetTab = document.getElementById(`${tabName}Tab`);
    if (targetTab) {
        targetTab.classList.add('active');
    }

    // Render questions list when switching to list tab
    if (tabName === 'list') {
        renderQuestionsList();
    }
}

// Question Form Handling
function handleQuestionSubmit(e) {
    e.preventDefault();

    const questionType = document.querySelector('input[name="questionType"]:checked').value;
    const questionText = document.getElementById('questionText').value.trim();
    const explanation = document.getElementById('explanation').value.trim();

    const options = [];
    const correctAnswers = [];

    document.querySelectorAll('.option-item').forEach((item, index) => {
        const input = item.querySelector('.option-input');
        const checkbox = item.querySelector('.option-checkbox');

        if (input.value.trim()) {
            options.push(input.value.trim());
            if (checkbox.checked) {
                correctAnswers.push(index);
            }
        }
    });

    // Validation
    if (!questionText) {
        alert('Por favor, digite a pergunta.');
        return;
    }

    if (options.length < 2) {
        alert('Por favor, adicione pelo menos 2 opções.');
        return;
    }

    if (correctAnswers.length === 0) {
        alert('Por favor, marque pelo menos uma resposta correta.');
        return;
    }

    if (questionType === 'multiple' && correctAnswers.length < 2) {
        alert('Para questões de múltiplas respostas, marque pelo menos 2 respostas corretas.');
        return;
    }

    // Create question object
    const question = {
        id: Date.now(),
        question: questionText,
        options: options,
        correctAnswers: correctAnswers,
        type: questionType,
        explanation: explanation || 'Sem explicação disponível.'
    };

    // Add to state
    state.questions.push(question);
    saveStateToStorage();
    updateStats();

    // Reset form and show success
    resetQuestionForm();
    alert('Questão criada com sucesso!');

    // Switch to list tab
    switchTab('list');
}

function addOption() {
    const container = document.getElementById('optionsContainer');
    const index = container.children.length;

    const optionItem = document.createElement('div');
    optionItem.className = 'option-item';
    optionItem.innerHTML = `
        <input type="checkbox" class="option-checkbox" data-index="${index}">
        <input type="text" class="form-input option-input" placeholder="Opção ${index + 1}" required>
        <button type="button" class="btn-icon-only btn-remove" data-action="remove-option">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path d="M5 5L15 15M5 15L15 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            </svg>
        </button>
    `;

    container.appendChild(optionItem);
    updateRemoveButtons();

    // Add event listener to remove button
    optionItem.querySelector('[data-action="remove-option"]').addEventListener('click', function () {
        optionItem.remove();
        updateRemoveButtons();
        updateOptionPlaceholders();
    });
}

function updateRemoveButtons() {
    const items = document.querySelectorAll('.option-item');
    items.forEach((item, index) => {
        const removeBtn = item.querySelector('.btn-remove');
        removeBtn.disabled = items.length <= 2;
    });
}

function updateOptionPlaceholders() {
    document.querySelectorAll('.option-input').forEach((input, index) => {
        input.placeholder = `Opção ${index + 1}`;
    });
}

function updateQuestionTypeUI() {
    const questionType = document.querySelector('input[name="questionType"]:checked').value;
    const checkboxes = document.querySelectorAll('.option-checkbox');

    if (questionType === 'single') {
        // Convert to radio-like behavior
        checkboxes.forEach(checkbox => {
            checkbox.addEventListener('change', function () {
                if (this.checked) {
                    checkboxes.forEach(cb => {
                        if (cb !== this) cb.checked = false;
                    });
                }
            });
        });
    }
}

function resetQuestionForm() {
    document.getElementById('questionForm').reset();

    // Reset options to 2
    const container = document.getElementById('optionsContainer');
    container.innerHTML = `
        <div class="option-item">
            <input type="checkbox" class="option-checkbox" data-index="0">
            <input type="text" class="form-input option-input" placeholder="Opção 1" required>
            <button type="button" class="btn-icon-only btn-remove" data-action="remove-option" disabled>
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                    <path d="M5 5L15 15M5 15L15 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                </svg>
            </button>
        </div>
        <div class="option-item">
            <input type="checkbox" class="option-checkbox" data-index="1">
            <input type="text" class="form-input option-input" placeholder="Opção 2" required>
            <button type="button" class="btn-icon-only btn-remove" data-action="remove-option" disabled>
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                    <path d="M5 5L15 15M5 15L15 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                </svg>
            </button>
        </div>
    `;

    updateRemoveButtons();
}

// File Upload Handler
function handleFileUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    // Update file name display
    document.getElementById('fileName').textContent = file.name;

    // Read file content
    const reader = new FileReader();
    reader.onload = function (event) {
        const content = event.target.result;
        document.getElementById('jsonInput').value = content;
    };
    reader.readAsText(file);
}

// JSON Import
function handleJsonImport() {
    const jsonInput = document.getElementById('jsonInput').value.trim();

    if (!jsonInput) {
        alert('Por favor, cole o JSON.');
        return;
    }

    try {
        const data = JSON.parse(jsonInput);

        if (!data.questions || !Array.isArray(data.questions)) {
            throw new Error('Formato inválido: esperado { "questions": [...] }');
        }

        // Validate and import questions (avoiding duplicates)
        let importedCount = 0;
        let duplicateCount = 0;

        data.questions.forEach(q => {
            if (validateQuestion(q)) {
                // Check if question already exists (by question text)
                const isDuplicate = state.questions.some(existing =>
                    existing.question.toLowerCase().trim() === q.question.toLowerCase().trim()
                );

                if (!isDuplicate) {
                    state.questions.push({
                        id: Date.now() + importedCount,
                        question: q.question,
                        options: q.options,
                        correctAnswers: q.correctAnswers,
                        type: q.type || 'single',
                        explanation: q.explanation || 'Sem explicação disponível.'
                    });
                    importedCount++;
                } else {
                    duplicateCount++;
                }
            }
        });

        saveStateToStorage();
        updateStats();

        let message = `${importedCount} questão(ões) importada(s) com sucesso!`;
        if (duplicateCount > 0) {
            message += `\n${duplicateCount} questão(ões) duplicada(s) foram ignoradas.`;
        }

        alert(message);
        document.getElementById('jsonInput').value = '';
        document.getElementById('jsonFileInput').value = '';
        document.getElementById('fileName').textContent = 'Nenhum arquivo selecionado';
        switchTab('list');

    } catch (error) {
        alert(`Erro ao importar JSON: ${error.message}`);
    }
}

function validateQuestion(q) {
    return q.question &&
        Array.isArray(q.options) &&
        q.options.length >= 2 &&
        Array.isArray(q.correctAnswers) &&
        q.correctAnswers.length > 0;
}

// Render Questions List
function renderQuestionsList() {
    const container = document.getElementById('questionsList');
    const countElement = document.getElementById('questionsCount');

    // Update count
    if (countElement) {
        countElement.textContent = state.questions.length;
    }

    if (state.questions.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">📝</div>
                <div class="empty-state-text">Nenhuma questão cadastrada ainda</div>
                <button class="btn btn-primary" onclick="switchTab('create')">Criar Primeira Questão</button>
            </div>
        `;
        return;
    }

    container.innerHTML = state.questions.map((q, index) => `
        <div class="question-item">
            <div class="question-item-header">
                <span class="question-item-type">${q.type === 'single' ? 'Múltipla Escolha' : 'Múltiplas Respostas'}</span>
                <div class="question-item-actions">
                    <button class="btn-icon-only" onclick="deleteQuestion(${q.id})" title="Excluir">
                        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                            <path d="M5 5L15 15M5 15L15 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                        </svg>
                    </button>
                </div>
            </div>
            <div class="question-item-text">${q.question}</div>
            <div class="question-item-options">
                ${q.options.map((opt, i) => `
                    <div class="question-item-option ${q.correctAnswers.includes(i) ? 'correct' : ''}">
                        ${q.correctAnswers.includes(i) ? '✓ ' : ''}${opt}
                    </div>
                `).join('')}
            </div>
        </div>
    `).join('');
}

function deleteQuestion(id) {
    if (confirm('Tem certeza que deseja excluir esta questão?')) {
        state.questions = state.questions.filter(q => q.id !== id);
        saveStateToStorage();
        updateStats();
        renderQuestionsList();
    }
}

function deleteAllQuestions() {
    if (state.questions.length === 0) {
        alert('Não há questões para excluir.');
        return;
    }

    if (confirm(`Tem certeza que deseja excluir TODAS as ${state.questions.length} questões?\n\nEsta ação não pode ser desfeita!`)) {
        state.questions = [];
        saveStateToStorage();
        updateStats();
        renderQuestionsList();
        alert('Todas as questões foram excluídas.');
    }
}

// Exam Functions
function startExam() {
    const numQuestions = parseInt(document.getElementById('numQuestions').value);
    const shuffle = document.getElementById('shuffleQuestions').checked;

    if (state.questions.length === 0) {
        alert('Não há questões cadastradas. Por favor, crie ou importe questões primeiro.');
        return;
    }

    if (numQuestions > state.questions.length) {
        alert(`Você só tem ${state.questions.length} questão(ões) cadastrada(s).`);
        return;
    }

    // Prepare exam
    let examQuestions = [...state.questions];

    if (shuffle) {
        examQuestions = shuffleArray(examQuestions);
    }

    examQuestions = examQuestions.slice(0, numQuestions);

    state.currentExam = {
        questions: examQuestions,
        currentIndex: 0,  // Start from first question
        answers: new Array(examQuestions.length).fill(null)
    };

    // Show exam interface
    document.getElementById('examSetup').style.display = 'none';
    document.getElementById('examInProgress').style.display = 'block';

    renderCurrentQuestion();
}

function renderCurrentQuestion() {
    const exam = state.currentExam;
    const question = exam.questions[exam.currentIndex];

    // Update header
    document.getElementById('currentQuestionNum').textContent = exam.currentIndex + 1;
    document.getElementById('totalQuestionsNum').textContent = exam.questions.length;

    // Update progress bar
    const progress = ((exam.currentIndex + 1) / exam.questions.length) * 100;
    document.getElementById('progressFill').style.width = `${progress}%`;

    // Update question
    document.getElementById('questionTypeBadge').textContent =
        question.type === 'single' ? 'Múltipla Escolha (1 resposta)' : 'Múltiplas Respostas (2+ respostas)';
    document.getElementById('examQuestionText').textContent = question.question;

    // Render options
    const optionsContainer = document.getElementById('examOptions');
    const inputType = question.type === 'single' ? 'radio' : 'checkbox';

    optionsContainer.innerHTML = question.options.map((opt, i) => `
        <label class="option-label ${isOptionSelected(i) ? 'selected' : ''}" data-option="${i}">
            <input type="${inputType}" name="examAnswer" value="${i}" ${isOptionSelected(i) ? 'checked' : ''}>
            <span class="option-text">${opt}</span>
        </label>
    `).join('');

    // Add event listeners
    optionsContainer.querySelectorAll('input').forEach(input => {
        input.addEventListener('change', handleAnswerChange);
    });

    // Update navigation buttons
    document.getElementById('prevQuestionBtn').disabled = exam.currentIndex === 0;

    const isLastQuestion = exam.currentIndex === exam.questions.length - 1;
    document.getElementById('nextQuestionBtn').style.display = isLastQuestion ? 'none' : 'inline-flex';
    document.getElementById('finishExamBtn').style.display = isLastQuestion ? 'inline-flex' : 'none';
}

function isOptionSelected(optionIndex) {
    const exam = state.currentExam;
    const answer = exam.answers[exam.currentIndex];

    if (answer === null) return false;

    if (Array.isArray(answer)) {
        return answer.includes(optionIndex);
    }

    return answer === optionIndex;
}

function handleAnswerChange(e) {
    const exam = state.currentExam;
    const question = exam.questions[exam.currentIndex];
    const optionIndex = parseInt(e.target.value);

    if (question.type === 'single') {
        exam.answers[exam.currentIndex] = optionIndex;
    } else {
        // Multiple choice
        let currentAnswer = exam.answers[exam.currentIndex];
        if (!Array.isArray(currentAnswer)) {
            currentAnswer = [];
        }

        if (e.target.checked) {
            currentAnswer.push(optionIndex);
        } else {
            currentAnswer = currentAnswer.filter(i => i !== optionIndex);
        }

        exam.answers[exam.currentIndex] = currentAnswer.length > 0 ? currentAnswer : null;
    }

    // Update UI
    document.querySelectorAll('.option-label').forEach(label => {
        const optIdx = parseInt(label.dataset.option);
        label.classList.toggle('selected', isOptionSelected(optIdx));
    });
}

function navigateQuestion(direction) {
    const exam = state.currentExam;
    exam.currentIndex += direction;
    renderCurrentQuestion();
}

function exitExam() {
    if (confirm('Tem certeza que deseja sair do simulado?\n\nSeu progresso não será salvo.')) {
        navigateToScreen('exam');
        resetExam();
    }
}

function finishExam() {
    const exam = state.currentExam;

    // Check if all questions are answered
    const unanswered = exam.answers.filter(a => a === null).length;
    if (unanswered > 0) {
        if (!confirm(`Você tem ${unanswered} questão(ões) não respondida(s). Deseja finalizar mesmo assim?`)) {
            return;
        }
    }

    // Calculate results
    let correct = 0;
    const results = exam.questions.map((q, i) => {
        const userAnswer = exam.answers[i];
        const correctAnswers = q.correctAnswers;

        let isCorrect = false;

        if (q.type === 'single') {
            isCorrect = userAnswer === correctAnswers[0];
        } else {
            if (Array.isArray(userAnswer) && userAnswer.length === correctAnswers.length) {
                isCorrect = userAnswer.every(a => correctAnswers.includes(a));
            }
        }

        if (isCorrect) correct++;

        return {
            question: q,
            userAnswer: userAnswer,
            isCorrect: isCorrect
        };
    });

    state.examResults = {
        total: exam.questions.length,
        correct: correct,
        incorrect: exam.questions.length - correct,
        percentage: Math.round((correct / exam.questions.length) * 100),
        results: results
    };

    // Update stats
    state.stats.totalExams++;
    state.stats.totalCorrect += correct;
    state.stats.totalQuestions += exam.questions.length;
    saveStateToStorage();
    updateStats();

    // Show results
    navigateToScreen('results');
    renderResults();
}

function renderResults() {
    const results = state.examResults;

    // Update score
    document.getElementById('scoreValue').textContent = `${results.percentage}%`;
    document.getElementById('correctCount').textContent = results.correct;
    document.getElementById('incorrectCount').textContent = results.incorrect;

    // Animate score circle
    const circumference = 2 * Math.PI * 90;
    const offset = circumference - (results.percentage / 100) * circumference;

    setTimeout(() => {
        document.getElementById('scoreCircle').style.strokeDashoffset = offset;
    }, 100);

    // Render review
    const reviewList = document.getElementById('reviewList');
    reviewList.innerHTML = results.results.map((r, i) => {
        const q = r.question;
        const userAnswer = r.userAnswer;

        return `
            <div class="review-item ${r.isCorrect ? 'correct' : 'incorrect'}">
                <div class="review-header">
                    <span>Questão ${i + 1}</span>
                    <span class="review-status ${r.isCorrect ? 'correct' : 'incorrect'}">
                        ${r.isCorrect ? '✓ Correto' : '✗ Incorreto'}
                    </span>
                </div>
                <div class="review-question">${q.question}</div>
                <div class="review-options">
                    ${q.options.map((opt, optIdx) => {
            const isCorrect = q.correctAnswers.includes(optIdx);
            const isUserAnswer = Array.isArray(userAnswer)
                ? userAnswer.includes(optIdx)
                : userAnswer === optIdx;

            let className = 'review-option';
            if (isCorrect) className += ' correct-answer';
            if (isUserAnswer && !isCorrect) className += ' wrong-answer';
            if (isUserAnswer && isCorrect) className += ' user-answer';

            return `<div class="${className}">${opt}</div>`;
        }).join('')}
                </div>
                ${q.explanation ? `<div class="review-explanation"><strong>Explicação:</strong> ${q.explanation}</div>` : ''}
            </div>
        `;
    }).join('');
}

function toggleReview() {
    const reviewSection = document.getElementById('resultsReview');
    const btn = document.getElementById('reviewAnswersBtn');

    if (reviewSection.style.display === 'none') {
        reviewSection.style.display = 'block';
        btn.textContent = 'Ocultar Revisão';
    } else {
        reviewSection.style.display = 'none';
        btn.textContent = 'Revisar Respostas';
    }
}

function resetExam() {
    state.currentExam = null;
    state.examResults = null;
    document.getElementById('examSetup').style.display = 'block';
    document.getElementById('examInProgress').style.display = 'none';
    document.getElementById('resultsReview').style.display = 'none';
    document.getElementById('reviewAnswersBtn').textContent = 'Revisar Respostas';
}

// Update Stats
function updateStats() {
    document.getElementById('totalQuestions').textContent = state.questions.length;
    document.getElementById('totalExams').textContent = state.stats.totalExams;

    const avgScore = state.stats.totalQuestions > 0
        ? Math.round((state.stats.totalCorrect / state.stats.totalQuestions) * 100)
        : 0;
    document.getElementById('avgScore').textContent = `${avgScore}%`;
}

function resetStats() {
    if (confirm('Tem certeza que deseja zerar todas as estatísticas?\n\nIsso irá resetar:\n- Simulados realizados\n- Média de acertos\n\nAs questões cadastradas NÃO serão afetadas.')) {
        state.stats = {
            totalExams: 0,
            totalCorrect: 0,
            totalQuestions: 0
        };
        saveStateToStorage();
        updateStats();
        alert('Estatísticas zeradas com sucesso!');
    }
}

// Utility Functions
function shuffleArray(array) {
    const newArray = [...array];
    for (let i = newArray.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
    }
    return newArray;
}
