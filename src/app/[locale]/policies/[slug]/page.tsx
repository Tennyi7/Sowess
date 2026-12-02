import React from "react";
import { notFound } from "next/navigation";
import { getDictionary, isLocale, type Locale } from "@/lib/i18n";

const VALID_POLICIES = ["privacy", "terms", "shipping", "preorder", "returns"] as const;
type PolicySlug = (typeof VALID_POLICIES)[number];

interface PolicySection {
  heading: string;
  body: string;
}

function getDraftPolicySections(locale: Locale, slug: PolicySlug): PolicySection[] {
  const isTh = locale === "th";

  if (slug === "privacy") {
    return isTh
      ? [
          {
            heading: "1. ข้อมูลส่วนบุคคลที่เราจัดเก็บ (Data Minimization)",
            body: "SOWESS BKK จัดเก็บเฉพาะข้อมูลที่จำเป็นต่อการดำเนินการคำสั่งซื้อและการจัดส่ง ได้แก่ ชื่อ-นามสกุล, เบอร์โทรศัพท์, อีเมล, ที่อยู่จัดส่งในประเทศไทย และหลักฐานการโอนเงิน (สลิป) หากลูกค้าเลือกสมัครสมาชิก (ไม่บังคับ) ระบบจะจัดเก็บอีเมล ชื่อ เบอร์โทร ที่อยู่ที่บันทึกไว้ และรหัสผ่านในรูปแบบแฮช (PBKDF2-SHA256) โดยไม่มีการจัดเก็บข้อมูลบัตรเครดิตหรือคุกกี้ติดตามโฆษณาบุคคลที่สาม",
          },
          {
            heading: "2. การจัดเก็บสลิปโอนเงินอย่างปลอดภัย",
            body: "สลิปการโอนเงินที่ลูกค้าอัปโหลดถูกจัดเก็บในพื้นที่ส่วนตัว (Private Storage) เข้าถึงได้เฉพาะแอดมินที่ได้รับสิทธิ์และเจ้าของคำสั่งซื้อผ่านโทเค็นส่วนตัวหรือบัญชีสมาชิกเจ้าของออเดอร์เท่านั้น",
          },
          {
            heading: "3. สิทธิของเจ้าของข้อมูลตาม พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล (PDPA)",
            body: "สมาชิกสามารถแก้ไขข้อมูลส่วนตัว ที่อยู่จัดส่ง หรือลบบัญชีสมาชิกได้ด้วยตนเองที่หน้าบัญชีของฉัน (My Account) และลูกค้าทุกคนสามารถติดต่อขอเข้าถึง แก้ไข หรือลบข้อมูลผ่านช่องทางทางการของ SOWESS BKK (@sowess.bkk) [รอเจ้าของแบรนด์ยืนยันระยะเวลาเก็บรักษาและอีเมลผู้ควบคุมข้อมูลก่อนเปิดขายจริง]",
          },
        ]
      : [
          {
            heading: "1. Personal Data Collected (Data Minimization)",
            body: "SOWESS BKK collects only the minimum details needed to fulfil orders: full name, phone number, email, Thailand shipping address, and uploaded bank transfer slips. If you choose optional Customer Membership, we also store your email, profile, saved addresses, and a PBKDF2-SHA256 hashed password (never plaintext). We do not store payment card data or third-party advertising tracking cookies.",
          },
          {
            heading: "2. Private Payment Evidence Storage",
            body: "Uploaded payment slips are stored in private restricted storage accessible only to authorized SOWESS BKK admins and the order owner (via guest access token or authenticated member session).",
          },
          {
            heading: "3. Your Rights Under Thai PDPA",
            body: "Members can edit their profile, manage saved addresses, or permanently delete/anonymize their account directly in My Account. All customers may also request access, correction, or deletion via SOWESS BKK official Instagram (@sowess.bkk). [Owner to confirm exact retention period and formal data-controller contact prior to public launch.]",
          },
        ];
  }

  if (slug === "terms") {
    return isTh
      ? [
          {
            heading: "1. การสั่งซื้อและการคำนวณราคา",
            body: "ลูกค้าสามารถสั่งซื้อแบบไม่สมัครสมาชิก (Guest Checkout) ราคาสินค้าทั้งหมดแสดงเป็นเงินบาท (THB) และตรวจสอบซ้ำฝั่งเซิร์ฟเวอร์ทุกครั้ง ณ เวลาที่ยืนยันคำสั่งซื้อ",
          },
          {
            heading: "2. การชำระเงินและการตรวจยอด",
            body: "รองรับการโอนเงินผ่านธนาคารและ PromptPay QR ของแบรนด์ การอัปโหลดสลิปเป็นเพียงหลักฐานเพื่อรอตรวจสอบ คำสั่งซื้อจะสมบูรณ์เมื่อแอดมินตรวจสอบยอดเงินเข้าบัญชีจริงและเปลี่ยนสถานะเป็นชำระเงินแล้ว (Paid)",
          },
          {
            heading: "3. ช่องทางติดต่ออย่างเป็นทางการ",
            body: "Instagram ทางการ: https://www.instagram.com/sowess.bkk/ [รอเจ้าของแบรนด์เติมรายละเอียดธุรกิจ/นิติบุคคลและช่องทางซัพพอร์ตเพิ่มเติมก่อนเปิดขายจริง]",
          },
        ]
      : [
          {
            heading: "1. Ordering & Pricing",
            body: "Orders are placed via Guest Checkout. All prices are displayed in Thai Baht (THB) and strictly revalidated on the server at checkout.",
          },
          {
            heading: "2. Manual Bank Transfer & Verification",
            body: "Uploading a payment slip submits evidence for manual review and does not constitute confirmed payment. An order is marked Paid only after an authorized SOWESS BKK admin verifies actual bank receipt.",
          },
          {
            heading: "3. Official Contact",
            body: "Official Instagram: https://www.instagram.com/sowess.bkk/ [Owner to add formal business/support contact details before public launch.]",
          },
        ];
  }

  if (slug === "shipping") {
    return isTh
      ? [
          {
            heading: "1. อัตราค่าจัดส่งและขนส่ง",
            body: "อัตราค่าจัดส่งจะแสดงชัดเจนที่หน้า Checkout ก่อนยืนยันคำสั่งซื้อ [รอเจ้าของแบรนด์ยืนยันอัตราค่าส่งเหมาจ่าย, พื้นที่จัดส่ง และระยะเวลาเตรียมจัดส่งก่อนเปิดขายจริง]",
          },
          {
            heading: "2. กติกาตะกร้าผสม (พร้อมส่ง + พรีออเดอร์)",
            body: "หากคำสั่งซื้อมีทั้งสินค้าพร้อมส่งและสินค้าพรีออเดอร์รวมอยู่ในออเดอร์เดียวกัน สินค้าทั้งหมดจะจัดส่งพร้อมกันเมื่อสินค้าพรีออเดอร์พร้อมจัดส่ง",
          },
          {
            heading: "3. การติดตามพัสดุ",
            body: "เมื่อจัดส่งสินค้าแล้ว แอดมินจะบันทึกชื่อบริษัทขนส่งและเลขพัสดุ ลูกค้าสามารถตรวจสอบได้ผ่านลิงก์ติดตามออเดอร์ส่วนตัว",
          },
        ]
      : [
          {
            heading: "1. Shipping Fees & Carriers",
            body: "Applicable shipping fees are displayed clearly before order confirmation. [Owner to confirm flat shipping fee, delivery areas, and dispatch handling time before public launch.]",
          },
          {
            heading: "2. Mixed Cart Policy (Ready-to-Ship + Pre-Order)",
            body: "Orders containing both ready-to-ship and pre-order items will ship together in a single shipment once the pre-order items are ready.",
          },
          {
            heading: "3. Order Tracking",
            body: "Once shipped, carrier name and tracking number appear on your private guest order tracking page.",
          },
        ];
  }

  if (slug === "preorder") {
    return isTh
      ? [
          {
            heading: "1. รอบจัดส่งโดยประมาณ",
            body: "สินค้าพรีออเดอร์แต่ละรายการจะระบุช่วงเวลาจัดส่งโดยประมาณไว้ชัดเจนในหน้ารายละเอียดสินค้าและบันทึกไว้ในคำสั่งซื้อ ช่วงเวลาดังกล่าวเป็นการประมาณการและอาจปรับเปลี่ยนได้ตามรอบการผลิตจริง",
          },
          {
            heading: "2. โควต้าและการรวมจัดส่ง",
            body: "สินค้าพรีออเดอร์บางรายการอาจจำกัดจำนวนต่อรอบ และหากสั่งรวมกับสินค้าพร้อมส่งจะจัดส่งพร้อมกันทั้งหมดเมื่อสินค้าพรีออเดอร์พร้อม [รอเจ้าของแบรนด์ยืนยันเงื่อนไขการยกเลิกหรือคืนเงินสินค้าพรีออเดอร์ก่อนเปิดขายจริง]",
          },
        ]
      : [
          {
            heading: "1. Estimated Dispatch Window",
            body: "Each pre-order item states an estimated dispatch window on the product page and saves it on your order snapshot. Dispatch dates are estimates subject to production schedules.",
          },
          {
            heading: "2. Allocation & Combined Shipping",
            body: "Pre-order quantities may be capped per batch. Mixed carts with ready-to-ship pieces ship together once pre-order items are ready. [Owner to confirm pre-order cancellation/refund rules before public launch.]",
          },
        ];
  }

  return isTh
    ? [
        {
          heading: "1. การยกเลิกอัตโนมัติเมื่อเกินกำหนดชำระเงิน 2 ชั่วโมง",
          body: "คำสั่งซื้อที่ยังไม่ชำระเงินจะจองสต็อกสินค้าพร้อมส่งไว้เป็นเวลา 2 ชั่วโมง หากเกินกำหนดโดยไม่มียืนยันชำระเงิน ระบบจะยกเลิกคำสั่งซื้อและคืนสต็อกอัตโนมัติ",
        },
        {
          heading: "2. การเปลี่ยนและคืนสินค้า",
          body: "[รอเจ้าของแบรนด์ระบุเงื่อนไขการเปลี่ยนไซส์ การเคลมสินค้ามีตำหนิ ระยะเวลาการแจ้ง และกติกาการคืนเงินอย่างชัดเจนก่อนเปิดขายจริง]",
        },
      ]
    : [
        {
          heading: "1. Automatic Expiry After 2 Hours",
          body: "Unpaid ready-to-ship stock is reserved for 2 hours after order confirmation. Orders remaining unpaid after 2 hours are automatically cancelled and reserved stock is released.",
        },
        {
          heading: "2. Returns, Exchanges & Refunds",
          body: "[Owner to supply exact return/exchange window, defect claim procedure, and refund terms prior to public launch.]",
        },
      ];
}

