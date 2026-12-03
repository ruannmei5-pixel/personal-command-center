// Safe expression evaluator: tokenizer + recursive-descent parser.
// It never calls eval() or Function(); only numbers, operators and a fixed function list are accepted.

const MAX_LENGTH = 200;
const MAX_DEPTH = 40;

export class CalcError extends Error {}

const FUNC_NAMES = new Set(["sin", "cos", "tan", "asin", "acos", "atan", "ln", "log", "sqrt", "abs"]);
const CONSTANTS = { pi: Math.PI, e: Math.E };

const OPERATORS = {
  "+": "+",
  "-": "-",
  "−": "-",
  "*": "*",
  "×": "*",
  "/": "/",
  "÷": "/",
  "^": "^",
  "%": "%",
  "!": "!",
  "(": "(",
  ")": ")",
};

function tokenize(input) {
  const tokens = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];

    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    if (/[0-9.]/.test(ch)) {
      const match = /^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/i.exec(input.slice(i));
      if (!match) throw new CalcError("Invalid number");
      tokens.push({ type: "num", value: Number(match[0]), text: match[0] });
      i += match[0].length;
      if (input[i] === ".") throw new CalcError("Invalid number");
      continue;
    }

    if (ch === "π") {
      tokens.push({ type: "const", value: Math.PI, text: "π" });
      i++;
      continue;
    }

    if (/[a-z]/i.test(ch)) {
      const word = /^[a-z]+/i.exec(input.slice(i))[0];
      const name = word.toLowerCase();
      if (FUNC_NAMES.has(name)) {
        tokens.push({ type: "func", name, text: word });
      } else if (name === "pi" || name === "e") {
        tokens.push({ type: "const", value: CONSTANTS[name], text: word });
      } else {
        throw new CalcError(`Unknown name “${word}”`);
      }
      i += word.length;
      continue;
    }

    if (Object.hasOwn(OPERATORS, ch)) {
      tokens.push({ type: "op", value: OPERATORS[ch], text: ch });
      i++;
      continue;
    }

    throw new CalcError(`Unexpected character “${ch}”`);
  }

  return tokens;
}

function factorial(n) {
  if (!Number.isInteger(n) || n < 0) throw new CalcError("Factorial needs a whole number, 0 or higher");
  if (n > 170) throw new CalcError("Result is out of range");
  let r = 1;
  for (let k = 2; k <= n; k++) r *= k;
  return r;
}

function power(a, b) {
  if (a === 0 && b < 0) throw new CalcError("Cannot divide by zero");
  const r = Math.pow(a, b);
  if (Number.isNaN(r)) throw new CalcError("Result is not a real number");
  if (!Number.isFinite(r)) throw new CalcError("Result is out of range");
  return r;
}

function applyFunction(name, x, angle) {
  const toRad = (v) => (angle === "deg" ? (v * Math.PI) / 180 : v);
  const fromRad = (v) => (angle === "deg" ? (v * 180) / Math.PI : v);

  switch (name) {
    case "sin":
      return Math.sin(toRad(x));
    case "cos":
      return Math.cos(toRad(x));
    case "tan": {
      const undefinedHere =
        angle === "deg"
          ? Math.abs((((x % 180) + 180) % 180) - 90) < 1e-9
          : Math.abs(Math.cos(x)) < 1e-12;
      if (undefinedHere) throw new CalcError("tan is undefined for this angle");
      return Math.tan(toRad(x));
    }
    case "asin":
    case "acos":
      if (x < -1 || x > 1) throw new CalcError(`${name} needs a value between -1 and 1`);
      return fromRad(name === "asin" ? Math.asin(x) : Math.acos(x));
    case "atan":
      return fromRad(Math.atan(x));
    case "ln":
      if (x <= 0) throw new CalcError("ln needs a number greater than 0");
      return Math.log(x);
    case "log":
      if (x <= 0) throw new CalcError("log needs a number greater than 0");
      return Math.log10(x);
    case "sqrt":
      if (x < 0) throw new CalcError("Cannot take the square root of a negative number");
      return Math.sqrt(x);
    case "abs":
      return Math.abs(x);
    default:
      throw new CalcError("Unknown function");
  }
}

export function evaluate(input, { angle = "deg" } = {}) {
  if (typeof input !== "string" || !input.trim()) throw new CalcError("Enter an expression");
  if (input.length > MAX_LENGTH) throw new CalcError("Expression is too long");

  const tokens = tokenize(input);
  let pos = 0;
  let depth = 0;

  const peek = () => tokens[pos];
  const isOp = (v) => peek()?.type === "op" && peek().value === v;
  const startsPrimary = (t) =>
    t && (t.type === "num" || t.type === "const" || t.type === "func" || (t.type === "op" && t.value === "("));

  function enter(fn) {
    if (++depth > MAX_DEPTH) throw new CalcError("Expression is nested too deeply");
    try {
      return fn();
    } finally {
      depth--;
    }
  }

  function expectClose() {
    if (!isOp(")")) throw new CalcError("Missing closing parenthesis");
    pos++;
  }

  function expr() {
    let left = term();
    while (isOp("+") || isOp("-")) {
      const op = tokens[pos++].value;
      const right = term();
      left = op === "+" ? left + right : left - right;
    }
    return left;
  }

  function term() {
    let left = unary();
    for (;;) {
      if (isOp("*") || isOp("/")) {
        const op = tokens[pos++].value;
        const right = unary();
        if (op === "/") {
          if (right === 0) throw new CalcError("Cannot divide by zero");
          left /= right;
        } else {
          left *= right;
        }
      } else if (startsPrimary(peek())) {
        left *= unary(); // implicit multiplication: 2(3+1), 2π
      } else {
        return left;
      }
    }
  }

  function unary() {
    if (isOp("-")) {
      pos++;
      return -enter(unary);
    }
    if (isOp("+")) {
      pos++;
      return enter(unary);
    }
    return pow();
  }

  function pow() {
    const base = postfix();
    if (isOp("^")) {
      pos++;
      return power(base, enter(unary)); // right-associative: 2^3^2 = 2^(3^2)
    }
    return base;
  }

  function postfix() {
    let v = primary();
    for (;;) {
      if (isOp("!")) {
        pos++;
        v = factorial(v);
      } else if (isOp("%")) {
        pos++;
        v /= 100;
      } else {
        return v;
      }
    }
  }

  function primary() {
    const t = tokens[pos];
    if (!t) throw new CalcError("Expression is incomplete");

    if (t.type === "num" || t.type === "const") {
      pos++;
      return t.value;
    }

    if (t.type === "func") {
      pos++;
      if (!isOp("(")) throw new CalcError(`${t.text} needs parentheses, for example ${t.text}(30)`);
      pos++;
      const arg = enter(expr);
      expectClose();
      return applyFunction(t.name, arg, angle);
    }

    if (isOp("(")) {
      pos++;
      const v = enter(expr);
      expectClose();
      return v;
    }

    throw new CalcError(`Unexpected “${t.text}”`);
  }

  const result = expr();
  if (pos < tokens.length) throw new CalcError(`Unexpected “${tokens[pos].text}”`);
  if (!Number.isFinite(result)) throw new CalcError("Result is out of range");
  return Object.is(result, -0) ? 0 : result;
}

export function formatResult(n) {
  if (Object.is(n, -0)) return "0";
  const rounded = Number(n.toPrecision(12));
  if (rounded === 0) return "0";
  return String(rounded); // very large/small values print as 1e+21 / 1e-10, which evaluate() reads back
}
