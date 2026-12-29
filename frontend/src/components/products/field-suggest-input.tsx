"use client";

import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type FieldSuggestInputProps = {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  suggestions: string[];
  placeholder?: string;
  required?: boolean;
};

export function FieldSuggestInput({
  id,
  label,
  value,
  onChange,
  suggestions,
  placeholder,
  required,
}: FieldSuggestInputProps) {
  const [open, setOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = value.trim();
    if (!q) return suggestions.slice(0, 8);
    return suggestions
      .filter((s) => s.includes(q))
      .slice(0, 8);
  }, [suggestions, value]);

  return (
    <div className="relative space-y-2">
      <Label htmlFor={id}>
        {label}
        {required ? " *" : ""}
      </Label>
      <Input
        id={id}
        value={value}
        required={required}
        placeholder={placeholder}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onChange={(e) => onChange(e.target.value)}
        autoComplete="off"
      />
      {open && filtered.length > 0 ? (
        <ul
          className={cn(
            "absolute z-20 mt-1 max-h-44 w-full overflow-auto rounded-lg border border-border bg-popover p-1 shadow-md",
          )}
        >
          {filtered.map((item) => (
            <li key={item}>
              <button
                type="button"
                className="w-full rounded-md px-3 py-2 text-right text-sm hover:bg-muted"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onChange(item);
                  setOpen(false);
                }}
              >
                {item}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}