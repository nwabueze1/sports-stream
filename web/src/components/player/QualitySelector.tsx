import { useState, useRef, useEffect } from "react";
import { Settings } from "lucide-react";

interface QualitySelectorProps {
  qualities: string[];
  current: string;
  onChange: (quality: string) => void;
}

export function QualitySelector({ qualities, current, onChange }: QualitySelectorProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="p-1.5 rounded bg-black/60 hover:bg-black/80 text-white transition-colors"
        title="Quality"
      >
        <Settings className="w-4 h-4" />
      </button>
      {open && (
        <div className="absolute bottom-full right-0 mb-1 bg-surface-2 border border-border rounded-md shadow-lg overflow-hidden min-w-[120px]">
          <button
            onClick={() => { onChange("auto"); setOpen(false); }}
            className={`w-full text-left px-3 py-1.5 text-sm hover:bg-surface-3 ${current === "auto" ? "text-accent" : "text-text"}`}
          >
            Auto
          </button>
          {qualities.map((q) => (
            <button
              key={q}
              onClick={() => { onChange(q); setOpen(false); }}
              className={`w-full text-left px-3 py-1.5 text-sm hover:bg-surface-3 ${current === q ? "text-accent" : "text-text"}`}
            >
              {q}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
