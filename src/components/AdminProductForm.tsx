"use client";

import React, { useActionState, useState } from "react";
import {
  createProductAction,
  updateProductAction,
  type ActionState,
} from "@/app/admin/actions";
import type { AdminLocale } from "@/lib/admin-i18n";
import type { ProductRow } from "@/lib/db/catalogue";

const initialState: ActionState = {};

function toSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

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
  const [titleEn, setTitleEn] = useState(product?.title_en ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const isTh = locale === "th";

  const handleAutoSlug = () => {
    const generated = toSlug(titleEn);
    if (generated) {
      setSlug(generated);
    }
  };

  return (
    <form action={formAction} className="space-y-8 border border-[#E2E1DD] bg-white p-6 sm:p-8">
      {!product && (
        <div className="border border-[#E2E1DD] bg-[#F7F6F3] px-4 py-3 text-xs text-[#333333]">
          <p className="font-medium text-[#111111]">
            {isTh ? "วิธีกรอกข้อมูลสินค้าใหม่ (2 ขั้นตอนง่ายๆ)" : "Quick Guide (2 Easy Steps)"}
          </p>
          <p className="mt-1 text-[#595959]">
            {isTh
              ? "1) กรอกชื่อสินค้า หมวดหมู่ และรายละเอียดด้านล่างแล้วกด \"สร้างสินค้าใหม่\" — 2) หลังสร้างเสร็จ ระบบจะเปิดหน้าเพิ่มไซส์/สี ราคา และสต็อก (Variants) ให้ทันที"
              : "1) Fill in the product info below and click \"CREATE PRODUCT\" — 2) On the next screen, add sizes, colors, prices, and stock (Variants)."}
          </p>
        </div>
      )}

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

      {/* Section 1: Core Info & URL */}
      <fieldset className="space-y-4">
        <legend className="w-full border-b border-[#E2E1DD] pb-2 font-mono-archival text-[11px] font-semibold tracking-[0.12em] uppercase text-[#111111]">
          {isTh ? "1. ชื่อสินค้า ลิงก์ และสถานะ" : "1. Product Title, URL & Status"}
        </legend>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="prod-title-th"
              className="block font-mono-archival text-[11px] tracking-[0.08em] uppercase text-[#595959]"
            >
              {isTh ? "ชื่อสินค้า (ภาษาไทย) *" : "Title (TH) *"}
            </label>
            <input
              id="prod-title-th"
              name="title_th"
              required
              defaultValue={product?.title_th ?? ""}
              placeholder={
                isTh
                  ? "ตัวอย่าง: เสื้อยืดฟอกทรง Boxy — สีดำเฟด"
                  : "e.g., เสื้อยืดฟอกทรง Boxy — สีดำเฟด"
              }
              className="mt-1.5 h-10 w-full border border-[#E2E1DD] px-3 text-sm"
            />
            <p className="mt-1 text-[11px] text-[#737373]">
              {isTh
                ? "ชื่อที่แสดงในหน้าร้านภาษาไทย ควรใส่รุ่นหรือทรงให้ลูกค้าเข้าใจง่าย"
                : "Product name shown on the Thai storefront."}
            </p>
          </div>
          <div>
            <label
              htmlFor="prod-title-en"
              className="block font-mono-archival text-[11px] tracking-[0.08em] uppercase text-[#595959]"
            >
              {isTh ? "ชื่อสินค้า (ภาษาอังกฤษ) *" : "Title (EN) *"}
            </label>
            <input
              id="prod-title-en"
              name="title_en"
              required
              value={titleEn}
              onChange={(e) => setTitleEn(e.target.value)}
              placeholder="e.g., Washed Heavyweight Boxy Tee — Charcoal"
              className="mt-1.5 h-10 w-full border border-[#E2E1DD] px-3 text-sm"
            />
            <p className="mt-1 text-[11px] text-[#737373]">
              {isTh
                ? "ชื่อภาษาอังกฤษ (พิมพ์เสร็จแล้วกดปุ่มสร้าง Slug อัตโนมัติด้านล่างได้เลย)"
                : "Product name shown on the English storefront (used by Auto Slug)."}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="prod-slug"
              className="block font-mono-archival text-[11px] tracking-[0.08em] uppercase text-[#595959]"
            >
              {isTh ? "Slug (ลิงก์สินค้า) *" : "Slug (Product URL) *"}
            </label>
            <div className="mt-1.5 flex gap-1.5">
              <input
                id="prod-slug"
                name="slug"
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="washed-heavyweight-boxy-tee"
                className="h-10 min-w-0 flex-1 border border-[#E2E1DD] px-3 font-mono-archival text-xs"
              />
              <button
                type="button"
                onClick={handleAutoSlug}
                disabled={!titleEn.trim()}
                title={
                  isTh
                    ? "สร้าง Slug จากชื่อสินค้าภาษาอังกฤษ"
                    : "Generate slug from English title"
                }
                className="h-10 shrink-0 border border-[#111111] bg-[#FAFAFA] px-2.5 font-mono-archival text-[10px] uppercase text-[#111111] hover:bg-[#0A0A0A] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                {isTh ? "สร้างอัตโนมัติ" : "Auto Slug"}
              </button>
            </div>
            <p className="mt-1 font-mono-archival text-[10px] text-[#737373]">
              {isTh ? "ลิงก์หน้าร้าน: " : "URL: "}
              /{locale}/products/{slug || "washed-heavyweight-boxy-tee"}
            </p>
            <p className="mt-0.5 text-[11px] text-[#737373]">
              {isTh
                ? "ใช้ตัวพิมพ์เล็ก a-z ตัวเลข และขีดกลาง (-) เท่านั้น ห้ามเว้นวรรค"
                : "Lowercase a-z, numbers, and hyphens only (no spaces)."}
            </p>
          </div>

          <div>
            <label
              htmlFor="prod-category"
              className="block font-mono-archival text-[11px] tracking-[0.08em] uppercase text-[#595959]"
            >
              {isTh ? "หมวดหมู่ *" : "Category *"}
            </label>
            <select
              id="prod-category"
              name="category_slug"
              defaultValue={product?.category_slug ?? "tops"}
              className="mt-1.5 h-10 w-full border border-[#E2E1DD] bg-white px-3 text-sm"
            >
              <option value="tops">{isTh ? "เสื้อ (Tops)" : "Tops"}</option>
              <option value="outerwear">{isTh ? "เสื้อคลุม (Outerwear)" : "Outerwear"}</option>
              <option value="bottoms">{isTh ? "กางเกง (Bottoms)" : "Bottoms"}</option>
              <option value="accessories">{isTh ? "แอ็กเซสซอรี (Accessories)" : "Accessories"}</option>
            </select>
            <p className="mt-1 text-[11px] text-[#737373]">
              {isTh
                ? "จัดกลุ่มเพื่อให้ลูกค้ากดกรองหมวดหมู่ในหน้า Shop ได้"
                : "Used for category filtering on the Shop page."}
            </p>
          </div>

          <div>
            <label
              htmlFor="prod-status"
              className="block font-mono-archival text-[11px] tracking-[0.08em] uppercase text-[#595959]"
            >
              {isTh ? "สถานะสินค้า *" : "Status *"}
            </label>
            <select
              id="prod-status"
              name="status"
              defaultValue={product?.status ?? "draft"}
              className="mt-1.5 h-10 w-full border border-[#E2E1DD] bg-white px-3 text-sm"
            >
              <option value="draft">{isTh ? "ฉบับร่าง (Draft — ยังไม่แสดงหน้าร้าน)" : "Draft (Hidden)"}</option>
              <option value="active">{isTh ? "เปิดขาย (Active — แสดงหน้าร้าน)" : "Active (Published)"}</option>
              <option value="sold_out">{isTh ? "สินค้าหมด (Sold Out)" : "Sold Out"}</option>
              <option value="archived">{isTh ? "เก็บถาวร (Archived)" : "Archived"}</option>
            </select>
            <p className="mt-1 text-[11px] text-[#737373]">
              {isTh
                ? "แนะนำตั้งเป็น Draft ก่อน แล้วค่อยเปลี่ยนเป็น Active เมื่อใส่ไซส์/ราคาครบ"
                : "Keep as Draft until variants and prices are added, then switch to Active."}
            </p>
          </div>
        </div>
      </fieldset>

      {/* Section 2: Descriptions */}
      <fieldset className="space-y-4">
        <legend className="w-full border-b border-[#E2E1DD] pb-2 font-mono-archival text-[11px] font-semibold tracking-[0.12em] uppercase text-[#111111]">
          {isTh ? "2. รายละเอียดสินค้า" : "2. Product Description"}
        </legend>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="prod-desc-th"
              className="block font-mono-archival text-[11px] tracking-[0.08em] uppercase text-[#595959]"
            >
              {isTh ? "รายละเอียดสินค้า (ภาษาไทย) *" : "Description (TH) *"}
            </label>
            <textarea
              id="prod-desc-th"
              name="description_th"
              required
              rows={4}
              defaultValue={product?.description_th ?? ""}
              placeholder={
                isTh
                  ? "ตัวอย่าง: ผ้าคอตตอน 100% น้ำหนัก 280 gsm ฟอกเอนไซม์โทนวินเทจ ทรง Boxy โอเวอร์ไซส์ คอฟิตไม่ย้วย ใส่สบาย ระบายอากาศดี"
                  : "e.g., ผ้าคอตตอน 100% น้ำหนัก 280 gsm ฟอกเอนไซม์โทนวินเทจ ทรง Boxy..."
              }
              className="mt-1.5 w-full border border-[#E2E1DD] p-3 text-sm"
            />
            <p className="mt-1 text-[11px] text-[#737373]">
              {isTh
                ? "บอกเนื้อผ้า น้ำหนักผ้า ทรงเสื้อ ดีเทลการฟอก/สกรีน หรือวิธีซักดูแล"
                : "Describe fabric, weight, fit, wash details, and care instructions (Thai)."}
            </p>
          </div>
          <div>
            <label
              htmlFor="prod-desc-en"
              className="block font-mono-archival text-[11px] tracking-[0.08em] uppercase text-[#595959]"
            >
              {isTh ? "รายละเอียดสินค้า (ภาษาอังกฤษ) *" : "Description (EN) *"}
            </label>
            <textarea
              id="prod-desc-en"
              name="description_en"
              required
              rows={4}
              defaultValue={product?.description_en ?? ""}
              placeholder="e.g., 100% heavyweight 280gsm cotton with enzyme-washed charcoal finish. Boxy oversized silhouette with structured rib collar."
              className="mt-1.5 w-full border border-[#E2E1DD] p-3 text-sm"
            />
            <p className="mt-1 text-[11px] text-[#737373]">
              {isTh
                ? "รายละเอียดสินค้าฉบับภาษาอังกฤษสำหรับลูกค้าที่ใช้หน้าเว็บ EN"
                : "Describe fabric, weight, fit, wash details, and care instructions (English)."}
            </p>
          </div>
        </div>
      </fieldset>

      {/* Section 3: Collection & Size Guide */}
      <fieldset className="space-y-4">
        <legend className="w-full border-b border-[#E2E1DD] pb-2 font-mono-archival text-[11px] font-semibold tracking-[0.12em] uppercase text-[#111111]">
          {isTh ? "3. คอลเลกชัน & ตารางไซส์" : "3. Collection & Size Guide"}
        </legend>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="prod-collection"
              className="block font-mono-archival text-[11px] tracking-[0.08em] uppercase text-[#595959]"
            >
              {isTh ? "คอลเลกชัน (Collection Slug) *" : "Collection Slug *"}
            </label>
            <input
              id="prod-collection"
              name="collection_slug"
              required
              defaultValue={product?.collection_slug ?? "drop-01"}
              placeholder="drop-01"
              className="mt-1.5 h-10 w-full border border-[#E2E1DD] px-3 font-mono-archival text-xs"
            />
            <p className="mt-1 text-[11px] text-[#737373]">
              {isTh
                ? "รหัสรอบดรอป/คอลเลกชัน เช่น drop-01, capsule-02, essential"
                : "Drop or collection code, e.g., drop-01, capsule-02, essential."}
            </p>
          </div>
          <div>
            <label
              htmlFor="prod-size-guide-th"
              className="block font-mono-archival text-[11px] tracking-[0.08em] uppercase text-[#595959]"
            >
              {isTh ? "ตารางไซส์ (ภาษาไทย — ไม่บังคับ)" : "Size Guide (TH — Optional)"}
            </label>
            <input
              id="prod-size-guide-th"
              name="size_guide_th"
              defaultValue={product?.size_guide_th ?? ""}
              placeholder='ตัวอย่าง: S อก 44" ยาว 27" | M อก 46" ยาว 28" | L อก 48" ยาว 29"'
              className="mt-1.5 h-10 w-full border border-[#E2E1DD] px-3 text-sm"
            />
            <p className="mt-1 text-[11px] text-[#737373]">
              {isTh
                ? "ระบุขนาดอก/ยาว/เอว (เว้นว่างได้และกลับมาใส่ทีหลังได้)"
                : "Chest/length/waist summary in Thai (optional)."}
            </p>
          </div>
          <div>
            <label
              htmlFor="prod-size-guide-en"
              className="block font-mono-archival text-[11px] tracking-[0.08em] uppercase text-[#595959]"
            >
              {isTh ? "ตารางไซส์ (ภาษาอังกฤษ — ไม่บังคับ)" : "Size Guide (EN — Optional)"}
            </label>
            <input
              id="prod-size-guide-en"
              name="size_guide_en"
              defaultValue={product?.size_guide_en ?? ""}
              placeholder='e.g., S Chest 44" Length 27" | M Chest 46" Length 28" | L Chest 48" Length 29"'
              className="mt-1.5 h-10 w-full border border-[#E2E1DD] px-3 text-sm"
            />
            <p className="mt-1 text-[11px] text-[#737373]">
              {isTh
                ? "ขนาดไซส์ภาษาอังกฤษ (ไม่บังคับกรอก)"
                : "Chest/length/waist summary in English (optional)."}
            </p>
          </div>
        </div>
      </fieldset>

      <div className="flex flex-wrap items-center gap-3 border-t border-[#E2E1DD] pt-4">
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
        <span className="text-[11px] text-[#737373]">
          {isTh ? "ช่องที่มีเครื่องหมาย * จำเป็นต้องกรอก" : "Fields marked with * are required."}
        </span>
      </div>
    </form>
  );
}
