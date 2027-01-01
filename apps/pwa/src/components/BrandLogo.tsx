"use client";

export function BrandLogo({
  size = "md",
  showSubtitle = false,
}: {
  size?: "sm" | "md" | "lg";
  showSubtitle?: boolean;
}) {
  const imgDims =
    size === "sm" ? "h-8 w-8" : size === "lg" ? "h-12 w-12" : "h-10 w-10";
  const titleSize =
    size === "sm" ? "text-sm" : size === "lg" ? "text-xl" : "text-base";

  return (
    <div className="flex items-center gap-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo.png"
        alt="Hari Home AI logo"
        className={`${imgDims} shrink-0 object-contain drop-shadow-[0_0_16px_rgba(53,201,255,0.4)]`}
      />
      <div className="min-w-0">
        <p
          className={`truncate ${titleSize} font-bold tracking-tight text-ink-primary`}
        >
          Hari Home{" "}
          <span className="bg-gradient-to-r from-accent-cyan via-accent to-accent-purple-soft bg-clip-text text-transparent">
            AI
          </span>
        </p>
        {showSubtitle && (
          <p className="truncate text-[11px] text-ink-muted">Your Home Assistant</p>
        )}
      </div>
    </div>
  );
}
