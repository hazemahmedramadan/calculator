const screenEl = document.querySelector(".screen");
const expressionEl = document.querySelector(".expression");
const keypadEl = document.querySelector(".keypad");

const OPERATORS = ["+", "-", "×", "/", "%"];
let currentInput = "0";
let lastExpression = "";
let justEvaluated = false;

function updateDisplay() {
  screenEl.textContent = currentInput;
  expressionEl.textContent = lastExpression;
  screenEl.scrollLeft = screenEl.scrollWidth;
}

function getLastNumberSegment(expr) {
  const parts = expr.split(/[+\-×/%]/);
  return parts[parts.length - 1];
}

function appendValue(value) {
  if (currentInput === "Error") {
    currentInput = "0";
    lastExpression = "";
  }

  if (OPERATORS.includes(value)) {
    justEvaluated = false;
    const lastChar = currentInput.slice(-1);
    if (OPERATORS.includes(lastChar)) {
      currentInput = currentInput.slice(0, -1) + value;
    } else {
      currentInput += value;
    }
    updateDisplay();
    return;
  }

  if (value === ".") {
    if (justEvaluated) {
      currentInput = "0.";
      justEvaluated = false;
      updateDisplay();
      return;
    }
    const lastSegment = getLastNumberSegment(currentInput);
    if (lastSegment.includes(".")) return;
    if (OPERATORS.includes(currentInput.slice(-1))) {
      currentInput += "0.";
    } else {
      currentInput += ".";
    }
    updateDisplay();
    return;
  }

  // Digit 0-9
  if (justEvaluated || currentInput === "0") {
    currentInput = value;
    justEvaluated = false;
  } else {
    currentInput += value;
  }
  updateDisplay();
}

function clearAll() {
  currentInput = "0";
  lastExpression = "";
  justEvaluated = false;
  updateDisplay();
}

function backspace() {
  if (currentInput === "Error" || justEvaluated) {
    clearAll();
    return;
  }
  currentInput = currentInput.length > 1 ? currentInput.slice(0, -1) : "0";
  updateDisplay();
}

/**
 * Safely evaluates a math expression without eval/Function.
 * Supports +, -, *, /, % and decimal numbers.
 */
function evaluateExpression(expr) {
  const normalized = expr.replace(/×/g, "*");
  const tokens = normalized.match(/(\d+\.?\d*|\.\d+|[+\-*/%])/g);
  if (!tokens || tokens.join("") !== normalized) {
    throw new Error("Invalid expression");
  }

  let pos = 0;

  function parseExpression() {
    let left = parseTerm();
    while (pos < tokens.length && (tokens[pos] === "+" || tokens[pos] === "-")) {
      const op = tokens[pos++];
      const right = parseTerm();
      left = op === "+" ? left + right : left - right;
    }
    return left;
  }

  function parseTerm() {
    let left = parseFactor();
    while (
      pos < tokens.length &&
      (tokens[pos] === "*" || tokens[pos] === "/" || tokens[pos] === "%")
    ) {
      const op = tokens[pos++];
      const right = parseFactor();
      if (op === "*") left *= right;
      else if (op === "/") left /= right;
      else left %= right;
    }
    return left;
  }

  function parseFactor() {
    if (tokens[pos] === "-") {
      pos++;
      return -parseFactor();
    }
    if (tokens[pos] === "+") {
      pos++;
      return parseFactor();
    }
    const num = Number(tokens[pos++]);
    if (Number.isNaN(num)) {
      throw new Error("Invalid number");
    }
    return num;
  }

  const result = parseExpression();
  if (pos !== tokens.length || !Number.isFinite(result)) {
    throw new Error("Math error");
  }

  // Round to avoid floating-point artifacts like 0.1 + 0.2 = 0.30000000000000004
  return Number(result.toPrecision(12));
}

function calculate() {
  if (currentInput === "Error") return;
  try {
    const result = evaluateExpression(currentInput);
    lastExpression = `${currentInput} =`;
    currentInput = String(result);
    justEvaluated = true;
  } catch {
    lastExpression = currentInput;
    currentInput = "Error";
    justEvaluated = false;
  }
  updateDisplay();
}

keypadEl.addEventListener("click", (event) => {
  const btn = event.target.closest("button");
  if (!btn) return;

  const { action, value } = btn.dataset;
  if (action === "clear") clearAll();
  else if (action === "back") backspace();
  else if (action === "equal") calculate();
  else if (value !== undefined) appendValue(value);
});

document.addEventListener("keydown", (event) => {
  const { key } = event;
  if (/^[0-9]$/.test(key) || key === ".") {
    appendValue(key);
  } else if (key === "+" || key === "-" || key === "/" || key === "%") {
    appendValue(key);
  } else if (key === "*") {
    appendValue("×");
  } else if (key === "Enter" || key === "=") {
    event.preventDefault();
    calculate();
  } else if (key === "Backspace") {
    backspace();
  } else if (key === "Escape" || key.toLowerCase() === "c") {
    clearAll();
  }
});

updateDisplay();
