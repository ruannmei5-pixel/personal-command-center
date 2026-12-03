import { Search, X } from "lucide-react";

export default function ToolSearch({ value, onChange }) {
  return (
    <div className="search-box tool-search">
      <Search size={18} />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search tools..."
        aria-label="Search tools"
      />
      {value && (
        <button type="button" className="clear-search" aria-label="Clear search" onClick={() => onChange("")}>
          <X size={16} />
        </button>
      )}
    </div>
  );
}
