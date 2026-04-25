const elements = {
    question: document.getElementById("ques"),
    options: document.getElementById("opt"),
    status: document.getElementById("status"),
    progress: document.getElementById("progress"),
    submitButton: document.getElementById("btn"),
    restartButton: document.getElementById("restartBtn"),
    score: document.getElementById("score")
};

const state = {
    questions: [],
    currentIndex: 0,
    score: 0,
    isFinished: false,
    userAnswers: []
};

const htmlDecoder = document.createElement("textarea");
const QUESTION_COUNT = 10;

function decodeHtml(value) {
    htmlDecoder.innerHTML = value;
    return htmlDecoder.value;
}

function shuffle(values) {
    const shuffled = [...values];
    for (let i = shuffled.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}

function setStatus(message) {
    elements.status.textContent = message;
}

function updateProgress() {
    if (state.isFinished) {
        elements.progress.textContent = "Finished";
        return;
    }
    elements.progress.textContent = `Question ${state.currentIndex + 1} of ${state.questions.length}`;
}

function clearQuestionUI() {
    elements.question.textContent = "";
    elements.options.innerHTML = "";
}

function resetActionState() {
    elements.submitButton.style.display = "inline-block";
    elements.submitButton.disabled = true;
    elements.submitButton.textContent = "Submit Answer";
    elements.restartButton.hidden = true;
}

function updateSubmitState() {
    const hasSelection = Boolean(document.querySelector('input[name="answer"]:checked'));
    elements.submitButton.disabled = !hasSelection;
}

function renderQuestion() {
    const currentQuestion = state.questions[state.currentIndex];
    if (!currentQuestion) {
        return;
    }

    updateProgress();
    setStatus("");
    elements.submitButton.textContent = state.currentIndex >= state.questions.length - 1
        ? "Finish Quiz"
        : "Next Question";
    elements.submitButton.disabled = true;
    elements.question.textContent = decodeHtml(currentQuestion.question);
    elements.options.innerHTML = "";

    const options = shuffle([
        currentQuestion.correct_answer,
        ...currentQuestion.incorrect_answers
    ]);

    options.forEach((option, index) => {
        const choiceId = `answer-${state.currentIndex}-${index}`;
        const choice = document.createElement("label");
        choice.className = "choice";
        choice.setAttribute("for", choiceId);

        const radio = document.createElement("input");
        radio.type = "radio";
        radio.id = choiceId;
        radio.name = "answer";
        radio.value = option;

        const text = document.createElement("span");
        text.textContent = decodeHtml(option);

        choice.appendChild(radio);
        choice.appendChild(text);
        elements.options.appendChild(choice);

        radio.addEventListener("change", updateSubmitState);
    });
}

function renderFinalScore() {
    state.isFinished = true;
    clearQuestionUI();
    elements.submitButton.style.display = "none";
    elements.restartButton.hidden = false;
    updateProgress();
    setStatus("");

    elements.score.innerHTML = "";
    const heading = document.createElement("h3");
    heading.textContent = `You scored ${state.score} out of ${state.questions.length}`;
    elements.score.appendChild(heading);

    const answersTitle = document.createElement("p");
    answersTitle.className = "answers-title";
    answersTitle.textContent = "Correct answers:";
    elements.score.appendChild(answersTitle);

    state.questions.forEach((question, index) => {
        const line = document.createElement("p");
        const chosen = state.userAnswers[index] || "No answer selected";
        const correct = decodeHtml(question.correct_answer);
        const isCorrect = chosen === correct;
        line.className = `review-line${isCorrect ? "" : " is-wrong"}`;

        const prefix = document.createTextNode(`${index + 1}. `);
        const strong = document.createElement("strong");
        strong.textContent = correct;
        const suffix = document.createTextNode(` | Your answer: ${chosen}`);

        line.appendChild(prefix);
        line.appendChild(strong);
        line.appendChild(suffix);
        elements.score.appendChild(line);
    });
}

function handleSubmit() {
    const selectedOption = document.querySelector('input[name="answer"]:checked');
    if (!selectedOption) {
        setStatus("Please select an option before submitting.");
        return;
    }

    const currentQuestion = state.questions[state.currentIndex];
    const selectedAnswer = decodeHtml(selectedOption.value);
    const correctAnswer = decodeHtml(currentQuestion.correct_answer);
    state.userAnswers[state.currentIndex] = selectedAnswer;

    if (selectedAnswer === correctAnswer) {
        state.score += 1;
    }

    if (state.currentIndex >= state.questions.length - 1) {
        renderFinalScore();
        return;
    }

    state.currentIndex += 1;
    renderQuestion();
}

async function fetchQuestions() {
    const response = await fetch(`https://opentdb.com/api.php?amount=${QUESTION_COUNT}&type=multiple`);
    if (!response.ok) {
        throw new Error("Unable to fetch questions. Please try again.");
    }

    const data = await response.json();
    if (data.response_code !== 0 || !data.results || data.results.length === 0) {
        throw new Error("No questions received. Please refresh and retry.");
    }

    return data.results;
}

async function initQuiz() {
    resetActionState();
    setStatus("Loading questions...");

    try {
        state.questions = await fetchQuestions();
        state.currentIndex = 0;
        state.score = 0;
        state.isFinished = false;
        state.userAnswers = [];
        elements.score.innerHTML = "";
        renderQuestion();
    } catch (error) {
        clearQuestionUI();
        setStatus(error.message);
        elements.submitButton.style.display = "none";
        elements.restartButton.hidden = false;
    }
}

elements.submitButton.addEventListener("click", handleSubmit);
elements.restartButton.addEventListener("click", initQuiz);
initQuiz();
