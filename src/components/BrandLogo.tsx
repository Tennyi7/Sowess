import React from "react";

interface BrandLogoProps {
  /** "dark" blends seamlessly on dark backgrounds; "light" uses signature black box badge on white header */
  surface?: "light" | "dark";
  size?: "header" | "editorial" | "footer";
}

/**
 * Official SOWESS BKK Primary Logo (white distressed wordmark on black).
 * Source asset: `public/brand/sowess-logo-official.jpg` (844x360, owner-supplied, unaltered).
 */
export function BrandLogo({ surface = "light", size = "header" }: BrandLogoProps) {
  if (size === "editorial") {
    return (
      <div className="inline-flex flex-col items-center gap-3 select-none">
        <img
          src="/brand/sowess-logo-official.jpg"
          alt="SOWESS BKK"
          width={844}
          height={360}
          className={`h-16 sm:h-24 w-auto object-contain ${
            surface === "dark" ? "mix-blend-lighten" : "bg-black px-4 py-2"
          }`}
        />
        <span
          className={`font-mono-archival text-[10px] tracking-[0.24em] uppercase ${
            surface === "dark" ? "text-[#A3A3A3]" : "text-[#595959]"
          }`}
        >
          BANGKOK — EST. ARCHIVE
        </span>
      </div>
    );
  }

  if (size === "footer") {
    return (
      <div className="inline-flex items-center gap-3 select-none">
        <img
          src="/brand/sowess-logo-official.jpg"
          alt="SOWESS BKK"
          width={844}
          height={360}
          className="h-10 sm:h-11 w-auto object-contain mix-blend-lighten"
        />
        <span className="font-mono-archival text-[10px] tracking-[0.18em] uppercase text-[#A3A3A3]">
          BKK
        </span>
      </div>
    );
  }

  // Header lockup: Signature Black Box Badge (ADR-009 L2) preserves authentic distressed texture on white header
  return (
    <span className="inline-flex items-center gap-2 select-none">
      <span
        className={`inline-flex items-center justify-center ${
          surface === "dark" ? "" : "bg-black px-2 py-1"
        }`}
      >
        <img
          src="/brand/sowess-logo-official.jpg"
          alt="SOWESS BKK"
          width={844}
          height={360}
          className={`h-6 sm:h-7 w-auto object-contain ${
            surface === "dark" ? "mix-blend-screen" : ""
          }`}
        />
      </span>
      <span
        className={`hidden sm:inline font-mono-archival text-[10px] tracking-[0.18em] uppercase ${
          surface === "dark" ? "text-[#A3A3A3]" : "text-[#595959]"
        }`}
      >
        BKK
      </span>
    </span>
  );
}
