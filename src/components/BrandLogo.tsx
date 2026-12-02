import React from "react";

interface BrandLogoProps {
  /** "dark" renders white mark for dark backgrounds; "light" renders black mark for white backgrounds */
  surface?: "light" | "dark";
  size?: "header" | "editorial" | "footer";
}

/**
 * Official SOWESS BKK Logo Slot.
 * Once the owner provides the official distressed SOWESS logo file (.svg/.png) in `public/brand/`,
 * swap the placeholder mark below with `<img src="/brand/sowess-logo-white.svg" alt="SOWESS BKK" />`
 * without altering any page layout.
 */
export function BrandLogo({ surface = "light", size = "header" }: BrandLogoProps) {
  const isDark = surface === "dark";

  if (size === "editorial") {
    return (
      <div className="inline-flex flex-col items-center gap-2 select-none">
        <span
          className={`font-display text-3xl sm:text-5xl font-bold tracking-[0.22em] uppercase border px-6 py-3 ${
            isDark
              ? "border-white/30 bg-[#0A0A0A] text-[#FAFAFA]"
              : "border-[#111111] bg-white text-[#111111]"
          }`}
        >
          SOWESS
        </span>
        <span
          className={`font-mono-archival text-[10px] tracking-[0.18em] uppercase ${
            isDark ? "text-[#A3A3A3]" : "text-[#595959]"
          }`}
        >
          [OFFICIAL DISTRESSED LOGO SLOT — BKK]
        </span>
      </div>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-2 select-none ${
        size === "footer" ? "text-xl" : "text-base sm:text-lg"
      }`}
    >
      <span
        className={`font-display font-bold tracking-[0.2em] uppercase px-2 py-0.5 border ${
          isDark
            ? "border-white/35 bg-[#0A0A0A] text-[#FAFAFA]"
            : "border-[#111111] bg-[#0A0A0A] text-[#FAFAFA]"
        }`}
      >
        SOWESS
      </span>
      <span
        className={`font-mono-archival text-[10px] tracking-[0.16em] uppercase ${
          isDark ? "text-[#A3A3A3]" : "text-[#595959]"
        }`}
      >
        BKK
      </span>
    </span>
  );
}
