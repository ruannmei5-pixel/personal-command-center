import { useEffect, useRef, useState } from "react";
import { Copy, Check } from "lucide-react";
import { copyText } from "../../utils/clipboard";

export default function CopyButton({ text, label = "Copy", disabled = false, className = "secondary-button" }) {
  const [state, setState] = useState("idle"); // idle | copied | failed
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  async function onClick() {
    const ok = await copyText(text);
    setState(ok ? "copied" : "failed");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 1800);
  }

  return (
    <button type="button" className={className} onClick={onClick} disabled={disabled || !text}>
      {state === "copied" ? <Check size={15} /> : <Copy size={15} />}
      <span role="status">{state === "copied" ? "Copied" : state === "failed" ? "Copy failed" : label}</span>
    </button>
  );
}
