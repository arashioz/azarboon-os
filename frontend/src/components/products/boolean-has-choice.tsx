"use client";

import { cn } from "@/lib/utils";

type Props = {
  label: string;
  value: boolean;
  onChange: (has: boolean) => void;
  stacked?: boolean;
};

export function BooleanHasChoice({
  label,
  value,
  onChange,
  stacked,
}: Props) {
  if (stacked) {
    return (
      <div className="flex min-h-[4.5rem] flex-col rounded-md border border-border bg-card/50 p-2">
        <span className="mb-2 text-right text-xs text-muted-foreground">
          {label}
        </span>
        <span className="flex gap-2">
          <button
            type="button"
            className={cn(
              "flex-1 rounded-md border px-2 py-1.5 text-xs",
              !value
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border text-muted-foreground",
            )}
            onClick={() => onChange(false)}
          >
            ندارد
          </button>
          <button
            type="button"
            className={cn(
              "flex-1 rounded-md border px-2 py-1.5 text-xs",
              value
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border text-muted-foreground",
            )}
            onClick={() => onChange(true)}
          >
            دارد
          </button>
        </span>
      </div>
    );
  }

  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-md border border-border px-3 py-2">
      <span className="text-sm font-medium">{label}</span>
      <span className="flex items-center gap-2">
        <button
          type="button"
          className={cn(
            "rounded-md px-2 py-1 text-xs",
            !value
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground",
          )}
          onClick={() => onChange(false)}
        >
          ندارد
        </button>
        <button
          type="button"
          className={cn(
            "rounded-md px-2 py-1 text-xs",
            value
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground",
          )}
          onClick={() => onChange(true)}
        >
          دارد
        </button>
      </span>
    </label>
  );
}