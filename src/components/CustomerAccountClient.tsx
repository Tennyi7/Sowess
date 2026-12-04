"use client";

import React, { useActionState, useCallback, useEffect, useState } from "react";
import {
  addCustomerAddressAction,
  changeCustomerPasswordAction,
  deleteCustomerAccountAction,
  deleteCustomerAddressAction,
  setDefaultCustomerAddressAction,
  updateCustomerAddressAction,
  updateCustomerProfileAction,
  type CustomerActionState,
} from "@/app/[locale]/account/actions";
import type { CustomerAddressRow, CustomerProfileRow } from "@/lib/db/customers";
import { getDictionary, type Locale } from "@/lib/i18n";

const INITIAL: CustomerActionState = {};

function InlineAddressEditForm({
  locale,
  address,
  onCancel,
  onSaved,
}: {
  locale: Locale;
  address: CustomerAddressRow;
  onCancel: () => void;
  onSaved: (msg: string) => void;
}) {
  const dict = getDictionary(locale);
  const [state, formAction, pending] = useActionState(
    updateCustomerAddressAction.bind(null, locale),
    INITIAL
  );

  useEffect(() => {
    if (state.success) {
      onSaved(state.success);
    }
  }, [state.success, onSaved]);

  return (
    <form action={formAction} className="space-y-2.5 pt-1">
      <input type="hidden" name="address_id" value={address.id} />
      {state.error && (
        <p role="alert" className="border border-[#8F2D2D] bg-[#F9F2F2] p-2 text-[11px] text-[#8F2D2D]">
          {state.error}
        </p>
      )}
      {state.success && (
        <p role="status" className="border border-[#244D36] bg-[#F1F6F3] p-2 text-[11px] text-[#244D36]">
          {state.success}
        </p>
      )}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <input
          name="label"
          required
          defaultValue={address.label}
          placeholder={dict.account.addressLabel}
          className="h-9 w-full border border-[#E2E1DD] bg-white px-2.5 text-xs focus:border-[#111111] focus:outline-none"
        />
        <input
          name="recipient_name"
          required
          defaultValue={address.recipient_name}
          placeholder={dict.account.recipientName}
          className="h-9 w-full border border-[#E2E1DD] bg-white px-2.5 text-xs focus:border-[#111111] focus:outline-none"
        />
        <input
          name="phone"
          type="tel"
          required
          defaultValue={address.phone}
          placeholder={dict.checkout.phone}
          className="h-9 w-full border border-[#E2E1DD] bg-white px-2.5 text-xs focus:border-[#111111] focus:outline-none"
        />
        <input
          name="postal_code"
          required
          maxLength={5}
          pattern="[0-9]{5}"
          defaultValue={address.postal_code}
          placeholder={dict.checkout.postalCode}
          className="h-9 w-full border border-[#E2E1DD] bg-white px-2.5 font-mono-archival text-xs focus:border-[#111111] focus:outline-none"
        />
      </div>
      <input
        name="address_line"
        required
        defaultValue={address.address_line}
        placeholder={dict.checkout.addressLine}
        className="h-9 w-full border border-[#E2E1DD] bg-white px-2.5 text-xs focus:border-[#111111] focus:outline-none"
      />
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <input
          name="subdistrict"
          required
          defaultValue={address.subdistrict}
          placeholder={dict.checkout.subdistrict}
          className="h-9 w-full border border-[#E2E1DD] bg-white px-2.5 text-xs focus:border-[#111111] focus:outline-none"
        />
        <input
          name="district"
          required
          defaultValue={address.district}
          placeholder={dict.checkout.district}
          className="h-9 w-full border border-[#E2E1DD] bg-white px-2.5 text-xs focus:border-[#111111] focus:outline-none"
        />
        <input
          name="province"
          required
          defaultValue={address.province}
          placeholder={dict.checkout.province}
          className="h-9 w-full border border-[#E2E1DD] bg-white px-2.5 text-xs focus:border-[#111111] focus:outline-none"
        />
      </div>
      <label className="flex items-center gap-2 text-[11px] text-[#111111] cursor-pointer">
        <input
          type="checkbox"
          name="is_default"
          defaultChecked={address.is_default === 1}
          className="h-3.5 w-3.5 accent-[#0A0A0A]"
        />
        <span>{dict.account.setDefault}</span>
      </label>
      <div className="flex items-center gap-2 pt-1">
        <button
          type="submit"
          disabled={pending}
          className="h-8 bg-[#0A0A0A] px-3 font-mono-archival text-[10px] tracking-[0.12em] uppercase text-white hover:bg-[#222222] disabled:bg-[#ECEBE8] disabled:text-[#8C8C8C]"
        >
          {pending ? "..." : dict.account.saveChangesBtn}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="h-8 border border-[#E2E1DD] bg-white px-3 font-mono-archival text-[10px] tracking-[0.12em] uppercase text-[#595959] hover:border-[#111111] hover:text-[#111111]"
        >
          {dict.account.cancelBtn}
        </button>
      </div>
    </form>
  );
}

