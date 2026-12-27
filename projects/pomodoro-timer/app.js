const DURATIONS = { focus: 25 * 60, break: 5 * 60 };
const LABELS = { focus: "Focus session", break: "Short break" };

const app = document.getElementById("app");
const timeEl = document.getElementById("time");
const labelEl = document.getElementById("label");
const startBtn = document.getElementById("start");
const resetBtn = document.getElementById("reset");
const sessionsEl = document.getElementById("sessions");
const progress = document.getElementById("progress");
const modeButtons = document.querySelectorAll(".mode");

const RADIUS = progress.r.baseVal.value;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
progress.style.strokeDasharray = `${CIRCUMFERENCE} ${CIRCUMFERENCE}`;

let mode = "focus";
let running = false;
let remaining = DURATIONS[mode];
let endTime = null;
let timerId = null;
let sessions = 0;

function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function render() {
  const total = DURATIONS[mode];
  const text = formatTime(remaining);

  app.dataset.mode = mode;
  timeEl.textContent = text;
  labelEl.textContent = LABELS[mode];
  sessionsEl.textContent = String(sessions);
  document.title = running ? `${text} · ${LABELS[mode]}` : "Pomodoro Timer";

  if (running) {
    startBtn.textContent = "Pause";
  } else if (remaining < total) {
    startBtn.textContent = "Resume";
  } else {
    startBtn.textContent = "Start";
  }

  const fraction = Math.min(1, Math.max(0, remaining / total));
  progress.style.strokeDashoffset = String(CIRCUMFERENCE * (1 - fraction));

  modeButtons.forEach((button) => {
    const active = button.dataset.mode === mode;
    button.classList.toggle("active", active);
    button.setAttribute("aria-selected", String(active));
  });
}

function stopTimer() {
  if (timerId !== null) clearInterval(timerId);
  timerId = null;
  endTime = null;
  running = false;
}

function beep() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();

    oscillator.type = "sine";
    oscillator.frequency.value = 880;
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);

    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start();
    oscillator.stop(ctx.currentTime + 0.6);
    oscillator.onended = () => ctx.close();
  } catch {
    // Sound is optional; the timer still works without it.
  }
}

function setMode(nextMode) {
  stopTimer();
  mode = nextMode;
  remaining = DURATIONS[mode];
  render();
}

function finishSession() {
  stopTimer();
  remaining = 0;
  render();
  beep();

  if (mode === "focus") sessions += 1;

  setMode(mode === "focus" ? "break" : "focus");
}

function tick() {
  remaining = Math.max(0, Math.ceil((endTime - Date.now()) / 1000));

  if (remaining <= 0) {
    finishSession();
  } else {
    render();
  }
}

function toggleTimer() {
  if (running) {
    remaining = Math.max(0, Math.ceil((endTime - Date.now()) / 1000));
    stopTimer();
    render();
    return;
  }

  if (remaining <= 0) remaining = DURATIONS[mode];

  running = true;
  endTime = Date.now() + remaining * 1000;
  timerId = setInterval(tick, 250);
  render();
}

function resetTimer() {
  stopTimer();
  remaining = DURATIONS[mode];
  render();
}

startBtn.addEventListener("click", toggleTimer);
resetBtn.addEventListener("click", resetTimer);

modeButtons.forEach((button) => {
  button.addEventListener("click", () => setMode(button.dataset.mode));
});

render();