export default async function PolicyPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!isLocale(locale) || !VALID_POLICIES.includes(slug as PolicySlug)) {
    notFound();
  }

  const dict = getDictionary(locale);
  const titles: Record<PolicySlug, string> = {
    privacy: dict.footer.privacy,
    terms: dict.footer.terms,
    shipping: dict.footer.shipping,
    preorder: dict.footer.preOrderPolicy,
    returns: dict.footer.returns,
  };

  const sections = getDraftPolicySections(locale, slug as PolicySlug);

  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-8 sm:py-20">
      <p className="font-mono-archival text-[11px] tracking-[0.14em] uppercase text-[#595959]">
        SOWESS BKK — POLICY DRAFT (REVIEW REQUIRED)
      </p>
      <h1 className="mt-3 font-display text-2xl sm:text-3xl font-semibold uppercase tracking-[0.02em] text-[#111111]">
        {titles[slug as PolicySlug]}
      </h1>

      <div className="mt-6 border border-[#111111] bg-[#F7F6F3] p-4 text-xs leading-relaxed text-[#111111]">
        {dict.policyPlaceholderNotice}
      </div>

      <div className="mt-8 space-y-6">
        {sections.map((sec) => (
          <section key={sec.heading} className="border-b border-[#E2E1DD] pb-6">
            <h2 className="font-display text-base font-semibold text-[#111111]">{sec.heading}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#595959]">{sec.body}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
