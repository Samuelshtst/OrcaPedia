"use client";

import { useState, type ComponentType, type ReactNode } from "react";
import Link from "next/link";
import { LogIn, LayoutDashboard, Menu, UserRound, X } from "lucide-react";
import { BrandLogo } from "@/modules/landing_page/components/brand-logo";
import { useAuthStatus } from "@/shared/lib/use-auth-status";

export type SiteNavItem = {
  label: string;
  href?: string;
  onClick?: () => void;
  active?: boolean;
  badge?: ReactNode;
  icon?: ComponentType<{ className?: string; strokeWidth?: number }>;
};

export type LayoutMaxWidth = "6xl" | "7xl" | "1400";

const MAX_W_CLASS: Record<LayoutMaxWidth, string> = {
  "6xl": "max-w-6xl",
  "7xl": "max-w-7xl",
  "1400": "max-w-[1400px]",
};

type SiteHeaderProps = {
  navItems?: SiteNavItem[];
  maxWidth?: LayoutMaxWidth;
  badge?: ReactNode;
  centerSlot?: ReactNode;
  rightSlot?: ReactNode;
  showDefaultAuthCta?: boolean;
  mobileExtraSlot?: ReactNode;
  mobileBreakpoint?: "md" | "lg";
  ariaLabel?: string;
};

export function SiteHeader({
  navItems = [],
  maxWidth = "6xl",
  badge,
  centerSlot,
  rightSlot,
  showDefaultAuthCta = false,
  mobileExtraSlot,
  mobileBreakpoint = "md",
  ariaLabel = "Navigasi utama",
}: SiteHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const isAuthenticated = useAuthStatus();

  const desktopNavVisibility =
    mobileBreakpoint === "lg" ? "hidden lg:flex" : "hidden md:flex";
  const mobileToggleVisibility =
    mobileBreakpoint === "lg" ? "lg:hidden" : "md:hidden";

  const hasMobileMenu =
    navItems.length > 0 || Boolean(mobileExtraSlot) || showDefaultAuthCta;

  const hasDashboardInNav = navItems.some((item) => item.href === "/dashboard");

  const defaultAuthNode = showDefaultAuthCta ? (
    isAuthenticated ? (
      <div className="flex items-center gap-2">
        {!hasDashboardInNav ? (
          <Link
            href="/dashboard"
            className="hidden min-h-12 items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-sm font-semibold text-[#0F172A] transition hover:bg-[#F9FAFB] sm:inline-flex"
          >
            <LayoutDashboard className="h-4 w-4 text-[#0D9488]" strokeWidth={2} />
            <span>Dashboard</span>
          </Link>
        ) : null}
        <Link
          href="/akun"
          aria-label="Pengaturan Akun"
          className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm font-semibold text-[#0F172A] transition hover:bg-[#F9FAFB]"
        >
          <UserRound className="h-4 w-4 text-[#0D9488]" strokeWidth={2} />
          <span className="hidden sm:inline">Akun</span>
        </Link>
      </div>
    ) : (
      <div className="flex items-center gap-2">
        <Link
          href="/masuk"
          className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-4 text-sm font-semibold text-[#0F172A] transition hover:bg-[#F9FAFB]"
        >
          <LogIn className="h-4 w-4 text-[#0D9488]" strokeWidth={2} />
          <span>Masuk</span>
        </Link>
        <Link
          href="/daftar"
          className="hidden min-h-12 items-center justify-center rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white transition hover:bg-[#0F766E] sm:inline-flex"
        >
          Daftar Gratis
        </Link>
      </div>
    )
  ) : null;

  const renderNavItem = (item: SiteNavItem, isMobile: boolean) => {
    const Icon = item.icon;
    const itemClasses = `inline-flex min-h-12 ${
      isMobile ? "w-full justify-between" : ""
    } items-center gap-2 rounded-xl px-3.5 text-sm font-semibold transition ${
      item.active
        ? "bg-[#0D9488]/10 text-[#0D9488]"
        : "text-[#475569] hover:bg-[#F9FAFB] hover:text-[#0F172A]"
    }`;

    const inner = (
      <>
        <span className="inline-flex items-center gap-2">
          {Icon ? <Icon className="h-4 w-4 shrink-0" strokeWidth={2} /> : null}
          <span>{item.label}</span>
        </span>
        {item.badge ? <span>{item.badge}</span> : null}
      </>
    );

    if (item.href) {
      return (
        <Link
          key={`${item.label}-${item.href}`}
          href={item.href}
          aria-current={item.active ? "page" : undefined}
          onClick={() => {
            item.onClick?.();
            if (isMobile) setMobileOpen(false);
          }}
          className={itemClasses}
        >
          {inner}
        </Link>
      );
    }

    return (
      <button
        key={item.label}
        type="button"
        aria-current={item.active ? "page" : undefined}
        onClick={() => {
          item.onClick?.();
          if (isMobile) setMobileOpen(false);
        }}
        className={itemClasses}
      >
        {inner}
      </button>
    );
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white/95 backdrop-blur">
      <div
        className={`mx-auto flex min-h-16 ${MAX_W_CLASS[maxWidth]} items-center justify-between gap-3 px-4 py-1.5`}
      >
        <div className="flex min-w-0 items-center gap-3">
          <BrandLogo />
          {badge}
          {navItems.length > 0 ? (
            <nav
              aria-label={ariaLabel}
              className={`ml-2 items-center gap-1 ${desktopNavVisibility}`}
            >
              {navItems.map((item) => renderNavItem(item, false))}
            </nav>
          ) : null}
        </div>

        {centerSlot ? <div className="hidden sm:block">{centerSlot}</div> : null}

        <div className="flex shrink-0 items-center gap-2">
          {rightSlot ?? defaultAuthNode}

          {hasMobileMenu ? (
            <button
              type="button"
              aria-label={mobileOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((prev) => !prev)}
              className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-[#E2E8F0] bg-white text-[#0F172A] transition hover:bg-[#F9FAFB] ${mobileToggleVisibility}`}
            >
              {mobileOpen ? (
                <X className="h-5 w-5" strokeWidth={2} />
              ) : (
                <Menu className="h-5 w-5" strokeWidth={2} />
              )}
            </button>
          ) : null}
        </div>
      </div>

      {mobileOpen && hasMobileMenu ? (
        <div
          className={`max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-[#E2E8F0] bg-white px-4 py-3 ${mobileToggleVisibility}`}
        >
          {navItems.length > 0 ? (
            <nav aria-label={`${ariaLabel} seluler`} className="grid gap-1">
              {navItems.map((item) => renderNavItem(item, true))}
            </nav>
          ) : null}

          {showDefaultAuthCta ? (
            <div className="mt-2 grid gap-1.5 border-t border-[#E2E8F0] pt-2.5 sm:hidden">
              {isAuthenticated ? (
                <Link
                  href="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex min-h-12 items-center gap-2 rounded-xl px-3.5 text-sm font-semibold text-[#0F172A] hover:bg-[#F9FAFB]"
                >
                  <LayoutDashboard className="h-4 w-4 text-[#0D9488]" strokeWidth={2} />
                  <span>Ke Dashboard</span>
                </Link>
              ) : (
                <Link
                  href="/daftar"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white"
                >
                  Daftar Gratis
                </Link>
              )}
            </div>
          ) : null}

          {mobileExtraSlot ? (
            <div
              className={
                navItems.length > 0
                  ? "mt-3 border-t border-[#E2E8F0] pt-3"
                  : ""
              }
            >
              {mobileExtraSlot}
            </div>
          ) : null}
        </div>
      ) : null}
    </header>
  );
}
