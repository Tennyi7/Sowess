"use client";

import React, { useState } from "react";
import Link from "next/link";
import type { AdminLocale } from "@/lib/admin-i18n";
import type { OverviewRangeMode } from "@/lib/bangkok-time";

export function AdminOverviewFilter({
  locale,
  currentRange,
  selectedYear,
  selectedMonth,
  selectedDay,
  todayYear,
  todayMonth,
  todayDay,
  activeLabel,
}: {
  locale: AdminLocale;
  currentRange: OverviewRangeMode;
  selectedYear: string;
  selectedMonth: string;
  selectedDay: string;
  todayYear: string;
  todayMonth: string;
  todayDay: string;
  activeLabel: string;
}) {
  const [mode, setMode] = useState<OverviewRangeMode>(currentRange);
  const [year, setYear] = useState(selectedYear);
  const [month, setMonth] = useState(selectedMonth);
  const [day, setDay] = useState(selectedDay);
  const isTh = locale === "th";

  const quickLinks: Array<{ label: string; href: string; active: boolean }> = [
    {
      label: isTh ? "ทั้งหมด" : "All Time",
      href: "/admin",
      active: currentRange === "all",
    },
    {
      label: isTh ? "วันนี้" : "Today",
      href: `/admin?range=day&day=${todayDay}`,
      active: currentRange === "day" && selectedDay === todayDay,
    },
    {
      label: isTh ? "เดือนนี้" : "This Month",
      href: `/admin?range=month&month=${todayMonth}`,
      active: currentRange === "month" && selectedMonth === todayMonth,
    },
    {
      label: isTh ? "ปีนี้" : "This Year",
      href: `/admin?range=year&year=${todayYear}`,
      active: currentRange === "year" && selectedYear === todayYear,
    },
  ];

  return (
    <div className="border border-[#E2E1DD] bg-white p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono-archival text-[10px] font-semibold tracking-[0.12em] uppercase text-[#595959]">
            {isTh ? "กรองช่วงเวลา (เวลาประเทศไทย UTC+7)" : "Date Range Filter (Thailand UTC+7)"}
          </p>
          <p className="mt-0.5 text-xs text-[#111111]">
            {isTh ? "ช่วงเวลาที่แสดงอยู่: " : "Showing: "}
            <strong className="font-semibold">{activeLabel}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {quickLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`inline-flex h-8 items-center border px-3 font-mono-archival text-[10px] uppercase ${
                item.active
                  ? "border-[#0A0A0A] bg-[#0A0A0A] text-white"
                  : "border-[#E2E1DD] bg-[#FAFAFA] text-[#111111] hover:border-[#111111]"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </div>

      <form
        method="GET"
        action="/admin"
        className="flex flex-wrap items-end gap-2.5 border-t border-[#F2F1ED] pt-3"
      >
        <div>
          <label
            htmlFor="overview-range-mode"
            className="block font-mono-archival text-[10px] uppercase text-[#595959]"
          >
            {isTh ? "รูปแบบการดูข้อมูล" : "Mode"}
          </label>
          <select
            id="overview-range-mode"
            name="range"
            value={mode}
            onChange={(e) => setMode(e.target.value as OverviewRangeMode)}
            className="mt-1 h-9 border border-[#E2E1DD] bg-white px-2.5 text-xs"
          >
            <option value="all">{isTh ? "ทั้งหมด (All Time)" : "All Time"}</option>
            <option value="day">{isTh ? "เลือกดูรายวัน (Day)" : "By Day"}</option>
            <option value="month">{isTh ? "เลือกดูรายเดือน (Month)" : "By Month"}</option>
            <option value="year">{isTh ? "เลือกดูรายปี (Year)" : "By Year"}</option>
          </select>
        </div>

        {mode === "day" && (
          <div>
            <label
              htmlFor="overview-day"
              className="block font-mono-archival text-[10px] uppercase text-[#595959]"
            >
              {isTh ? "เลือกวันที่" : "Select Date"}
            </label>
            <input
              id="overview-day"
              type="date"
              name="day"
              value={day}
              onChange={(e) => setDay(e.target.value)}
              required
              className="mt-1 h-9 border border-[#E2E1DD] bg-white px-2.5 font-mono-archival text-xs"
            />
          </div>
        )}

        {mode === "month" && (
          <div>
            <label
              htmlFor="overview-month"
              className="block font-mono-archival text-[10px] uppercase text-[#595959]"
            >
              {isTh ? "เลือกเดือน/ปี" : "Select Month"}
            </label>
            <input
              id="overview-month"
              type="month"
              name="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              required
              className="mt-1 h-9 border border-[#E2E1DD] bg-white px-2.5 font-mono-archival text-xs"
            />
          </div>
        )}

        {mode === "year" && (
          <div>
            <label
              htmlFor="overview-year"
              className="block font-mono-archival text-[10px] uppercase text-[#595959]"
            >
              {isTh ? "ระบุปี (ค.ศ.)" : "Year (AD)"}
            </label>
            <input
              id="overview-year"
              type="number"
              name="year"
              min={2024}
              max={2035}
              value={year}
              onChange={(e) => setYear(e.target.value)}
              required
              className="mt-1 h-9 w-28 border border-[#E2E1DD] bg-white px-2.5 font-mono-archival text-xs"
            />
          </div>
        )}

        <button
          type="submit"
          className="h-9 bg-[#0A0A0A] px-4 font-mono-archival text-[10px] uppercase tracking-[0.1em] text-white hover:bg-[#222222]"
        >
          {isTh ? "ดูข้อมูล" : "Apply Filter"}
        </button>

        {currentRange !== "all" && (
          <Link
            href="/admin"
            className="inline-flex h-9 items-center border border-[#E2E1DD] px-3 font-mono-archival text-[10px] uppercase text-[#595959] hover:border-[#111111] hover:text-[#111111]"
          >
            {isTh ? "ล้างตัวกรอง" : "Reset"}
          </Link>
        )}
      </form>
    </div>
  );
}
