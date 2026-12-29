"use client";

import { Label } from "@/components/ui/label";
import {
  WAREHOUSE_CHECK_META,
  type WarehouseChecks,
} from "@/lib/warehouse-checks";
import { cn } from "@/lib/utils";

type Props = {
  value: WarehouseChecks;
  onChange: (value: WarehouseChecks) => void;
};

export function ProductWarehouseChecks({ value, onChange }: Props) {
  return (
    <div className="space-y-3 rounded-lg border border-border bg-card/50 p-4">
      <p className="text-sm font-medium text-foreground">وضعیت انبار (دارد / ندارد)</p>
      {WAREHOUSE_CHECK_META.map(({ key, label }) => {
        const checked = value[key];
        return (
          <label
            key={key}
            className="flex cursor-pointer items-center justify-between gap-3 rounded-md border border-border px-3 py-2"
          >
            <span className="text-sm">{label}</span>
            <span className="flex items-center gap-2">
              <span
                className={cn(
                  "text-xs",
                  checked ? "text-muted-foreground" : "font-medium text-foreground",
                )}
              >
                ندارد
              </span>
              <input
                type="checkbox"
                className="size-5 rounded border-border accent-primary"
                checked={checked}
                onChange={(e) =>
                  onChange({ ...value, [key]: e.target.checked })
                }
              />
              <span
                className={cn(
                  "text-xs",
                  checked ? "font-medium text-foreground" : "text-muted-foreground",
                )}
              >
                دارد
              </span>
            </span>
          </label>
        );
      })}
    </div>
  );
}