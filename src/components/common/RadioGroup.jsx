import { useRef } from "react";

const STEP = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

// Accessible radio group: roving tabindex + arrow-key navigation.
// renderOption receives { option, selected, buttonProps }.
export default function RadioGroup({ label, options, value, onChange, className, renderOption }) {
  const refs = useRef([]);
  const found = options.findIndex((o) => o.id === value);
  const tabbable = found === -1 ? 0 : found;

  function onKeyDown(event, index) {
    if (!Object.hasOwn(STEP, event.key)) return;
    event.preventDefault();
    const next = (index + STEP[event.key] + options.length) % options.length;
    onChange(options[next].id);
    refs.current[next]?.focus();
  }

  return (
    <div role="radiogroup" aria-label={label} className={className}>
      {options.map((option, index) =>
        renderOption({
          option,
          selected: option.id === value,
          buttonProps: {
            type: "button",
            role: "radio",
            "aria-checked": option.id === value,
            tabIndex: index === tabbable ? 0 : -1,
            ref: (el) => {
              refs.current[index] = el;
            },
            onClick: () => onChange(option.id),
            onKeyDown: (e) => onKeyDown(e, index),
          },
        })
      )}
    </div>
  );
}
