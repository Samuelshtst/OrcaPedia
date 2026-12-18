"use client";

import Image from "next/image";
import Link from "next/link";
import { useAuthStatus } from "@/shared/lib/use-auth-status";

type BrandLogoProps = {
  reverse?: boolean;
  asLink?: boolean;
  className?: string;
};

export function BrandLogo({
  reverse = false,
  asLink = true,
  className = "",
}: BrandLogoProps) {
  const isAuthenticated = useAuthStatus();

  const content = (
    <div className="flex min-w-[120px] items-center gap-2" aria-label={asLink ? undefined : "OrcaPedia"}>
      <Image
        src="/embedded-logo-1.png"
        alt=""
        width={36}
        height={36}
        className="h-9 w-9 object-contain"
      />
      <span className={`font-heading text-xl font-bold ${reverse ? "text-white" : "text-[#0F172A]"}`}>
        Orca<span className="font-medium text-[#0D9488]">Pedia</span>
      </span>
    </div>
  );

  if (!asLink) {
    return <div className={className || undefined}>{content}</div>;
  }

  const href = isAuthenticated ? "/dashboard" : "/";
  const ariaLabel = isAuthenticated
    ? "OrcaPedia, ke dashboard"
    : "OrcaPedia, ke beranda";

  return (
    <Link
      href={href}
      aria-label={ariaLabel}
      className={`inline-flex min-h-[48px] shrink-0 items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] ${className}`.trim()}
    >
      {content}
    </Link>
  );
}
