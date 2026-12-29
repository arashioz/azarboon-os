"use client";

import { warehouseCheckLines } from "@/lib/warehouse-check-display";
import { cn } from "@/lib/utils";

type Props = {
  hasLenge?: boolean;
  hasChaharChoub?: boolean;
  className?: string;
};

export function ProductWarehouseStatus({
  hasLenge,
  hasChaharChoub,
  className,
}: Props) {
  const lines = warehouseCheckLines({ hasLenge, hasChaharChoub });
  return (
    <div
      className={cn(
        "space-y-2 rounded-lg border border-border bg-muted/30 p-3",
        className,
      )}
    >
      <p className="text-sm font-medium text-foreground">وضعیت انبار</p>
      <ul className="space-y-1.5">
        {lines.map(({ label, has }) => (
          <li
            key={label}
            className="flex items-center justify-between text-sm"
          >
            <span>{label}</span>
            <span
              className={cn(
                "rounded-md px-2 py-0.5 text-xs font-medium",
                has
                  ? "bg-primary/15 text-primary"
                  : "bg-destructive/10 text-destructive",
              )}
            >
              {has ? "دارد" : "ندارد"}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}