import { useEffect, useMemo, useRef, useState } from "react";
import { Delete, Trash2 } from "lucide-react";
import RadioGroup from "../../../components/common/RadioGroup";
import CopyButton from "../../../components/common/CopyButton";
import { useLocalStorage } from "../../../hooks/useLocalStorage";
import { STORAGE_KEYS } from "../../../services/storage/storageService";
import { evaluate, formatResult, CalcError } from "../../../utils/calc";
import { newId } from "../../../utils/id";

const MAX_EXPR = 120;
const MAX_HISTORY = 30;

const MODES = [
  { id: "standard", label: "Standard" },
  { id: "scientific", label: "Scientific" },
];
const ANGLES = [
  { id: "deg", label: "Deg" },
  { id: "rad", label: "Rad" },
];

// kind: "digit" starts fresh after a result, "op" continues from the result, "other" starts fresh
const PAD = [
  [
    { label: "AC", action: "clear", cls: "fn", aria: "All clear" },
    { label: <Delete size={18} />, action: "back", cls: "fn", aria: "Delete last" },
    { label: "(", text: "(", kind: "other", cls: "fn", aria: "Open parenthesis" },
    { label: ")", text: ")", kind: "op", cls: "fn", aria: "Close parenthesis" },
  ],
  [
    { label: "7", text: "7", kind: "digit" },
    { label: "8", text: "8", kind: "digit" },
    { label: "9", text: "9", kind: "digit" },
    { label: "÷", text: "÷", kind: "op", cls: "op", aria: "Divide" },
  ],
  [
    { label: "4", text: "4", kind: "digit" },
    { label: "5", text: "5", kind: "digit" },
    { label: "6", text: "6", kind: "digit" },
    { label: "×", text: "×", kind: "op", cls: "op", aria: "Multiply" },
  ],
  [
    { label: "1", text: "1", kind: "digit" },
    { label: "2", text: "2", kind: "digit" },
    { label: "3", text: "3", kind: "digit" },
    { label: "−", text: "−", kind: "op", cls: "op", aria: "Subtract" },
  ],
  [
    { label: "0", text: "0", kind: "digit" },
    { label: ".", text: ".", kind: "digit", aria: "Decimal point" },
    { label: "%", text: "%", kind: "op", cls: "fn", aria: "Percent" },
    { label: "+", text: "+", kind: "op", cls: "op", aria: "Add" },
  ],
];

const SCI = [
  { label: "sin", text: "sin(", kind: "other" },
  { label: "cos", text: "cos(", kind: "other" },
  { label: "tan", text: "tan(", kind: "other" },
  { label: "π", text: "π", kind: "other", aria: "Pi" },
  { label: "asin", text: "asin(", kind: "other" },
  { label: "acos", text: "acos(", kind: "other" },
  { label: "atan", text: "atan(", kind: "other" },
  { label: "e", text: "e", kind: "other", aria: "Euler's number" },
  { label: "ln", text: "ln(", kind: "other" },
  { label: "log", text: "log(", kind: "other", aria: "Log base 10" },
  { label: "√", text: "sqrt(", kind: "other", aria: "Square root" },
  { label: "|x|", text: "abs(", kind: "other", aria: "Absolute value" },
  { label: "x²", text: "^2", kind: "op", aria: "Square" },
  { label: "xʸ", text: "^", kind: "op", aria: "Power" },
  { label: "n!", text: "!", kind: "op", aria: "Factorial" },
];

