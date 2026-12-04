"use client";

import React, { useState } from "react";
import Link from "next/link";
import type { AdminLocale } from "@/lib/admin-i18n";
import { formatBangkokDateTime } from "@/lib/bangkok-time";
import type { EnrichedAuditLogRow } from "@/lib/db/catalogue";

const ACTION_LABELS: Record<string, { th: string; en: string }> = {
  ADMIN_OWNER_INITIALIZED: { th: "ตั้งค่าบัญชีเจ้าของร้านครั้งแรก", en: "Owner account initialized" },
  ADMIN_USER_CREATED: { th: "สร้างบัญชีผู้ดูแลระบบใหม่", en: "Staff admin created" },
  ADMIN_ROLE_CHANGED: { th: "เปลี่ยนสิทธิ์ผู้ดูแลระบบ", en: "Admin role changed" },
  ADMIN_NAME_UPDATED: { th: "แก้ไขชื่อแสดงผลผู้ดูแลระบบ", en: "Admin display name updated" },
  ADMIN_USER_ACTIVATED: { th: "เปิดใช้งานบัญชีผู้ดูแล", en: "Admin account reactivated" },
  ADMIN_USER_DEACTIVATED: { th: "ปิดใช้งานบัญชีผู้ดูแล", en: "Admin account deactivated" },
  ADMIN_PASSWORD_CHANGED: { th: "ผู้ดูแลเปลี่ยนรหัสผ่านเอง", en: "Admin changed own password" },
  ADMIN_PASSWORD_RESET_BY_OWNER: { th: "เจ้าของร้านตั้งรหัสผ่านใหม่ให้ทีมงาน", en: "Owner reset staff password" },
  PRODUCT_CREATED: { th: "เพิ่มสินค้าใหม่", en: "Product created" },
  PRODUCT_UPDATED: { th: "แก้ไขข้อมูลสินค้า", en: "Product updated" },
  PRODUCT_ARCHIVED: { th: "เก็บถาวรสินค้า", en: "Product archived" },
  PRODUCT_DELETED: { th: "ลบสินค้าถาวร", en: "Product permanently deleted" },
  VARIANT_CREATED: { th: "เพิ่มตัวเลือกไซส์/สี (Variant)", en: "Variant created" },
  VARIANT_UPDATED: { th: "แก้ไขตัวเลือก/สต็อก/ราคา", en: "Variant updated" },
  ORDER_CREATED: { th: "สร้างคำสั่งซื้อใหม่", en: "Order created" },
  RESERVATION_EXPIRED: { th: "หมดเวลาจองสต็อก (ยกเลิกอัตโนมัติ)", en: "Reservation expired (auto-cancelled)" },
  PAYMENT_SLIP_SUBMITTED: { th: "ลูกค้าอัปโหลดสลิปโอนเงิน", en: "Payment slip submitted" },
  PAYMENT_VERIFIED_PAID: { th: "ยืนยันชำระเงินแล้ว (Paid)", en: "Payment verified as Paid" },
  PAYMENT_MARKED_NEEDS_REVIEW: { th: "ตั้งสถานะสลิปเป็นต้องตรวจสอบเพิ่ม", en: "Payment marked needs review" },
  PAYMENT_REJECTED: { th: "ปฏิเสธสลิปโอนเงิน", en: "Payment slip rejected" },
  FULFILMENT_STATUS_UPDATED: { th: "อัปเดตสถานะจัดส่ง", en: "Fulfilment status updated" },
  SHIPMENT_RECORDED: { th: "บันทึกเลขพัสดุจัดส่ง", en: "Shipment tracking recorded" },
  CUSTOMER_REGISTERED: { th: "ลูกค้าสมัครสมาชิกใหม่", en: "Customer registered" },
  CUSTOMER_PROFILE_UPDATED: { th: "ลูกค้าแก้ไขข้อมูลส่วนตัว", en: "Customer profile updated" },
  CUSTOMER_PASSWORD_CHANGED: { th: "ลูกค้าเปลี่ยนรหัสผ่าน", en: "Customer changed password" },
  CUSTOMER_PASSWORD_RESET_ISSUED: { th: "ออกลิงก์รีเซ็ตรหัสผ่านลูกค้า", en: "Customer reset link issued" },
  CUSTOMER_PASSWORD_RESET_COMPLETED: { th: "ลูกค้าตั้งรหัสผ่านใหม่สำเร็จ", en: "Customer reset password completed" },
  CUSTOMER_ACCOUNT_DELETED_PDPA: { th: "ลบบัญชีลูกค้า (PDPA)", en: "Customer account erased (PDPA)" },
  SHIPPING_SETTINGS_UPDATED: { th: "อัปเดตค่าจัดส่งร้านค้า", en: "Shipping settings updated" },
  PAYMENT_SETTINGS_UPDATED: { th: "อัปเดตข้อมูลการรับชำระเงิน", en: "Payment settings updated" },
  STOREFRONT_SETTINGS_UPDATED: { th: "อัปเดตหน้าแรกและโซเชียล", en: "Storefront & social settings updated" },
  DATA_EXPORTED_ORDERS_CSV: { th: "ส่งออกไฟล์ CSV คำสั่งซื้อ", en: "Exported orders CSV" },
  DATA_EXPORTED_PRODUCTS_CSV: { th: "ส่งออกไฟล์ CSV สินค้า", en: "Exported products CSV" },
};

