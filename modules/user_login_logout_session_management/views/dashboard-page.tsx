"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, BookOpen, ChevronDown, LogOut, ShieldCheck, UserRound } from "lucide-react";
import { BrandLogo } from "@/modules/landing_page/components/brand-logo";

export function DashboardPage() {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [secondsLeft, setSecondsLeft] = useState(30 * 60);
  const [toast, setToast] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [userName, setUserName] = useState("Raka");

  useEffect(() => {
    const rawSession = window.sessionStorage.getItem("orcapedia-demo-session");
    if (!rawSession) {
      router.replace("/masuk?reason=required");
      return;
    }
    try {
      const session = JSON.parse(rawSession) as { expiresAt: number; name?: string };
      if (typeof session.name === "string" && session.name.trim()) {
        setUserName(session.name);
      }
      const remaining = Math.max(0, Math.floor((session.expiresAt - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining === 0) {
        window.sessionStorage.removeItem("orcapedia-demo-session");
        router.replace("/masuk?reason=ended");
      }
    } catch {
      window.sessionStorage.removeItem("orcapedia-demo-session");
      router.replace("/masuk?reason=required");
    }
  }, [router]);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((value) => {
        if (value <= 1) {
          window.sessionStorage.removeItem("orcapedia-demo-session");
          router.replace("/masuk?reason=ended");
          return 0;
        }
        return value - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [router, secondsLeft]);

  const formatTime = (value: number) =>
    `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`;

  const logout = () => {
    dialogRef.current?.close();
    window.sessionStorage.removeItem("orcapedia-demo-session");
    setToast(true);
    window.setTimeout(() => router.replace("/masuk"), 900);
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB] text-[#0F172A]">
      <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4">
          <a href="/" aria-label="OrcaPedia, ke beranda"><BrandLogo /></a>
          <nav className="hidden items-center gap-6 text-sm font-medium text-[#475569] md:flex" aria-label="Navigasi utama">
            <a href="#belajar" className="min-h-12 content-center">Belajar</a>
            <a href="#bandingkan" className="min-h-12 content-center">Bandingkan</a>
            <a href="#langganan" className="min-h-12 content-center">Langganan</a>
          </nav>
          <div className="relative ml-auto">
            <button type="button" className="flex min-h-12 items-center gap-2 rounded-xl px-2 text-sm font-semibold" onClick={() => setAccountMenuOpen((value) => !value)} aria-expanded={accountMenuOpen}>
              <span className="grid h-9 w-9 place-items-center rounded-full bg-[#0F172A] text-sm text-white">
                {userName.slice(0, 1).toUpperCase()}
              </span>
              <span className="hidden sm:inline">{userName}</span>
              <ChevronDown className="h-4 w-4" />
            </button>
            {accountMenuOpen && (
              <div className="absolute right-0 mt-1 w-48 rounded-xl border border-[#E2E8F0] bg-white p-2 shadow-lg">
                <button
                  type="button"
                  className="flex min-h-12 w-full items-center gap-2 rounded-lg px-3 text-left text-sm hover:bg-[#F9FAFB]"
                  onClick={() => {
                    setAccountMenuOpen(false);
                    router.push("/akun");
                  }}
                >
                  <UserRound className="h-4 w-4" /> Akun Saya
                </button>
                <button type="button" className="flex min-h-12 w-full items-center gap-2 rounded-lg px-3 text-left text-sm hover:bg-[#F9FAFB]" onClick={() => dialogRef.current?.showModal()}>
                  <LogOut className="h-4 w-4" /> Keluar
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm text-[#475569]">Selamat datang kembali</p>
            <h1 className="mt-1 font-heading text-3xl font-bold">Halo, {userName}</h1>
          </div>
          <div className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-[#80CBC4]/50 bg-[#80CBC4]/10 px-4 text-sm">
            <ShieldCheck className="h-5 w-5 text-[#0D9488]" />
            <span>Sesi aktif</span>
            <span className="tabular-nums font-semibold">berakhir dalam {formatTime(secondsLeft)}</span>
          </div>
        </div>

        <section id="belajar" className="mt-8 grid gap-4 md:grid-cols-3">
          <button type="button" onClick={() => router.push("/asesmen")} className="rounded-2xl border border-[#E2E8F0] bg-white p-5 text-left transition-shadow hover:shadow-sm">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0D9488]/10"><BookOpen className="h-5 w-5 text-[#0D9488]" /></div>
            <p className="mt-5 text-xs font-semibold uppercase tracking-wider text-[#0D9488]">Profil risiko</p>
            <h2 className="mt-2 font-heading text-lg font-bold">Mulai atau lanjutkan asesmen</h2>
          </button>
          <article className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
            <span className="inline-flex rounded-full bg-[#E2E8F0] px-2 py-1 text-xs font-semibold text-[#475569]">SIMULASI</span>
            <h2 className="mt-5 font-heading text-lg font-bold">Dana Pasar Uang Nusantara</h2>
            <p className="mt-2 text-sm text-[#475569]">Produk contoh untuk membandingkan risiko dan biaya.</p>
          </article>
          <article className="rounded-2xl border border-[#E2E8F0] bg-white p-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F59E0B]/15"><ShieldCheck className="h-5 w-5 text-[#92400E]" /></div>
            <h2 className="mt-5 font-heading text-lg font-bold">Keamanan akun</h2>
            <button type="button" className="mt-3 inline-flex min-h-12 items-center text-sm font-semibold text-[#0D9488]" onClick={() => dialogRef.current?.showModal()}>
              Keluar dari perangkat ini
            </button>
          </article>
        </section>
      </main>

      <dialog ref={dialogRef} className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-6 text-[#0F172A]">
        <h2 className="font-heading text-xl font-bold">Keluar dari OrcaPedia?</h2>
        <p className="mt-2 text-sm text-[#475569]">Sesi di perangkat ini akan diakhiri.</p>
        <div className="mt-6 flex gap-3">
          <button type="button" className="min-h-12 flex-1 rounded-xl border border-[#E2E8F0] font-semibold" onClick={() => dialogRef.current?.close()}>Batal</button>
          <button type="button" className="min-h-12 flex-1 rounded-xl bg-[#0D9488] font-semibold text-white" onClick={logout}>Keluar</button>
        </div>
      </dialog>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#0F172A] px-4 py-3 text-sm text-white shadow-lg" role="status">
          Kamu sudah keluar.
        </div>
      )}
    </div>
  );
}
