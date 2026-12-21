import Link from "next/link";
import { LockKeyhole } from "lucide-react";
import { SiteHeader } from "@/shared/components/site-header";
import { ComplianceFooter } from "@/shared/components/compliance-footer";
import { isPrototypeMode } from "@/shared/lib/app-mode";
import { getCurrentSession, hasRole } from "@/shared/lib/auth";
import { Level3PreviewConfigPage } from "./preview-config-page";

export async function Level3PreviewConfigGate() {
  const isPrototype = isPrototypeMode();

  if (isPrototype) {
    return <Level3PreviewConfigPage initialSessionRole="CONTENT_MANAGER" />;
  }

  const ctx = await getCurrentSession();
  const allowed =
    ctx !== null &&
    hasRole(ctx.user, ["ADMIN", "CONTENT_MANAGER", "REVIEWER"]);

  if (!allowed) {
    const authenticated = ctx !== null;
    return (
      <div className="flex min-h-screen flex-col bg-[#F9FAFB] text-[#0F172A]">
        <SiteHeader
          navItems={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "Katalog Level 3", href: "/belajar/level-3" },
          ]}
        />
        <main className="mx-auto flex w-full max-w-xl flex-1 items-center px-4 py-12">
          <div className="w-full rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#F59E0B]/15 text-[#92400E]">
              <LockKeyhole className="h-6 w-6" strokeWidth={2} />
            </div>
            <h1 className="mt-4 font-heading text-2xl font-bold text-[#0F172A]">
              Akses Khusus Staf
            </h1>
            <p className="mt-2 text-sm text-[#475569]">
              {authenticated
                ? "Akun Anda tidak memiliki izin untuk mengelola konfigurasi preview Level 3."
                : "Silakan masuk dengan akun staf untuk mengakses halaman ini."}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href={authenticated ? "/belajar/level-3" : "/masuk"}
                className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0D9488] px-5 text-sm font-semibold text-white hover:bg-[#0F766E]"
              >
                {authenticated ? "Kembali ke Level 3" : "Masuk"}
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-5 text-sm font-semibold text-[#0F172A] hover:bg-[#F9FAFB]"
              >
                Ke Dashboard
              </Link>
            </div>
          </div>
        </main>
        <ComplianceFooter />
      </div>
    );
  }

  return <Level3PreviewConfigPage initialSessionRole={ctx.user.role} />;
}
