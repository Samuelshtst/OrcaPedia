"use client";

import { ChangeEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  ChevronRight,
  CircleAlert,
  Eye,
  EyeOff,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { BrandLogo } from "@/modules/landing_page/components/brand-logo";
import { OtpInboxToast } from "@/shared/components/otp-inbox-toast";
import { LegalDocumentModal } from "@/shared/components/legal-document-modal";
import type { LegalDocKey } from "@/shared/lib/legal-documents";
import { isPrototypeMode } from "@/shared/lib/app-mode";

type Errors = {
  fullName?: string;
  contact?: string;
  password?: string;
  confirmation?: string;
  terms?: string;
  privacy?: string;
  otp?: string;
};

const OTP_CODE = "123456";

export function RegistrationPage() {
  const isPrototype = isPrototypeMode();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [fullName, setFullName] = useState("");
  const [contact, setContact] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [notice, setNotice] = useState<"active" | "pending" | null>(null);
  const [systemError, setSystemError] = useState<string | null>(null);
  const [alreadySignedIn, setAlreadySignedIn] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverUserId, setServerUserId] = useState<string | null>(null);
  const [serverChallengeId, setServerChallengeId] = useState<string | null>(null);
  const [maskedContact, setMaskedContact] = useState<string>("");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [cooldown, setCooldown] = useState(0);
  const [attemptsLeft, setAttemptsLeft] = useState(5);
  const [demoNotice, setDemoNotice] = useState(true);
  const [otpToastOpen, setOtpToastOpen] = useState(false);
  const [legalModal, setLegalModal] = useState<LegalDocKey | null>(null);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/session")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.authenticated) setAlreadySignedIn(true);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (step !== 2) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((value) => (value > 0 ? value - 1 : 0));
      setCooldown((value) => (value > 0 ? value - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [step]);

  useEffect(() => {
    if (step !== 2 || isPrototype) {
      setOtpToastOpen(false);
      return;
    }
    const toastTimer = window.setTimeout(() => {
      setOtpToastOpen(true);
    }, 700);
    return () => window.clearTimeout(toastTimer);
  }, [step, isPrototype]);

  const normalizedContact = contact.trim();
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedContact);
  const isPhone = /^(\+62|62|0)8\d{8,11}$/.test(normalizedContact.replace(/\s/g, ""));
  const contactType = isEmail ? "Email" : isPhone ? "Nomor HP" : null;
  const passwordRules = {
    length: password.length >= 8,
    letter: /[A-Za-z]/.test(password),
    number: /\d/.test(password),
  };

  const formatTime = (value: number) =>
    `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`;

  const formatMaskedLocal = (raw: string) => {
    const trimmed = raw.trim();
    if (trimmed.includes("@")) {
      const [local, domain] = trimmed.split("@");
      return `${local.slice(0, 2)}***@${domain}`;
    }
    return trimmed.length > 6 ? `${trimmed.slice(0, 4)}****${trimmed.slice(-3)}` : "08***";
  };

  const validateData = async () => {
    const nextErrors: Errors = {};
    if (!fullName.trim()) nextErrors.fullName = "Nama lengkap wajib diisi.";
    if (!normalizedContact || (!isEmail && !isPhone)) {
      nextErrors.contact =
        "Format email atau nomor HP belum sesuai. Contoh: nama@email.com atau 0812xxxxxxxx.";
    }
    if (!passwordRules.length || !passwordRules.letter || !passwordRules.number) {
      nextErrors.password = "Kata sandi belum memenuhi aturan di bawah.";
    }
    if (confirmation !== password) nextErrors.confirmation = "Konfirmasi kata sandi belum sama.";
    if (!termsAccepted) nextErrors.terms = "Centang persetujuan ini untuk melanjutkan.";
    if (!privacyAccepted) nextErrors.privacy = "Centang pengakuan privasi ini untuk melanjutkan.";

    setErrors(nextErrors);
    setSystemError(null);
    if (Object.keys(nextErrors).length > 0) {
      window.setTimeout(() => {
        document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      }, 0);
      return;
    }

    if (normalizedContact.toLowerCase().includes("gagal")) {
      setSystemError("Registrasi belum selesai karena gangguan sistem sementara. Silakan coba lagi.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          contact: normalizedContact,
          password,
          acceptTerms: true,
          acceptPrivacy: true,
          documentVersion: "v1.0",
        }),
      });
      const data = await res.json();

      if (res.status === 409 || data.code === "CONTACT_ALREADY_REGISTERED") {
        setNotice("active");
        return;
      }

      if (!res.ok || !data.ok) {
        if (data.code === "VALIDATION_ERROR") {
          setErrors({ password: data.message });
        } else {
          setSystemError(data.message ?? "Registrasi belum selesai. Silakan coba lagi.");
        }
        return;
      }

      setServerUserId(data.userId ?? null);
      setServerChallengeId(data.challengeId ?? null);
      setMaskedContact(data.maskedContact ?? formatMaskedLocal(normalizedContact));

      if (data.resumedPending) {
        setNotice("pending");
        return;
      }

      setNotice(null);
      setStep(2);
      setSecondsLeft(300);
      setCooldown(60);
      setAttemptsLeft(5);
      setOtp(["", "", "", "", "", ""]);
      setDemoNotice(true);
    } catch {
      setSystemError("Registrasi belum selesai karena gangguan jaringan. Silakan coba lagi.");
    } finally {
      setSubmitting(false);
    }
  };

  const updateOtp = (index: number, value: string) => {
    const digit = value.replace(/\D/g, "").slice(-1);
    setOtp((current) => current.map((item, itemIndex) => (itemIndex === index ? digit : item)));
    setErrors((current) => ({ ...current, otp: undefined }));
    if (digit && index < 5) otpRefs.current[index + 1]?.focus();
  };

  const handleOtpKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Backspace" && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (event: React.ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    const digits = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!digits) return;
    setOtp((current) => current.map((_, index) => digits[index] ?? ""));
    otpRefs.current[Math.min(digits.length, 6) - 1]?.focus();
  };

  const resendOtp = async () => {
    if (cooldown > 0) return;
    setErrors({});
    if (serverUserId) {
      try {
        const res = await fetch("/api/auth/resend-otp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: serverUserId }),
        });
        const data = await res.json();
        if (res.ok && data.ok) {
          setServerChallengeId(data.challengeId);
        }
      } catch {
        // fallback ke reset lokal
      }
    }
    setOtp(["", "", "", "", "", ""]);
    setSecondsLeft(300);
    setCooldown(60);
    setAttemptsLeft(5);
    setDemoNotice(true);
    if (!isPrototype) {
      setOtpToastOpen(false);
      window.setTimeout(() => setOtpToastOpen(true), 600);
    }
  };

  const verifyOtp = async () => {
    if (secondsLeft === 0) {
      setErrors({ otp: "Kode kedaluwarsa. Minta kode baru." });
      return;
    }

    const code = otp.join("");
    if (serverChallengeId) {
      setSubmitting(true);
      try {
        const res = await fetch("/api/auth/verify-otp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ challengeId: serverChallengeId, otpCode: code }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          if (typeof data.remainingAttempts === "number") {
            setAttemptsLeft(data.remainingAttempts);
          }
          setErrors({ otp: data.message ?? "Kode OTP tidak sesuai." });
          return;
        }
        setStep(3);
        return;
      } catch {
        setErrors({ otp: "Gagal memverifikasi kode. Periksa koneksi Anda lalu coba lagi." });
        return;
      } finally {
        setSubmitting(false);
      }
    }

    if (code !== OTP_CODE) {
      const nextAttempts = Math.max(0, attemptsLeft - 1);
      setAttemptsLeft(nextAttempts);
      setErrors({
        otp:
          nextAttempts > 0
            ? `Kode salah. Sisa percobaan: ${nextAttempts}.`
            : "Percobaan habis. Kirim ulang untuk mendapatkan challenge baru.",
      });
      return;
    }
    setStep(3);
  };

  const stepItems = [
    ["1", "Data Akun"],
    ["2", "Verifikasi"],
    ["3", "Selesai"],
  ] as const;

  return (
    <main className="min-h-screen lg:grid lg:grid-cols-[5fr_7fr]">
      <aside className="relative hidden overflow-hidden bg-[#0F172A] p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-32 top-1/3 h-[420px] w-[420px]" aria-hidden="true">
          {[0, 1, 2].map((index) => (
            <span
              key={index}
              className="sonar-ripple"
              style={{ animationDelay: `${index * 1.7}s` }}
            />
          ))}
        </div>
        <div className="relative z-10">
          <BrandLogo reverse />
        </div>
        <div className="relative z-10 max-w-sm">
          <h2 className="font-heading text-3xl font-bold leading-tight">Paham Reksa Dana Sebelum Melangkah.</h2>
          <ul className="mt-5 space-y-3 text-sm text-slate-200">
            <li className="flex items-center gap-2"><Check className="h-4 w-4 text-[#80CBC4]" />Tanpa KTP untuk membuat akun</li>
            <li className="flex items-center gap-2"><Check className="h-4 w-4 text-[#80CBC4]" />Tidak memotong saldo atau rekening</li>
            <li className="flex items-center gap-2"><Check className="h-4 w-4 text-[#80CBC4]" />Pemrosesan data dibatasi tujuan akun</li>
          </ul>
          <div className="mt-7 rounded-2xl border border-white/15 bg-white/5 p-5">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#80CBC4]">Edukasi Terstruktur</span>
            <p className="mt-2 text-sm leading-relaxed text-slate-200">
              Belajar reksa dana dari dasar hingga analisis Fund Fact Sheet. Registrasi tidak membuka rekening investasi.
            </p>
          </div>
        </div>
        <p className="relative z-10 max-w-md text-xs leading-relaxed text-slate-300">
          OrcaPedia adalah platform edukasi dan agregasi informasi reksa dana. OrcaPedia tidak menghimpun dana masyarakat dan bukan penjual efek. Saat ini berada dalam tahap pengembangan dan mode demo interaktif.
        </p>
      </aside>

      <section className="min-h-screen bg-[#F9FAFB] px-4 py-5 sm:px-8 lg:px-12 lg:py-8">
        <div className="mx-auto max-w-2xl">
          <header className="mb-6 flex items-center justify-between lg:justify-end">
            <div className="lg:hidden">
              <BrandLogo />
            </div>
            {isPrototype && (
              <span className="inline-flex min-h-8 items-center rounded-full border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#475569]">
                MODE DEMO
              </span>
            )}
          </header>

          <nav className="mb-7" aria-label="Langkah registrasi">
            <ol className="grid grid-cols-3 items-center">
              {stepItems.map(([number, label], index) => {
                const active = Number(number) === step;
                const complete = Number(number) < step;
                return (
                  <li key={number} className="flex items-center">
                    <div className="flex min-w-0 flex-col items-center gap-1.5">
                      <span className={`grid h-8 w-8 place-items-center rounded-full text-xs font-bold tabular-nums ${
                        complete ? "bg-[#0D9488] text-white" : active ? "bg-[#0F172A] text-white" : "border border-[#E2E8F0] bg-white text-[#475569]"
                      }`}>
                        {complete ? <Check className="h-4 w-4" /> : number}
                      </span>
                      <span className={`text-xs ${active ? "font-semibold text-[#0F172A]" : "text-[#475569]"}`}>{label}</span>
                    </div>
                    {index < 2 && <span className={`mx-2 mb-5 h-px flex-1 ${Number(number) < step ? "bg-[#0D9488]" : "bg-[#E2E8F0]"}`} />}
                  </li>
                );
              })}
            </ol>
          </nav>

          {alreadySignedIn ? (
            <div className="rounded-2xl border border-[#80CBC4]/50 bg-white p-6 text-center">
              <h1 className="font-heading text-2xl font-bold text-[#0F172A]">
                Anda sudah masuk akun
              </h1>
              <p className="mt-2 text-sm text-[#475569]">
                Sesi OrcaPedia Anda masih aktif. Anda tidak perlu membuat akun baru.
              </p>
              <a
                href="/dashboard"
                className="mt-5 inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0D9488] px-6 text-sm font-semibold text-white"
              >
                Lanjut ke Dashboard
              </a>
            </div>
          ) : step === 1 && (
            <div>
              <h1 className="font-heading text-[28px] font-bold leading-tight md:text-4xl">Buat akun OrcaPedia</h1>
              <p className="mt-2 text-sm text-[#475569]">Cukup 1 menit. Tidak perlu KTP atau data rekening.</p>

              <div className="mt-5 flex items-start gap-3 rounded-xl border border-[#80CBC4]/50 bg-[#80CBC4]/10 p-3.5 text-sm text-[#334155]">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488]" />
                <p>Akun OrcaPedia bukan pembukaan rekening investasi. KYC, SID, dan RDN dilakukan di APERD pilihan Anda.</p>
              </div>

              {systemError && (
                <div role="alert" className="mt-4 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4 text-sm">
                  <p className="font-semibold text-[#0F172A]">Registrasi belum selesai</p>
                  <p className="mt-1 text-[#92400E]">{systemError}</p>
                  <button
                    type="button"
                    onClick={() => validateData()}
                    className="mt-3 inline-flex min-h-12 items-center rounded-lg border border-[#F59E0B]/50 bg-white px-4 font-semibold text-[#0F172A]"
                  >
                    Coba lagi
                  </button>
                </div>
              )}

              {notice && (
                <div className="mt-4 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4 text-sm">
                  <p className="font-semibold">
                    {notice === "active" ? "Kontak ini sudah terdaftar." : "Pendaftaran kontak ini belum selesai."}
                  </p>
                  <p className="mt-1 text-[#92400E]">
                    {notice === "active" ? "Silakan masuk." : "Lanjutkan verifikasi OTP untuk mengaktifkan akun."}
                  </p>
                  {notice === "active" ? (
                    <a href="/masuk" className="mt-3 inline-flex min-h-12 items-center font-semibold text-[#0D9488]">
                      Masuk <ChevronRight className="ml-1 h-4 w-4" />
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setNotice(null);
                        setStep(2);
                        setSecondsLeft(300);
                        setCooldown(60);
                        setAttemptsLeft(5);
                        setOtp(["", "", "", "", "", ""]);
                      }}
                      className="mt-3 inline-flex min-h-12 items-center font-semibold text-[#0D9488]"
                    >
                      Lanjutkan verifikasi <ChevronRight className="ml-1 h-4 w-4" />
                    </button>
                  )}
                </div>
              )}

              <form className="mt-6 space-y-4" noValidate onSubmit={(event) => { event.preventDefault(); validateData(); }}>
                <div>
                  <label htmlFor="fullName" className="mb-1.5 block text-sm font-medium">Nama lengkap</label>
                  <input id="fullName" name="fullName" autoComplete="name" value={fullName} onChange={(event) => setFullName(event.target.value)} aria-invalid={Boolean(errors.fullName)} aria-describedby="fullName-error" className="min-h-12 w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-[15px] focus:border-[#0D9488] focus:outline-none focus:ring-2 focus:ring-[#0D9488]/25" />
                  {errors.fullName && <p id="fullName-error" className="mt-1.5 text-[13px] text-[#92400E]" aria-live="polite">{errors.fullName}</p>}
                </div>

                <div>
                  <label htmlFor="contact" className="mb-1.5 block text-sm font-medium">Email atau nomor HP</label>
                  <div className="relative">
                    <input id="contact" name="contact" autoComplete="username" value={contact} onChange={(event) => setContact(event.target.value)} aria-invalid={Boolean(errors.contact)} aria-describedby="contact-help contact-error" className="min-h-12 w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 pr-24 text-[15px] focus:border-[#0D9488] focus:outline-none focus:ring-2 focus:ring-[#0D9488]/25" />
                    {contactType && <span className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md bg-[#E2E8F0] px-2 py-1 text-xs font-medium">{contactType}</span>}
                  </div>
                  <p id="contact-help" className="mt-1.5 text-xs text-[#475569]">Gunakan salah satu. Kode verifikasi dikirim ke sini.</p>
                  {errors.contact && <p id="contact-error" className="mt-1.5 text-[13px] text-[#92400E]" aria-live="polite">{errors.contact}</p>}
                </div>

                <div>
                  <label htmlFor="password" className="mb-1.5 block text-sm font-medium">Kata sandi</label>
                  <div className="relative">
                    <input id="password" name="password" type={showPassword ? "text" : "password"} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} aria-invalid={Boolean(errors.password)} aria-describedby="password-error" className="min-h-12 w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 pr-12 text-[15px] focus:border-[#0D9488] focus:outline-none focus:ring-2 focus:ring-[#0D9488]/25" />
                    <button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-0 top-0 grid h-12 w-12 place-items-center rounded-xl text-[#475569] hover:text-[#0F172A]" aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}>
                      {showPassword ? <EyeOff className="h-5 w-5" strokeWidth={2} /> : <Eye className="h-5 w-5" strokeWidth={2} />}
                    </button>
                  </div>
                  <ul className="mt-2 grid gap-1 text-xs sm:grid-cols-3">
                    {[
                      [passwordRules.length, "8 karakter"],
                      [passwordRules.letter, "huruf"],
                      [passwordRules.number, "angka"],
                    ].map(([met, label]) => (
                      <li key={String(label)} className={`flex items-center gap-1.5 ${met ? "text-[#0D9488]" : "text-[#475569]"}`}>
                        <Check className={`h-3.5 w-3.5 ${met ? "opacity-100" : "opacity-40"}`} />{label}
                      </li>
                    ))}
                  </ul>
                  {errors.password && <p id="password-error" className="mt-1.5 text-[13px] text-[#92400E]" aria-live="polite">{errors.password}</p>}
                </div>

                <div>
                  <label htmlFor="confirmation" className="mb-1.5 block text-sm font-medium">Konfirmasi kata sandi</label>
                  <input id="confirmation" name="confirmation" type="password" autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} aria-invalid={Boolean(errors.confirmation)} aria-describedby="confirmation-error" className="min-h-12 w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-[15px] focus:border-[#0D9488] focus:outline-none focus:ring-2 focus:ring-[#0D9488]/25" />
                  {errors.confirmation && <p id="confirmation-error" className="mt-1.5 text-[13px] text-[#92400E]" aria-live="polite">{errors.confirmation}</p>}
                </div>

                <div className="space-y-3 pt-1">
                  <div className="flex min-h-12 items-start gap-3 rounded-lg">
                    <input id="termsAccepted" name="termsAccepted" type="checkbox" checked={termsAccepted} onChange={(event) => setTermsAccepted(event.target.checked)} aria-invalid={Boolean(errors.terms)} className="mt-1 h-5 w-5 accent-[#0D9488]" />
                    <span className="text-sm">
                      <label htmlFor="termsAccepted" className="cursor-pointer">Setuju </label>
                      <button type="button" onClick={() => setLegalModal("terms")} className="font-semibold text-[#0D9488] underline hover:text-[#0F766E]">
                        Syarat dan Ketentuan v1.0
                      </button>
                    </span>
                  </div>
                  {errors.terms && <p className="text-[13px] text-[#92400E]">{errors.terms}</p>}
                  <div className="flex min-h-12 items-start gap-3 rounded-lg">
                    <input id="privacyAccepted" name="privacyAccepted" type="checkbox" checked={privacyAccepted} onChange={(event) => setPrivacyAccepted(event.target.checked)} aria-invalid={Boolean(errors.privacy)} className="mt-1 h-5 w-5 accent-[#0D9488]" />
                    <span className="text-sm">
                      <label htmlFor="privacyAccepted" className="cursor-pointer">Telah membaca </label>
                      <button type="button" onClick={() => setLegalModal("privacy")} className="font-semibold text-[#0D9488] underline hover:text-[#0F766E]">
                        Kebijakan Privasi v1.0
                      </button>
                    </span>
                  </div>
                  {errors.privacy && <p className="text-[13px] text-[#92400E]">{errors.privacy}</p>}
                  <p className="pl-8 text-xs text-[#475569]">
                    Ada pertanyaan seputar OrcaPedia?{" "}
                    <button
                      type="button"
                      onClick={() => setLegalModal("faq")}
                      className="font-semibold text-[#0D9488] underline hover:text-[#0F766E]"
                    >
                      Baca FAQ OrcaPedia
                    </button>
                  </p>
                </div>

                <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center">
                  <button type="submit" disabled={submitting} className="inline-flex min-h-12 flex-1 items-center justify-center rounded-xl bg-[#0D9488] px-5 font-semibold text-white hover:bg-[#0F766E] disabled:opacity-60">
                    {submitting ? "Memproses..." : "Daftar Gratis"}
                  </button>
                  <p className="text-center text-sm text-[#475569]">Sudah punya akun? <Link href="/masuk" className="inline-flex min-h-12 items-center px-1 font-semibold text-[#0D9488]">Masuk</Link></p>
                </div>
              </form>

              {isPrototype && (
                <details className="mt-6 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2">
                  <summary className="flex min-h-12 cursor-pointer items-center text-sm font-semibold">Panel Demo — skenario uji</summary>
                  <p className="pb-2 pt-1 text-xs text-[#475569]">Gunakan kontak yang mengandung kata <b>aktif</b> atau <b>pending</b>, lalu lanjutkan validasi.</p>
                </details>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="max-w-xl">
              <button type="button" onClick={() => setStep(1)} className="mb-5 inline-flex min-h-12 items-center gap-2 text-sm font-semibold text-[#475569]">
                <ArrowLeft className="h-4 w-4" /> Ubah data
              </button>
              <h1 className="font-heading text-[28px] font-bold leading-tight md:text-4xl">Verifikasi kontak</h1>
              <p className="mt-2 text-sm text-[#475569]">
                Masukkan 6 digit kode yang dikirim ke{" "}
                <span className="font-semibold text-[#0F172A]">
                  {maskedContact || formatMaskedLocal(normalizedContact)}
                </span>
                .
              </p>

              {isPrototype && demoNotice && (
                <div className="mt-5 flex items-start gap-3 rounded-xl border border-[#80CBC4]/50 bg-[#80CBC4]/10 p-4 text-sm" role="status">
                  <CircleAlert className="h-5 w-5 shrink-0 text-[#0D9488]" />
                  <div>
                    <p className="font-semibold">Mode demo: OTP simulasi <span className="num">123456</span></p>
                    <button type="button" onClick={() => setDemoNotice(false)} className="mt-1 inline-flex min-h-12 items-center text-xs font-semibold text-[#0D9488]">Tutup</button>
                  </div>
                </div>
              )}

              <div className="mt-7 grid grid-cols-6 gap-2" onPaste={handleOtpPaste}>
                {otp.map((digit, index) => (
                  <input
                    key={index}
                    id={`reg-otp-${index + 1}`}
                    name={`otpDigit${index + 1}`}
                    ref={(element) => { otpRefs.current[index] = element; }}
                    value={digit}
                    onChange={(event: ChangeEvent<HTMLInputElement>) => updateOtp(index, event.target.value)}
                    onKeyDown={(event) => handleOtpKeyDown(index, event)}
                    inputMode="numeric"
                    autoComplete={index === 0 ? "one-time-code" : "off"}
                    aria-label={`Digit OTP ${index + 1}`}
                    className="otp"
                    maxLength={1}
                  />
                ))}
              </div>
              {errors.otp && <p className="mt-3 text-[13px] text-[#92400E]" aria-live="polite">{errors.otp}</p>}

              <div className="mt-4 flex items-center justify-between text-sm">
                <p className="text-[#475569]">Berlaku <span className="num font-semibold text-[#0F172A]">{formatTime(secondsLeft)}</span></p>
                <p className="text-[#475569]">Sisa percobaan <span className="num font-semibold">{attemptsLeft}/5</span></p>
              </div>

              <button type="button" onClick={verifyOtp} disabled={otp.some((digit) => !digit)} className="mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-[#0D9488] px-5 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">
                Verifikasi
              </button>
              {cooldown > 0 ? (
                <button type="button" onClick={resendOtp} disabled className="mt-3 inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-5 font-semibold tabular-nums disabled:cursor-not-allowed disabled:opacity-60">
                  {`Kirim ulang (${cooldown} dtk)`}
                </button>
              ) : (
                <button type="button" onClick={resendOtp} className="mt-3 inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-5 font-semibold">
                  Kirim ulang
                </button>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="mx-auto max-w-md text-center">
              <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#0D9488]/10">
                <Check className="h-8 w-8 text-[#0D9488]" />
              </div>
              <h1 className="font-heading mt-5 text-[28px] font-bold leading-tight md:text-4xl">Akun aktif</h1>
              <p className="mt-2 text-[#475569]">Akun aktif. Silakan masuk untuk mulai belajar.</p>
              <a href="/masuk" className="mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-[#0D9488] px-5 font-semibold text-white">Masuk</a>
              <p className="mt-4 text-xs text-[#475569]">Registrasi selesai. Belum ada sesi login yang dibuat.</p>
            </div>
          )}
          <footer className="mt-10 border-t border-[#E2E8F0] pt-5 text-xs leading-relaxed text-[#475569] lg:hidden">
            OrcaPedia adalah platform edukasi dan agregasi informasi reksa dana. OrcaPedia tidak menghimpun dana masyarakat dan bukan penjual efek. Saat ini berada dalam tahap pengembangan dan mode demo interaktif.
          </footer>
        </div>
      </section>

      <LegalDocumentModal
        open={legalModal !== null}
        initialDoc={legalModal ?? "terms"}
        onClose={() => setLegalModal(null)}
      />

      {!isPrototype && (
        <OtpInboxToast
          open={step === 2 && otpToastOpen}
          channel={isPhone ? "SMS" : "EMAIL"}
          recipient={maskedContact || formatMaskedLocal(normalizedContact)}
          code={OTP_CODE}
          onAutoFill={() => {
            setOtp(OTP_CODE.split(""));
            setErrors((current) => ({ ...current, otp: undefined }));
            setOtpToastOpen(false);
          }}
          onDismiss={() => setOtpToastOpen(false)}
        />
      )}
    </main>
  );
}
