import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { BrandLogo } from "@/modules/landing_page/components/brand-logo";
import { ComplianceFooter } from "@/shared/components/compliance-footer";
import { isPrototypeMode } from "@/shared/lib/app-mode";
import { getCurrentSession, hasRole } from "@/shared/lib/auth";
import { AdminConsolePage } from "./admin-console-page";

export async function AdminConsoleGate() {
  const isPrototype = isPrototypeMode();

  if (isPrototype) {
    return <AdminConsolePage initialSessionRole="ADMIN" />;
  }

  const ctx = await getCurrentSession();
  const allowed =
    ctx !== null &&
    hasRole(ctx.user, ["ADMIN", "CONTENT_MANAGER", "REVIEWER", "PAYMENT_OPS"]);

  if (!allowed) {
    const authenticated = ctx !== null;
    return (
      <div className="min-h-screen flex flex-col bg-[#F9FAFB] text-[#0F172A]">
        <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white/95 backdrop-blur">
          <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-3 px-4 py-1.5">
            <BrandLogo />
            <Link
              href={authenticated ? "/dashboard" : "/masuk"}
              className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white hover:bg-[#0F766E]"
            >
              {authenticated ? "Ke Dashboard" : "Masuk"}
            </Link>
          </div>
        </header>
        <main className="mx-auto flex w-full max-w-xl flex-1 items-center px-4 py-12">
          <div className="w-full rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#F59E0B]/15 text-[#92400E]">
              <ShieldAlert className="h-6 w-6" strokeWidth={2} />
            </div>
            <h1 className="mt-4 font-heading text-2xl font-bold text-[#0F172A]">
              Akses Konsol Admin Terbatas
            </h1>
            <p className="mt-2 text-sm text-[#475569]">
              {authenticated
                ? "Akun Anda tidak memiliki peran staf atau administrator untuk membuka Konsol Admin."
                : "Silakan masuk menggunakan akun administrator atau staf untuk mengakses Konsol Admin."}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/masuk"
                className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white hover:bg-[#0F766E]"
              >
                Masuk
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-5 text-sm font-semibold text-[#0F172A] hover:bg-[#F9FAFB]"
              >
                Kembali ke Dashboard
              </Link>
            </div>
          </div>
        </main>
        <ComplianceFooter />
      </div>
    );
  }

  return <AdminConsolePage initialSessionRole={ctx.user.role} />;
}
