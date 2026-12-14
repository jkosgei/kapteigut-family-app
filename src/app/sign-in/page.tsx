"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { normalizePhone } from "@/lib/phone";

export default function SignIn() {
  const router = useRouter();
  const [phoneInput, setPhoneInput] = useState("");
  const [phone, setPhone] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function sendCode(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    const normalized = normalizePhone(phoneInput);
    if (!normalized) {
      setError("Enter a phone number such as 0712 345 678 or +254 712 345 678.");
      return;
    }
    setBusy(true);
    const { error } = await createClient().auth.signInWithOtp({ phone: normalized });
    setBusy(false);
    if (error) setError(error.message);
    else setPhone(normalized);
  }

  async function verifyCode(event: React.FormEvent) {
    event.preventDefault();
    if (!phone) return;
    setError(null);
    setBusy(true);
    const { error } = await createClient().auth.verifyOtp({
      phone,
      token: code.trim(),
      type: "sms",
    });
    setBusy(false);
    if (error) {
      setError(error.message);
      return;
    }
    router.replace("/home");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-sm space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Sign in</h1>
        <p className="mt-1 text-sm text-stone-600">
          For Kapteigut family members only. We text you a code to sign in.
        </p>
      </div>

      {!phone ? (
        <form onSubmit={sendCode} className="space-y-4">
          <label className="block">
            <span className="text-sm font-medium">Phone number</span>
            <input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              placeholder="0712 345 678"
              className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2"
              required
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-md bg-emerald-800 px-4 py-2 font-medium text-white disabled:opacity-60"
          >
            {busy ? "Sending..." : "Text me a code"}
          </button>
        </form>
      ) : (
        <form onSubmit={verifyCode} className="space-y-4">
          <p className="text-sm text-stone-600">We sent a code to {phone}.</p>
          <label className="block">
            <span className="text-sm font-medium">Code</span>
            <input
              inputMode="numeric"
              autoComplete="one-time-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="mt-1 w-full rounded-md border border-stone-300 px-3 py-2 tracking-widest"
              required
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-md bg-emerald-800 px-4 py-2 font-medium text-white disabled:opacity-60"
          >
            {busy ? "Checking..." : "Sign in"}
          </button>
          <button
            type="button"
            onClick={() => {
              setPhone(null);
              setCode("");
            }}
            className="w-full text-sm text-stone-600 underline"
          >
            Use a different number
          </button>
        </form>
      )}

      {error && <p className="text-sm text-red-700">{error}</p>}
    </div>
  );
}
