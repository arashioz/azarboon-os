import Image from "next/image";
import { cn } from "@/lib/utils";

type BrandLogoProps = {
  size?: number;
  showWordmark?: boolean;
  className?: string;
};

export function BrandLogo({
  size = 40,
  showWordmark = true,
  className,
}: BrandLogoProps) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <Image
        src="/logo.png"
        alt="اذربون"
        width={size}
        height={size}
        className="rounded-xl"
        priority
      />
      {showWordmark ? (
        <div className="min-w-0 leading-tight">
          <p className="text-[0.65rem] tracking-[0.2em] text-primary/90">
            AZARBOON
          </p>
          <p className="text-sm font-semibold">azarboon OS</p>
        </div>
      ) : null}
    </div>
  );
}