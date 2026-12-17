import Image from "next/image";

type BrandLogoProps = {
  reverse?: boolean;
};

export function BrandLogo({ reverse = false }: BrandLogoProps) {
  return (
    <div className="flex min-w-[120px] items-center gap-2" aria-label="OrcaPedia">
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
}
