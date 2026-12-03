import React from "react";

export default function StorefrontLoading() {
  return (
    <div className="mx-auto max-w-[1360px] px-4 py-12 sm:px-8 lg:px-12" aria-busy="true">
      <div className="h-7 w-48 bg-[#F2F1ED]" />
      <div className="mt-3 h-3 w-72 bg-[#F7F6F3]" />
      <div className="mt-8 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="space-y-3">
            <div className="aspect-[3/4] w-full bg-[#F2F1ED]" />
            <div className="h-3.5 w-3/4 bg-[#F2F1ED]" />
            <div className="h-3 w-1/3 bg-[#F7F6F3]" />
          </div>
        ))}
      </div>
    </div>
  );
}
