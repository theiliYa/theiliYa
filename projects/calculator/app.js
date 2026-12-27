const display = document.getElementById("display");
const keys = document.querySelector(".keys");
const operatorButtons = document.querySelectorAll(".op");

const MAX_DIGITS = 12;

let current = "0"; // the number shown on the display, as a string
let previous = null; // the stored left-hand number
let operator = null; // "+", "-", "*", "/"
let overwrite = true; // true when the next digit should start a new number

function render() {
  display.textContent = current;
  operatorButtons.forEach((button) => {
    button.classList.toggle(
      "active",
      operator === button.dataset.op && overwrite
    );
  });
}

function clearAll() {
  current = "0";
  previous = null;
  operator = null;
  overwrite = true;
}

function showError() {
  current = "Error";
  previous = null;
  operator = null;
  overwrite = true;
}

function compute(a, op, b) {
  if (op === "+") return a + b;
  if (op === "-") return a - b;
  if (op === "*") return a * b;
  if (op === "/") return b === 0 ? NaN : a / b;
  return b;
}

function formatResult(value) {
  if (!Number.isFinite(value)) return "Error";
  // toPrecision avoids floating point noise like 0.1 + 0.2 = 0.30000000000000004
  return String(Number(value.toPrecision(12)));
}

function inputDigit(digit) {
  if (current === "Error") clearAll();

  if (overwrite) {
    current = digit;
    overwrite = false;
  } else if (current === "0") {
    current = digit;
  } else {
    const digitCount = current.replace("-", "").replace(".", "").length;
    if (digitCount >= MAX_DIGITS) return;
    current += digit;
  }

  render();
}

function inputDecimal() {
  if (current === "Error") clearAll();

  if (overwrite) {
    current = "0.";
    overwrite = false;
  } else if (!current.includes(".")) {
    current += ".";
  }

  render();
}

function deleteLast() {
  if (current === "Error" || overwrite) {
    current = "0";
    overwrite = false;
  } else {
    current = current.slice(0, -1);
    if (current === "" || current === "-") current = "0";
  }

  render();
}

function percent() {
  if (current === "Error") return;
  current = formatResult(Number(current) / 100);
  overwrite = false;
  render();
}

function chooseOperator(nextOperator) {
  if (current === "Error") return;

  if (operator !== null && !overwrite) {
    const result = compute(previous, operator, Number(current));
    if (!Number.isFinite(result)) {
      showError();
      render();
      return;
    }
    current = formatResult(result);
    previous = Number(current);
  } else {
    previous = Number(current);
  }

  operator = nextOperator;
  overwrite = true;
  render();
}

function equals() {
  if (operator === null || previous === null || current === "Error") return;

  const result = compute(previous, operator, Number(current));
  if (!Number.isFinite(result)) {
    showError();
    render();
    return;
  }

  current = formatResult(result);
  previous = null;
  operator = null;
  overwrite = true;
  render();
}

keys.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;

  if (button.dataset.digit !== undefined) {
    inputDigit(button.dataset.digit);
  } else if (button.dataset.op !== undefined) {
    chooseOperator(button.dataset.op);
  } else {
    const action = button.dataset.action;
    if (action === "clear") {
      clearAll();
      render();
    } else if (action === "delete") {
      deleteLast();
    } else if (action === "percent") {
      percent();
    } else if (action === "decimal") {
      inputDecimal();
    } else if (action === "equals") {
      equals();
    }
  }
});

document.addEventListener("keydown", (event) => {
  const { key } = event;

  if (/^[0-9]$/.test(key)) {
    inputDigit(key);
  } else if (key === "." || key === ",") {
    inputDecimal();
  } else if (["+", "-", "*", "/"].includes(key)) {
    chooseOperator(key);
  } else if (key === "Enter" || key === "=") {
    event.preventDefault();
    equals();
  } else if (key === "Backspace") {
    deleteLast();
  } else if (key === "Escape" || key.toLowerCase() === "c") {
    clearAll();
    render();
  } else if (key === "%") {
    percent();
  }
});

render();
