const STEP = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

// Accessible radio group: roving tabindex + arrow-key navigation.
// renderOption receives { option, selected, buttonProps }.
export default function RadioGroup({ label, options, value, onChange, className, renderOption }) {
  const found = options.findIndex((o) => o.id === value);
  const tabbable = found === -1 ? 0 : found;

  // One handler on the group: find the focused radio, move to its neighbour.
  function onKeyDown(event) {
    if (!Object.hasOwn(STEP, event.key)) return;
    const radios = [...event.currentTarget.querySelectorAll('[role="radio"]')];
    const index = radios.indexOf(event.target);
    if (index === -1) return;
    event.preventDefault();
    const next = (index + STEP[event.key] + options.length) % options.length;
    onChange(options[next].id);
    radios[next].focus();
  }

  return (
    <div role="radiogroup" aria-label={label} className={className} onKeyDown={onKeyDown}>
      {options.map((option, index) =>
        renderOption({
          option,
          selected: option.id === value,
          buttonProps: {
            type: "button",
            role: "radio",
            "aria-checked": option.id === value,
            tabIndex: index === tabbable ? 0 : -1,
            onClick: () => onChange(option.id),
          },
        })
      )}
    </div>
  );
}
