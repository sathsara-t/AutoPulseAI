import { useEffect, useMemo, useRef, useState } from "react";

export default function SearchSelect({
  value,
  onChange,
  options,
  placeholder,
  required = false,
  disabled = false,
  emptyText = "No matching options",
}) {
  const rootRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState(value || "");

  useEffect(() => {
    setQuery(value || "");
  }, [value]);

  useEffect(() => {
    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) {
        setOpen(false);
        setQuery(value || "");
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [value]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return options;
    return options.filter((option) => option.toLowerCase().includes(needle));
  }, [options, query]);

  const choose = (option) => {
    onChange(option);
    setQuery(option);
    setOpen(false);
  };

  return (
    <div className="relative" ref={rootRef}>
      <input
        className="input"
        value={query}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
        autoComplete="off"
        onFocus={() => setOpen(true)}
        onChange={(event) => {
          const next = event.target.value;
          setQuery(next);
          onChange(next);
          setOpen(true);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            setOpen(false);
            setQuery(value || "");
          }
        }}
      />
      {open && !disabled && (
        <ul className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-xl border border-line bg-white py-1 shadow-glow">
          {filtered.length === 0 ? (
            <li className="px-3 py-2 text-sm text-mist">{emptyText}</li>
          ) : (
            filtered.map((option) => (
              <li key={option}>
                <button
                  type="button"
                  className={`block w-full px-3 py-2 text-left text-sm hover:bg-amber/10 ${
                    option === value ? "bg-amber/15 font-semibold text-carbon" : "text-slate-700"
                  }`}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => choose(option)}
                >
                  {option}
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
