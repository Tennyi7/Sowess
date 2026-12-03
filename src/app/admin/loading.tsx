import React from "react";

export default function AdminLoading() {
  return (
    <div className="min-h-screen bg-[#F7F6F3]">
      <div className="h-14 bg-[#0A0A0A]" />
      <div className="mx-auto max-w-[1360px] px-4 py-8 sm:px-8 space-y-6" aria-busy="true">
        <div className="h-7 w-56 bg-[#E2E1DD]" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-24 border border-[#E2E1DD] bg-white p-5">
              <div className="h-3 w-24 bg-[#F2F1ED]" />
              <div className="mt-4 h-6 w-16 bg-[#ECEBE8]" />
            </div>
          ))}
        </div>
        <div className="h-56 border border-[#E2E1DD] bg-white" />
      </div>
    </div>
  );
}