export function CustomerAccountClient({
  locale,
  profile,
  addresses,
}: {
  locale: Locale;
  profile: CustomerProfileRow;
  addresses: CustomerAddressRow[];
}) {
  const dict = getDictionary(locale);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [confirmDeleteAddressId, setConfirmDeleteAddressId] = useState<string | null>(null);
  const [editAddressNotice, setEditAddressNotice] = useState<string | null>(null);

  const handleCancelEdit = useCallback(() => {
    setEditingAddressId(null);
  }, []);

  const handleAddressSaved = useCallback((msg: string) => {
    setEditingAddressId(null);
    setEditAddressNotice(msg);
  }, []);

  const [profileState, profileAction, profilePending] = useActionState(
    updateCustomerProfileAction.bind(null, locale),
    INITIAL
  );
  const [addrState, addrAction, addrPending] = useActionState(
    addCustomerAddressAction.bind(null, locale),
    INITIAL
  );
  const [pwState, pwAction, pwPending] = useActionState(
    changeCustomerPasswordAction.bind(null, locale),
    INITIAL
  );
  const [delState, delAction, delPending] = useActionState(
    deleteCustomerAccountAction.bind(null, locale),
    INITIAL
  );

  return (
    <div className="space-y-10">
      {/* 1. Profile Section */}
      <section className="border border-[#E2E1DD] bg-white p-6">
        <h2 className="font-mono-archival text-xs font-semibold tracking-[0.12em] uppercase border-b border-[#E2E1DD] pb-3">
          {dict.account.profileTab}
        </h2>
        {profileState.error && (
          <p role="alert" className="mt-4 border border-[#8F2D2D] bg-[#F9F2F2] p-3 text-xs text-[#8F2D2D]">
            {profileState.error}
          </p>
        )}
        {profileState.success && (
          <p role="status" className="mt-4 border border-[#244D36] bg-[#F1F6F3] p-3 text-xs text-[#244D36]">
            {profileState.success}
          </p>
        )}
        <form action={profileAction} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="acct-email" className="block text-xs text-[#595959]">
              {dict.account.email}
            </label>
            <input
              id="acct-email"
              type="email"
              value={profile.email}
              disabled
              className="mt-1 h-11 w-full border border-[#E2E1DD] bg-[#F7F6F3] px-3 text-sm text-[#595959]"
            />
          </div>
          <div>
            <label htmlFor="acct-fullname" className="block text-xs text-[#595959]">
              {dict.account.fullName}
            </label>
            <input
              id="acct-fullname"
              name="full_name"
              required
              defaultValue={profile.full_name}
              className="mt-1 h-11 w-full border border-[#E2E1DD] bg-white px-3 text-sm focus:border-[#111111] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="acct-phone" className="block text-xs text-[#595959]">
              {dict.account.phoneOptional}
            </label>
            <input
              id="acct-phone"
              name="phone"
              type="tel"
              defaultValue={profile.phone}
              placeholder="08X-XXX-XXXX"
              className="mt-1 h-11 w-full border border-[#E2E1DD] bg-white px-3 text-sm focus:border-[#111111] focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={profilePending}
              className="h-11 bg-[#0A0A0A] px-6 font-mono-archival text-[11px] font-medium tracking-[0.14em] uppercase text-[#FAFAFA] hover:bg-[#222222] disabled:bg-[#ECEBE8] disabled:text-[#8C8C8C]"
            >
              {profilePending ? "..." : dict.account.saveProfileBtn}
            </button>
          </div>
        </form>
      </section>

      {/* 2. Saved Thailand Shipping Addresses */}
      <section className="border border-[#E2E1DD] bg-white p-6 space-y-6">
        <h2 className="font-mono-archival text-xs font-semibold tracking-[0.12em] uppercase border-b border-[#E2E1DD] pb-3">
          {dict.account.savedAddressesHeading} ({addresses.length})
        </h2>

        {editAddressNotice && (
          <p role="status" className="border border-[#244D36] bg-[#F1F6F3] p-3 text-xs text-[#244D36]">
            {editAddressNotice}
          </p>
        )}

        {addresses.length === 0 ? (
          <p className="text-xs text-[#595959]">{dict.account.noAddresses}</p>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {addresses.map((addr) => (
              <div
                key={addr.id}
                className={`border p-4 text-xs space-y-1.5 ${
                  addr.is_default === 1
                    ? "border-[#111111] bg-[#F7F6F3]"
                    : "border-[#E2E1DD] bg-white"
                }`}
              >
                {editingAddressId === addr.id ? (
                  <InlineAddressEditForm
                    locale={locale}
                    address={addr}
                    onCancel={handleCancelEdit}
                    onSaved={handleAddressSaved}
                  />
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-archival text-[11px] font-semibold uppercase text-[#111111]">
                        {addr.label}
                      </span>
                      {addr.is_default === 1 && (
                        <span className="bg-[#0A0A0A] px-2 py-0.5 font-mono-archival text-[9px] tracking-[0.12em] uppercase text-white">
                          {dict.account.defaultBadge}
                        </span>
                      )}
                    </div>
                    <p className="font-medium text-sm text-[#111111]">{addr.recipient_name}</p>
                    <p className="text-[#595959]">{addr.phone}</p>
                    <p className="leading-relaxed text-[#111111]">
                      {addr.address_line}
                      <br />
                      {addr.subdistrict}, {addr.district}
                      <br />
                      {addr.province} {addr.postal_code}
                    </p>
                    <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#E2E1DD]">
                      <button
                        type="button"
                        onClick={() => setEditingAddressId(addr.id)}
                        className="font-mono-archival text-[10px] tracking-[0.1em] uppercase text-[#111111] underline underline-offset-4 hover:text-[#595959]"
                      >
                        {dict.account.editBtn}
                      </button>
                      {addr.is_default !== 1 && (
                        <form action={setDefaultCustomerAddressAction.bind(null, locale)}>
                          <input type="hidden" name="address_id" value={addr.id} />
                          <button
                            type="submit"
                            className="font-mono-archival text-[10px] tracking-[0.1em] uppercase text-[#111111] underline underline-offset-4 hover:text-[#595959]"
                          >
                            {dict.account.setDefault}
                          </button>
                        </form>
                      )}
                      {confirmDeleteAddressId === addr.id ? (
                        <div className="inline-flex items-center gap-2">
                          <form action={deleteCustomerAddressAction.bind(null, locale)}>
                            <input type="hidden" name="address_id" value={addr.id} />
                            <button
                              type="submit"
                              className="font-mono-archival text-[10px] tracking-[0.1em] uppercase bg-[#8F2D2D] px-2 py-0.5 text-white hover:bg-[#702020]"
                            >
                              {locale === "th" ? "ยืนยันลบ" : "Confirm Delete"}
                            </button>
                          </form>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteAddressId(null)}
                            className="font-mono-archival text-[10px] tracking-[0.1em] uppercase text-[#595959] hover:text-[#111111]"
                          >
                            {dict.account.cancelBtn}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteAddressId(addr.id)}
                          className="font-mono-archival text-[10px] tracking-[0.1em] uppercase text-[#8F2D2D] hover:underline underline-offset-4"
                        >
                          {dict.account.deleteBtn}
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Add New Address Form */}
        <div className="border-t border-[#E2E1DD] pt-6">
          <h3 className="font-mono-archival text-[11px] font-semibold tracking-[0.12em] uppercase text-[#111111]">
            {dict.account.addAddressHeading}
          </h3>
          {addrState.error && (
            <p role="alert" className="mt-3 border border-[#8F2D2D] bg-[#F9F2F2] p-3 text-xs text-[#8F2D2D]">
              {addrState.error}
            </p>
          )}
          {addrState.success && (
            <p role="status" className="mt-3 border border-[#244D36] bg-[#F1F6F3] p-3 text-xs text-[#244D36]">
              {addrState.success}
            </p>
          )}
          <form action={addrAction} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="add-addr-label" className="block text-xs text-[#595959]">
                {dict.account.addressLabel}
              </label>
              <input
                id="add-addr-label"
                name="label"
                required
                defaultValue={locale === "th" ? "บ้าน" : "Home"}
                className="mt-1 h-10 w-full border border-[#E2E1DD] bg-white px-3 text-xs focus:border-[#111111] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="add-addr-recipient" className="block text-xs text-[#595959]">
                {dict.account.recipientName}
              </label>
              <input
                id="add-addr-recipient"
                name="recipient_name"
                required
                defaultValue={profile.full_name}
                className="mt-1 h-10 w-full border border-[#E2E1DD] bg-white px-3 text-xs focus:border-[#111111] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="add-addr-phone" className="block text-xs text-[#595959]">
                {dict.checkout.phone}
              </label>
              <input
                id="add-addr-phone"
                name="phone"
                type="tel"
                required
                defaultValue={profile.phone}
                placeholder="08X-XXX-XXXX"
                className="mt-1 h-10 w-full border border-[#E2E1DD] bg-white px-3 text-xs focus:border-[#111111] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="add-addr-postal" className="block text-xs text-[#595959]">
                {dict.checkout.postalCode}
              </label>
              <input
                id="add-addr-postal"
                name="postal_code"
                required
                maxLength={5}
                pattern="[0-9]{5}"
                placeholder="10110"
                className="mt-1 h-10 w-full border border-[#E2E1DD] bg-white px-3 text-xs font-mono-archival focus:border-[#111111] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="add-addr-line" className="block text-xs text-[#595959]">
                {dict.checkout.addressLine}
              </label>
              <input
                id="add-addr-line"
                name="address_line"
                required
                className="mt-1 h-10 w-full border border-[#E2E1DD] bg-white px-3 text-xs focus:border-[#111111] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="add-addr-subdistrict" className="block text-xs text-[#595959]">
                {dict.checkout.subdistrict}
              </label>
              <input
                id="add-addr-subdistrict"
                name="subdistrict"
                required
                className="mt-1 h-10 w-full border border-[#E2E1DD] bg-white px-3 text-xs focus:border-[#111111] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="add-addr-district" className="block text-xs text-[#595959]">
                {dict.checkout.district}
              </label>
              <input
                id="add-addr-district"
                name="district"
                required
                className="mt-1 h-10 w-full border border-[#E2E1DD] bg-white px-3 text-xs focus:border-[#111111] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="add-addr-province" className="block text-xs text-[#595959]">
                {dict.checkout.province}
              </label>
              <input
                id="add-addr-province"
                name="province"
                required
                className="mt-1 h-10 w-full border border-[#E2E1DD] bg-white px-3 text-xs focus:border-[#111111] focus:outline-none"
              />
            </div>
            <div className="flex items-end">
              <label className="flex items-center gap-2 text-xs text-[#111111] cursor-pointer h-10">
                <input
                  type="checkbox"
                  name="is_default"
                  defaultChecked={addresses.length === 0}
                  className="h-4 w-4 accent-[#0A0A0A]"
                />
                <span>{dict.account.setDefault}</span>
              </label>
            </div>
            <div className="sm:col-span-2 pt-1">
              <button
                type="submit"
                disabled={addrPending}
                className="h-11 bg-[#0A0A0A] px-6 font-mono-archival text-[11px] font-medium tracking-[0.14em] uppercase text-[#FAFAFA] hover:bg-[#222222] disabled:bg-[#ECEBE8] disabled:text-[#8C8C8C]"
              >
                {addrPending ? "..." : dict.account.addAddressBtn}
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* 3. Security: Change Password */}
      <section className="border border-[#E2E1DD] bg-white p-6">
        <h2 className="font-mono-archival text-xs font-semibold tracking-[0.12em] uppercase border-b border-[#E2E1DD] pb-3">
          {dict.account.changePasswordHeading}
        </h2>
        {pwState.error && (
          <p role="alert" className="mt-4 border border-[#8F2D2D] bg-[#F9F2F2] p-3 text-xs text-[#8F2D2D]">
            {pwState.error}
          </p>
        )}
        {pwState.success && (
          <p role="status" className="mt-4 border border-[#244D36] bg-[#F1F6F3] p-3 text-xs text-[#244D36]">
            {pwState.success}
          </p>
        )}
        <form action={pwAction} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="acct-cur-pw" className="block text-xs text-[#595959]">
              {dict.account.currentPassword}
            </label>
            <input
              id="acct-cur-pw"
              name="current_password"
              type="password"
              required
              autoComplete="current-password"
              className="mt-1 h-11 w-full border border-[#E2E1DD] bg-white px-3 text-sm focus:border-[#111111] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="acct-new-pw" className="block text-xs text-[#595959]">
              {dict.account.newPassword}
            </label>
            <input
              id="acct-new-pw"
              name="new_password"
              type="password"
              required
              minLength={12}
              autoComplete="new-password"
              className="mt-1 h-11 w-full border border-[#E2E1DD] bg-white px-3 text-sm focus:border-[#111111] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="acct-confirm-pw" className="block text-xs text-[#595959]">
              {dict.account.confirmPassword}
            </label>
            <input
              id="acct-confirm-pw"
              name="confirm_password"
              type="password"
              required
              minLength={12}
              autoComplete="new-password"
              className="mt-1 h-11 w-full border border-[#E2E1DD] bg-white px-3 text-sm focus:border-[#111111] focus:outline-none"
            />
          </div>
          <div className="sm:col-span-3 space-y-2">
            <p className="text-[11px] text-[#595959]">{dict.account.passwordHint}</p>
            <button
              type="submit"
              disabled={pwPending}
              className="h-11 bg-[#0A0A0A] px-6 font-mono-archival text-[11px] font-medium tracking-[0.14em] uppercase text-[#FAFAFA] hover:bg-[#222222] disabled:bg-[#ECEBE8] disabled:text-[#8C8C8C]"
            >
              {pwPending ? "..." : dict.account.changePasswordBtn}
            </button>
          </div>
        </form>
      </section>

      {/* 4. PDPA Account Erasure */}
      <section className="border border-[#8F2D2D]/40 bg-[#F9F2F2]/40 p-6">
        <h2 className="font-mono-archival text-xs font-semibold tracking-[0.12em] uppercase text-[#8F2D2D] border-b border-[#8F2D2D]/20 pb-3">
          {dict.account.deleteAccountHeading}
        </h2>
        <p className="mt-3 text-xs leading-relaxed text-[#595959]">
          {dict.account.deleteAccountWarning}
        </p>
        {delState.error && (
          <p role="alert" className="mt-4 border border-[#8F2D2D] bg-[#F9F2F2] p-3 text-xs text-[#8F2D2D]">
            {delState.error}
          </p>
        )}
        <form action={delAction} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3 items-end">
          <div>
            <label htmlFor="acct-del-pw" className="block text-xs text-[#595959]">
              {dict.account.currentPassword}
            </label>
            <input
              id="acct-del-pw"
              name="current_password"
              type="password"
              required
              className="mt-1 h-10 w-full border border-[#E2E1DD] bg-white px-3 text-xs focus:border-[#8F2D2D] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="acct-del-phrase" className="block text-xs text-[#595959]">
              {dict.account.deleteAccountPhrase}
            </label>
            <input
              id="acct-del-phrase"
              name="confirm_phrase"
              type="text"
              required
              placeholder="DELETE"
              className="mt-1 h-10 w-full border border-[#E2E1DD] bg-white px-3 font-mono-archival text-xs focus:border-[#8F2D2D] focus:outline-none"
            />
          </div>
          <div>
            <button
              type="submit"
              disabled={delPending}
              className="h-10 w-full border border-[#8F2D2D] bg-white px-4 font-mono-archival text-[10px] font-medium tracking-[0.12em] uppercase text-[#8F2D2D] hover:bg-[#8F2D2D] hover:text-white transition-colors"
            >
              {delPending ? "..." : dict.account.deleteAccountBtn}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