const ROLE_LABELS: Record<string, { th: string; en: string }> = {
  owner: { th: "เจ้าของร้าน", en: "Owner" },
  store_manager: { th: "ผู้จัดการร้าน", en: "Store Manager" },
  order_fulfilment: { th: "ทีมจัดส่ง", en: "Order Fulfilment" },
  catalogue_editor: { th: "ทีมสินค้า", en: "Catalogue Editor" },
};

function formatPrettyJson(raw: string | null): string | null {
  if (!raw || !raw.trim()) return null;
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}

function getEntityHref(entityType: string, entityId: string, action?: string): string | null {
  if (entityType === "product") {
    return action === "PRODUCT_DELETED" ? "/admin/products" : `/admin/products/${entityId}`;
  }
  if (entityType === "order") return `/admin/orders/${entityId}`;
  if (entityType === "admin_user") return "/admin/users";
  if (entityType === "customer") return "/admin/customers";
  if (entityType === "store_settings" || entityType === "site_setting") return "/admin/settings";
  return null;
}

export function AdminAuditLogTable({
  logs,
  locale = "th",
}: {
  logs: EnrichedAuditLogRow[];
  locale?: AdminLocale;
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const isTh = locale === "th";

  if (logs.length === 0) {
    return (
      <p className="mt-4 text-xs text-[#595959]">
        {isTh
          ? "ยังไม่มีบันทึกกิจกรรมในช่วงเวลาที่เลือก"
          : "No audit events recorded for the selected period."}
      </p>
    );
  }

  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead className="border-b border-[#E2E1DD] font-mono-archival text-[10px] uppercase text-[#595959]">
          <tr>
            <th className="py-2 pr-4">{isTh ? "เวลา (เวลาไทย)" : "Time (UTC+7)"}</th>
            <th className="py-2 pr-4">{isTh ? "การกระทำ" : "Action"}</th>
            <th className="py-2 pr-4">{isTh ? "รายการ" : "Entity"}</th>
            <th className="py-2 pr-4">{isTh ? "ผู้ดำเนินการ" : "Actor"}</th>
            <th className="py-2 text-right">{isTh ? "รายละเอียด" : "Details"}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F2F1ED]">
          {logs.map((log) => {
            const isExpanded = expandedId === log.id;
            const actionLabel = ACTION_LABELS[log.action];
            const roleLabel = log.actor_role_code ? ROLE_LABELS[log.actor_role_code] : null;
            const entityHref = getEntityHref(log.entity_type, log.entity_id, log.action);
            const beforePretty = formatPrettyJson(log.before_json);
            const afterPretty = formatPrettyJson(log.after_json);

            let actorPrimary = log.actor_id;
            let actorSub = log.actor_type;
            if (log.actor_type === "admin") {
              actorPrimary = log.actor_display_name || log.actor_id;
              const roleText = roleLabel
                ? isTh
                  ? roleLabel.th
                  : roleLabel.en
                : log.actor_role_code || (isTh ? "แอดมิน" : "Admin");
              actorSub = log.actor_email ? `${roleText} • ${log.actor_email}` : `${roleText} • ${log.actor_id}`;
            } else if (log.actor_type === "customer") {
              if (log.actor_id === "guest") {
                actorPrimary = isTh ? "ลูกค้าทั่วไป (Guest)" : "Guest Customer";
                actorSub = "guest";
              } else {
                actorPrimary = log.actor_display_name || (isTh ? "สมาชิก" : "Member");
                actorSub = log.actor_email || log.actor_id;
              }
            } else if (log.actor_type === "system") {
              actorPrimary = isTh ? "ระบบอัตโนมัติ (System)" : "System";
              actorSub = log.actor_id;
            }

            return (
              <React.Fragment key={log.id}>
                <tr className={isExpanded ? "bg-[#F7F6F3]" : "hover:bg-[#FAFAFA]"}>
                  <td className="whitespace-nowrap py-2.5 pr-4 font-mono-archival text-[11px] text-[#595959]">
                    {formatBangkokDateTime(log.created_at)}
                  </td>
                  <td className="py-2.5 pr-4">
                    <div className="font-medium text-[#111111]">
                      {actionLabel ? (isTh ? actionLabel.th : actionLabel.en) : log.action}
                    </div>
                    <div className="font-mono-archival text-[10px] text-[#737373]">
                      {log.action}
                    </div>
                  </td>
                  <td className="py-2.5 pr-4 text-[#595959]">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono-archival text-[11px]">
                        {log.entity_type} ({log.entity_id})
                      </span>
                      {entityHref && (
                        <Link
                          href={entityHref}
                          className="font-mono-archival text-[10px] uppercase text-[#111111] underline underline-offset-2 hover:text-[#595959]"
                        >
                          {isTh ? "เปิดดู" : "Open"}
                        </Link>
                      )}
                    </div>
                  </td>
                  <td className="py-2.5 pr-4">
                    <div className="font-medium text-[#111111]">{actorPrimary}</div>
                    <div className="font-mono-archival text-[10px] text-[#737373]">{actorSub}</div>
                  </td>
                  <td className="whitespace-nowrap py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : log.id)}
                      aria-expanded={isExpanded}
                      className="h-7 border border-[#111111] bg-white px-2.5 font-mono-archival text-[10px] uppercase text-[#111111] hover:bg-[#0A0A0A] hover:text-white"
                    >
                      {isExpanded
                        ? isTh
                          ? "ซ่อนรายละเอียด"
                          : "Hide"
                        : isTh
                          ? "ดูรายละเอียด"
                          : "Details"}
                    </button>
                  </td>
                </tr>

                {isExpanded && (
                  <tr className="bg-[#F7F6F3]">
                    <td colSpan={5} className="px-4 py-4">
                      <div className="space-y-3 border border-[#E2E1DD] bg-white p-4">
                        <div className="grid grid-cols-1 gap-2 border-b border-[#E2E1DD] pb-3 font-mono-archival text-[11px] text-[#595959] sm:grid-cols-3">
                          <div>
                            <span className="text-[#111111]">LOG ID:</span> {log.id}
                          </div>
                          <div>
                            <span className="text-[#111111]">ACTOR ID:</span> {log.actor_type}:{log.actor_id}
                          </div>
                          <div>
                            <span className="text-[#111111]">UTC:</span> {log.created_at}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                          <div>
                            <p className="font-mono-archival text-[10px] font-semibold uppercase tracking-[0.08em] text-[#595959]">
                              {isTh ? "ข้อมูลก่อนหน้า (Before)" : "Before Snapshot"}
                            </p>
                            {beforePretty ? (
                              <pre className="mt-1.5 max-h-56 overflow-auto border border-[#E2E1DD] bg-[#FAFAFA] p-3 font-mono-archival text-[11px] text-[#111111]">
                                {beforePretty}
                              </pre>
                            ) : (
                              <p className="mt-1.5 border border-dashed border-[#E2E1DD] bg-[#FAFAFA] p-3 text-[11px] text-[#737373]">
                                {isTh ? "— ไม่มีข้อมูลก่อนหน้า —" : "— No before snapshot —"}
                              </p>
                            )}
                          </div>

                          <div>
                            <p className="font-mono-archival text-[10px] font-semibold uppercase tracking-[0.08em] text-[#595959]">
                              {isTh ? "ข้อมูลหลังดำเนินการ (After)" : "After Snapshot"}
                            </p>
                            {afterPretty ? (
                              <pre className="mt-1.5 max-h-56 overflow-auto border border-[#E2E1DD] bg-[#FAFAFA] p-3 font-mono-archival text-[11px] text-[#111111]">
                                {afterPretty}
                              </pre>
                            ) : (
                              <p className="mt-1.5 border border-dashed border-[#E2E1DD] bg-[#FAFAFA] p-3 text-[11px] text-[#737373]">
                                {isTh ? "— ไม่มีข้อมูลเพิ่มเติม —" : "— No after snapshot —"}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
