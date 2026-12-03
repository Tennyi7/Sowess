"use client";

import React, { useActionState } from "react";
import {
  createProductAction,
  updateProductAction,
  type ActionState,
} from "@/app/admin/actions";
import type { AdminLocale } from "@/lib/admin-i18n";
import type { ProductRow } from "@/lib/db/catalogue";

const initialState: ActionState = {};

export function AdminProductForm({
  product,
  locale = "th",
}: {
  product?: ProductRow;
  locale?: AdminLocale;
}) {
  const action = product
    ? updateProductAction.bind(null, product.id)
    : createProductAction;
  const [state, formAction, pending] = useActionState(action, initialState);
  const isTh = locale === "th";

  return (
    <form action={formAction} className="space-y-6 border border-[#E2E1DD] bg-white p-6 sm:p-8">
      {state.error && (
        <div role="alert" className="border border-[#8F2D2D] bg-[#F9F2F2] p-3 text-xs text-[#8F2D2D]">
          {state.error}
        </div>
      )}
      {state.success && (
        <div role="status" className="border border-[#244D36] bg-[#F1F6F3] p-3 text-xs text-[#244D36]">
          {state.success}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label className="block font-mono-archival text-[11px] tracking-[0.08em] uppercase text-[#595959]">
            {isTh ? "Slug (ลิงก์สินค้า) *" : "Slug *"}
          </label>
          <input
            name="slug"
            required
            defaultValue={product?.slug ?? ""}
            placeholder="washed-boxy-tee"
            className="mt-1.5 h-10 w-full border border-[#E2E1DD] px-3 text-sm"
          />
        </div>
        <div>
          <label className="block font-mono-archival text-[11px] tracking-[0.08em] uppercase text-[#595959]">
            {isTh ? "หมวดหมู่ *" : "Category *"}
          </label>
          <select
            name="category_slug"
            defaultValue={product?.category_slug ?? "tops"}
            className="mt-1.5 h-10 w-full border border-[#E2E1DD] bg-white px-3 text-sm"
          >
            <option value="tops">{isTh ? "เสื้อ (Tops)" : "Tops"}</option>
            <option value="outerwear">{isTh ? "เสื้อคลุม (Outerwear)" : "Outerwear"}</option>
            <option value="bottoms">{isTh ? "กางเกง (Bottoms)" : "Bottoms"}</option>
            <option value="accessories">{isTh ? "แอ็กเซสซอรี (Accessories)" : "Accessories"}</option>
          </select>
        </div>
        <div>
          <label className="block font-mono-archival text-[11px] tracking-[0.08em] uppercase text-[#595959]">
            {isTh ? "สถานะสินค้า *" : "Status *"}
          </label>
          <select
            name="status"
            defaultValue={product?.status ?? "draft"}
            className="mt-1.5 h-10 w-full border border-[#E2E1DD] bg-white px-3 text-sm"
          >
            <option value="draft">{isTh ? "ฉบับร่าง (Draft)" : "Draft"}</option>
            <option value="active">{isTh ? "เปิดขาย (Active)" : "Active"}</option>
            <option value="sold_out">{isTh ? "สินค้าหมด (Sold Out)" : "Sold Out"}</option>
            <option value="archived">{isTh ? "เก็บถาวร (Archived)" : "Archived"}</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block font-mono-archival text-[11px] tracking-[0.08em] uppercase text-[#595959]">
            {isTh ? "ชื่อสินค้า (ภาษาไทย) *" : "Title (TH) *"}
          </label>
          <input
            name="title_th"
            required
            defaultValue={product?.title_th ?? ""}
            className="mt-1.5 h-10 w-full border border-[#E2E1DD] px-3 text-sm"
          />
        </div>
        <div>
          <label className="block font-mono-archival text-[11px] tracking-[0.08em] uppercase text-[#595959]">
            {isTh ? "ชื่อสินค้า (ภาษาอังกฤษ) *" : "Title (EN) *"}
          </label>
          <input
            name="title_en"
            required
            defaultValue={product?.title_en ?? ""}
            className="mt-1.5 h-10 w-full border border-[#E2E1DD] px-3 text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block font-mono-archival text-[11px] tracking-[0.08em] uppercase text-[#595959]">
            {isTh ? "รายละเอียดสินค้า (ภาษาไทย) *" : "Description (TH) *"}
          </label>
          <textarea
            name="description_th"
            required
            rows={4}
            defaultValue={product?.description_th ?? ""}
            className="mt-1.5 w-full border border-[#E2E1DD] p-3 text-sm"
          />
        </div>
        <div>
          <label className="block font-mono-archival text-[11px] tracking-[0.08em] uppercase text-[#595959]">
            {isTh ? "รายละเอียดสินค้า (ภาษาอังกฤษ) *" : "Description (EN) *"}
          </label>
          <textarea
            name="description_en"
            required
            rows={4}
            defaultValue={product?.description_en ?? ""}
            className="mt-1.5 w-full border border-[#E2E1DD] p-3 text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label className="block font-mono-archival text-[11px] tracking-[0.08em] uppercase text-[#595959]">
            {isTh ? "คอลเลกชัน (Collection Slug) *" : "Collection Slug *"}
          </label>
          <input
            name="collection_slug"
            required
            defaultValue={product?.collection_slug ?? "drop-01"}
            className="mt-1.5 h-10 w-full border border-[#E2E1DD] px-3 text-sm"
          />
        </div>
        <div>
          <label className="block font-mono-archival text-[11px] tracking-[0.08em] uppercase text-[#595959]">
            {isTh ? "ตารางไซส์ (ภาษาไทย)" : "Size Guide (TH)"}
          </label>
          <input
            name="size_guide_th"
            defaultValue={product?.size_guide_th ?? ""}
            className="mt-1.5 h-10 w-full border border-[#E2E1DD] px-3 text-sm"
          />
        </div>
        <div>
          <label className="block font-mono-archival text-[11px] tracking-[0.08em] uppercase text-[#595959]">
            {isTh ? "ตารางไซส์ (ภาษาอังกฤษ)" : "Size Guide (EN)"}
          </label>
          <input
            name="size_guide_en"
            defaultValue={product?.size_guide_en ?? ""}
            className="mt-1.5 h-10 w-full border border-[#E2E1DD] px-3 text-sm"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={pending}
        className="h-11 bg-[#0A0A0A] px-6 font-mono-archival text-[11px] font-medium tracking-[0.14em] uppercase text-[#FAFAFA] hover:bg-[#222222] disabled:opacity-50"
      >
        {pending
          ? isTh
            ? "กำลังบันทึก..."
            : "SAVING..."
          : product
            ? isTh
              ? "บันทึกการแก้ไขสินค้า"
              : "SAVE PRODUCT CHANGES"
            : isTh
              ? "สร้างสินค้าใหม่"
              : "CREATE PRODUCT"}
      </button>
    </form>
  );
}