const FUNC_TAIL = /(asin|acos|atan|sin|cos|tan|ln|log|sqrt|abs)\($/;

function cleanHistory(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((h) => h && typeof h.expr === "string" && typeof h.result === "string")
    .slice(0, MAX_HISTORY)
    .map((h, i) => ({ id: typeof h.id === "string" ? h.id : `h-${i}`, expr: h.expr, result: h.result }));
}

export default function Calculator() {
  const [mode, setMode] = useState("standard");
  const [angle, setAngle] = useState("deg");
  const [expr, setExpr] = useState("");
  const [fresh, setFresh] = useState(false); // true right after "=" shows a result
  const [error, setError] = useState("");
  const [storedHistory, setStoredHistory] = useLocalStorage(STORAGE_KEYS.calcHistory, []);
  const history = useMemo(() => cleanHistory(storedHistory), [storedHistory]);

  const preview = useMemo(() => {
    if (fresh || !/[^0-9.\s]/.test(expr)) return "";
    try {
      const text = formatResult(evaluate(expr, { angle }));
      return text === expr ? "" : text;
    } catch {
      return "";
    }
  }, [expr, fresh, angle]);

  function insert(text, kind = "other") {
    let base = fresh && kind !== "op" ? "" : expr;
    if (text === ".") {
      const tail = /[0-9.]*$/.exec(base)[0];
      if (tail.includes(".")) return;
    }
    setExpr((base + text).slice(0, MAX_EXPR));
    setFresh(false);
    setError("");
  }

  function backspace() {
    if (fresh) return clear();
    setExpr((prev) => (FUNC_TAIL.test(prev) ? prev.replace(FUNC_TAIL, "") : prev.slice(0, -1)));
    setError("");
  }

  function clear() {
    setExpr("");
    setFresh(false);
    setError("");
  }

  function equals() {
    if (!expr.trim()) return;
    try {
      const text = formatResult(evaluate(expr, { angle }));
      setStoredHistory([{ id: newId(), expr, result: text }, ...history].slice(0, MAX_HISTORY));
      setExpr(text);
      setFresh(true);
      setError("");
    } catch (e) {
      setError(e instanceof CalcError ? e.message : "This expression can't be calculated");
    }
  }

  // Keyboard support. The ref always points at the latest handlers.
  const api = useRef(null);
  useEffect(() => {
    api.current = { insert, backspace, clear, equals };
  });

  useEffect(() => {
    function onKey(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target;
      if (t instanceof HTMLElement && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName))) return;

      const a = api.current;
      const k = e.key;
      const digit = /^[0-9]$/.test(k);
      const simple = { "+": "+", "-": "−", "*": "×", "/": "÷", "^": "^", "%": "%", "!": "!", ")": ")" };

      if (digit) a.insert(k, "digit");
      else if (k === "." || k === ",") a.insert(".", "digit");
      else if (k === "(") a.insert("(", "other");
      else if (Object.hasOwn(simple, k)) a.insert(simple[k], "op");
      else if (k === "Enter" || k === "=") {
        if (k === "Enter" && t instanceof HTMLButtonElement) return; // let a focused button handle its own Enter
        a.equals();
      } else if (k === "Backspace") a.backspace();
      else if (k === "Escape" || k === "Delete") a.clear();
      else return;

      e.preventDefault();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function press(btn) {
    if (btn.action === "clear") clear();
    else if (btn.action === "back") backspace();
    else insert(btn.text, btn.kind);
  }

  function clearHistory() {
    if (history.length && window.confirm("Clear the calculation history?")) setStoredHistory([]);
  }

  const copyValue = fresh ? expr : preview || expr;

  return (
    <div className="calc-layout">
      <div className="calc">
        <div className="calc-toolbar">
          <RadioGroup
            label="Calculator mode"
            className="segmented"
            options={MODES}
            value={mode}
            onChange={setMode}
            renderOption={({ option, selected, buttonProps }) => (
              <button key={option.id} {...buttonProps} className={selected ? "on" : ""}>
                {option.label}
              </button>
            )}
          />
          {mode === "scientific" && (
            <RadioGroup
              label="Angle unit"
              className="segmented"
              options={ANGLES}
              value={angle}
              onChange={setAngle}
              renderOption={({ option, selected, buttonProps }) => (
                <button key={option.id} {...buttonProps} className={selected ? "on" : ""}>
                  {option.label}
                </button>
              )}
            />
          )}
        </div>

        <div className="calc-display">
          <div className="calc-expr" aria-label="Expression">
            {expr || "0"}
          </div>
          <div className={`calc-result ${error ? "error" : ""}`} aria-live="polite">
            {error || (preview ? `= ${preview}` : "\u00a0")}
          </div>
        </div>

        {mode === "scientific" && (
          <div className="calc-sci">
            {SCI.map((btn) => (
              <button key={btn.label} type="button" className="calc-key fn" aria-label={btn.aria} onClick={() => press(btn)}>
                {btn.label}
              </button>
            ))}
          </div>
        )}

        <div className="calc-pad">
          {PAD.flat().map((btn, i) => (
            <button
              key={i}
              type="button"
              className={`calc-key ${btn.cls || ""}`}
              aria-label={btn.aria}
              onClick={() => press(btn)}
            >
              {btn.label}
            </button>
          ))}
          <button type="button" className="calc-key equals" aria-label="Calculate" onClick={equals}>
            =
          </button>
        </div>

        <div className="calc-footer">
          <CopyButton text={copyValue} label="Copy value" />
          <span className="hint">Keyboard: digits, + − * / ^ ( ), Enter to calculate, Backspace, Esc to clear</span>
        </div>
      </div>

      <section className="calc-history" aria-label="Calculation history">
        <div className="panel-heading">
          <div>
            <h3>History</h3>
            <p>Select an entry to reuse its expression.</p>
          </div>
          <button type="button" className="icon-button delete-button" aria-label="Clear history" onClick={clearHistory} disabled={!history.length}>
            <Trash2 size={16} />
          </button>
        </div>

        {history.length === 0 ? (
          <p className="empty-message">No calculations yet.</p>
        ) : (
          <ul className="history-list">
            {history.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className="history-item"
                  onClick={() => {
                    setExpr(item.expr);
                    setFresh(false);
                    setError("");
                  }}
                >
                  <span>{item.expr}</span>
                  <strong>= {item.result}</strong>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
