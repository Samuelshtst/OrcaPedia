"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CircleAlert, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/modules/landing_page/components/brand-logo";
import { isPrototypeMode } from "@/shared/lib/app-mode";

type LoginBanner = "ended" | "required" | "level2" | "pending" | "suspended" | null;

type LoginPageProps = {
  initialBanner?: LoginBanner;
};

export function LoginPage({ initialBanner = null }: LoginPageProps) {
  const isPrototype = isPrototypeMode();
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [identifierError, setIdentifierError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [credentialsError, setCredentialsError] = useState("");
  const [systemError, setSystemError] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [rateLimitSeconds, setRateLimitSeconds] = useState(0);
  const [loading, setLoading] = useState(false);
  const [banner, setBanner] = useState<LoginBanner>(initialBanner);

  useEffect(() => {
    if (rateLimitSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setRateLimitSeconds((value) => {
        if (value <= 1) {
          setFailedAttempts(0);
          return 0;
        }
        return value - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [rateLimitSeconds]);

  const normalized = identifier.trim();
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized);
  const isPhone = /^(\+62|62|0)8\d{8,11}$/.test(normalized.replace(/\s/g, ""));

  const formatTime = (value: number) =>
    `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setCredentialsError("");
    setSystemError(false);
    setBanner(null);
    setIdentifierError(!normalized || (!isEmail && !isPhone) ? "Masukkan email atau nomor HP yang valid." : "");
    setPasswordError(!password ? "Kata sandi wajib diisi." : "");
    if (!normalized || (!isEmail && !isPhone) || !password) return;
    if (rateLimitSeconds > 0) return;

    if (normalized.toLowerCase().includes("gagal")) {
      setSystemError(true);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contact: normalized, password }),
      });
      const data = await res.json();

      if (res.status === 429 || data.code === "RATE_LIMITED") {
        setRateLimitSeconds(data.retryAfterSeconds ?? 60);
        setCredentialsError(data.message ?? "Terlalu banyak percobaan masuk.");
        return;
      }

      if (data.code === "ACCOUNT_PENDING_VERIFICATION") {
        setBanner("pending");
        return;
      }

      if (data.code === "ACCOUNT_SUSPENDED") {
        setBanner("suspended");
        return;
      }

      if (res.status === 401 || data.code === "INVALID_CREDENTIALS") {
        const nextAttempts = failedAttempts + 1;
        setFailedAttempts(nextAttempts);
        if (nextAttempts >= 5) setRateLimitSeconds(30);
        setCredentialsError(data.message ?? "Email/nomor HP atau kata sandi tidak sesuai. Silakan periksa kembali.");
        return;
      }

      if (!res.ok || !data.ok) {
        setSystemError(true);
        return;
      }

      // Sinkronkan juga ke sessionStorage agar modul prototipe lokal tetap konsisten bersama cookie httpOnly
      const session = {
        name: data.user?.fullName ?? "Pengguna",
        identifier: data.user?.contactValue ?? normalized,
        expiresAt: data.expiresAt ? new Date(data.expiresAt).getTime() : Date.now() + 24 * 60 * 60 * 1000,
      };
      window.sessionStorage.setItem("orcapedia-demo-session", JSON.stringify(session));
      router.push("/dashboard");
    } catch {
      setSystemError(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen lg:grid lg:grid-cols-[5fr_7fr]">
      <aside className="relative hidden overflow-hidden bg-[#0F172A] p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-32 top-1/3 h-[420px] w-[420px]" aria-hidden="true">
          {[0, 1, 2].map((index) => (
            <span key={index} className="sonar-ripple" style={{ animationDelay: `${index * 1.7}s` }} />
          ))}
        </div>
        <div className="relative z-10">
          <BrandLogo reverse />
        </div>
        <div className="relative z-10 max-w-sm">
          <h2 className="font-heading text-3xl font-bold leading-tight">Paham Reksa Dana Sebelum Melangkah.</h2>
          <ul className="mt-5 space-y-3 text-sm text-slate-200">
            <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-[#80CBC4]" />Progres belajar tersimpan</li>
            <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-[#80CBC4]" />Tanpa potong saldo atau rekening</li>
          </ul>
        </div>
        <p className="relative z-10 max-w-md text-xs leading-relaxed text-slate-300">
          OrcaPedia adalah platform edukasi dan agregasi informasi reksa dana. OrcaPedia tidak menghimpun dana masyarakat dan bukan penjual efek. Saat ini berada dalam tahap pengembangan dan mode demo interaktif.
        </p>
      </aside>

      <section className="min-h-screen bg-[#F9FAFB] px-4 py-5 sm:px-8 lg:px-12 lg:py-8">
        <div className="mx-auto max-w-xl">
          <header className="mb-8 flex items-center justify-between lg:justify-end">
            <div className="lg:hidden">
              <BrandLogo />
            </div>
            {isPrototype && (
              <span className="inline-flex min-h-8 items-center rounded-full border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#475569]">MODE DEMO</span>
            )}
          </header>

          {banner && (
            <div className={`mb-5 rounded-xl border p-4 text-sm ${
              banner === "ended" || banner === "required" || banner === "level2"
                ? "border-[#F59E0B]/40 bg-[#F59E0B]/10"
                : "border-[#80CBC4]/50 bg-[#80CBC4]/10"
            }`} role="status">
              {banner === "ended" && <p>Sesi Anda berakhir demi keamanan. Silakan masuk kembali untuk melanjutkan.</p>}
              {banner === "required" && <p>Silakan masuk terlebih dahulu untuk mengakses halaman ini.</p>}
              {banner === "level2" && <p>Silakan masuk terlebih dahulu untuk membuka materi Level 2.</p>}
              {banner === "pending" && (
                <>
                  <p className="font-semibold">Akun Anda masih Menunggu Verifikasi.</p>
                  <p className="mt-1">Selesaikan verifikasi kontak untuk masuk.</p>
                  <Link href="/daftar" className="mt-3 inline-flex min-h-12 items-center font-semibold text-[#0D9488]">Lanjutkan verifikasi</Link>
                </>
              )}
              {banner === "suspended" && <p>Akun ini sedang tidak dapat digunakan. Hubungi bantuan OrcaPedia untuk informasi lebih lanjut.</p>}
            </div>
          )}

          <h1 className="font-heading text-[28px] font-bold leading-tight md:text-4xl">Masuk ke OrcaPedia</h1>
          <p className="mt-2 text-sm text-[#475569]">Lanjutkan belajar dan buka progres Anda.</p>

          <form className="mt-7 space-y-5" noValidate onSubmit={submit}>
            <div>
              <label htmlFor="identifier" className="mb-1.5 block text-sm font-medium">Email atau nomor HP</label>
              <input
                id="identifier"
                name="identifier"
                value={identifier}
                onChange={(event) => setIdentifier(event.target.value)}
                aria-invalid={Boolean(identifierError)}
                aria-describedby={identifierError ? "identifier-error" : undefined}
                placeholder="nama@email.com"
                className="min-h-12 w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-[15px] focus:border-[#0D9488] focus:outline-none focus:ring-2 focus:ring-[#0D9488]/25"
                autoComplete="username"
              />
              {identifierError && <p id="identifier-error" className="mt-1.5 text-[13px] text-[#92400E]">{identifierError}</p>}
            </div>

            <div>
              <label htmlFor="password" className="mb-1.5 block text-sm font-medium">Kata sandi</label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  aria-invalid={Boolean(passwordError)}
                  aria-describedby={passwordError ? "password-error" : undefined}
                  className="min-h-12 w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 pr-12 text-[15px] focus:border-[#0D9488] focus:outline-none focus:ring-2 focus:ring-[#0D9488]/25"
                  autoComplete="current-password"
                />
                <button type="button" className="absolute right-0 top-0 grid h-12 w-12 place-items-center rounded-xl text-[#475569] hover:text-[#0F172A]" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}>
                  {showPassword ? <EyeOff className="h-5 w-5" strokeWidth={2} /> : <Eye className="h-5 w-5" strokeWidth={2} />}
                </button>
              </div>
              {passwordError && <p id="password-error" className="mt-1.5 text-[13px] text-[#92400E]">{passwordError}</p>}
            </div>

            {credentialsError && (
              <div className="flex items-start gap-2 rounded-xl border border-[#E2E8F0] bg-white p-3.5 text-sm text-[#92400E]" role="alert">
                <CircleAlert className="mt-0.5 h-5 w-5 shrink-0" />
                <p>{credentialsError}</p>
              </div>
            )}

            {systemError && (
              <div className="rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4 text-sm" role="alert">
                <p className="font-semibold">Proses masuk belum dapat diselesaikan.</p>
                <p className="mt-1 text-[#92400E]">Periksa koneksi lalu coba lagi.</p>
              </div>
            )}

            {rateLimitSeconds > 0 && (
              <p className="tabular-nums rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-3.5 text-sm text-[#92400E]" role="status">
                Terlalu banyak percobaan. Coba lagi dalam {formatTime(rateLimitSeconds)}.
              </p>
            )}

            <button type="submit" disabled={loading || rateLimitSeconds > 0} className="min-h-12 w-full rounded-xl bg-[#0D9488] px-5 font-semibold tabular-nums text-white hover:bg-[#0F766E] disabled:cursor-not-allowed disabled:opacity-50">
              {loading ? "Memproses..." : rateLimitSeconds > 0 ? `Coba lagi dalam ${formatTime(rateLimitSeconds)}` : "Masuk"}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-[#475569]">
            Belum punya akun?{" "}
            <Link href="/daftar" className="inline-flex min-h-12 items-center px-1 font-semibold text-[#0D9488]">
              Daftar Gratis
            </Link>
          </p>

          <details className="mt-8 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2">
            <summary className="flex min-h-12 cursor-pointer items-center text-sm font-semibold">
              {isPrototype ? "Akun Seed Database (skenario uji)" : "Masuk Cepat Akun Contoh"}
            </summary>
            <div className="grid gap-2 pb-2 pt-1 text-xs text-[#475569]">
              <button
                type="button"
                className="min-h-12 rounded-lg border border-[#E2E8F0] px-3 text-left transition hover:border-[#0D9488] hover:bg-[#F9FAFB]"
                onClick={() => { setIdentifier("raka@orcapedia.id"); setPassword("OrcaBelajar1!"); }}
              >
                {isPrototype ? (
                  <>Aktif (DB): <b>raka@orcapedia.id</b> / <code>OrcaBelajar1!</code></>
                ) : (
                  <>Akun Pengguna — <b>Raka Pratama</b> (<code>raka@orcapedia.id</code>)</>
                )}
              </button>
              <button
                type="button"
                className="min-h-12 rounded-lg border border-[#E2E8F0] px-3 text-left transition hover:border-[#0D9488] hover:bg-[#F9FAFB]"
                onClick={() => { setIdentifier("admin@orcapedia.id"); setPassword("OrcaAdmin1!"); }}
              >
                {isPrototype ? (
                  <>Admin (DB): <b>admin@orcapedia.id</b> / <code>OrcaAdmin1!</code></>
                ) : (
                  <>Akun Admin — <b>Admin OrcaPedia</b> (<code>admin@orcapedia.id</code>)</>
                )}
              </button>
              {isPrototype && (
                <>
                  <button type="button" className="min-h-12 rounded-lg border border-[#E2E8F0] px-3 text-left" onClick={() => { setIdentifier("pending@orcapedia.id"); setPassword("OrcaBelajar1!"); }}>Menunggu Verifikasi (DB): <b>pending@orcapedia.id</b></button>
                  <button type="button" className="min-h-12 rounded-lg border border-[#E2E8F0] px-3 text-left" onClick={() => { setIdentifier("suspended@orcapedia.id"); setPassword("OrcaBelajar1!"); }}>Ditangguhkan (DB): <b>suspended@orcapedia.id</b></button>
                  <button type="button" className="min-h-12 rounded-lg border border-[#E2E8F0] px-3 text-left" onClick={() => setIdentifier("gagal@orcapedia.id")}>Simulasi Gagal Sistem: <b>gagal@orcapedia.id</b></button>
                </>
              )}
            </div>
          </details>
          <footer className="mt-10 border-t border-[#E2E8F0] pt-5 text-xs leading-relaxed text-[#475569] lg:hidden">
            OrcaPedia adalah platform edukasi dan agregasi informasi reksa dana. OrcaPedia tidak menghimpun dana masyarakat dan bukan penjual efek. Saat ini berada dalam tahap pengembangan dan mode demo interaktif.
          </footer>
        </div>
      </section>
    </main>
  );
}
