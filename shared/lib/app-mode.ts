export type AppMode = "live_like_demo" | "prototype";

/**
 * Mengembalikan mode tampilan & interaksi aplikasi dari env publik `NEXT_PUBLIC_APP_MODE`.
 * - `"live_like_demo"` (default): tampilan bersih seperti produk live tanpa banner/panel QA.
 * - `"prototype"`: menampilkan kembali DemoBanner dan panel skenario pengujian QA.
 */
export function getAppMode(): AppMode {
  const raw = process.env.NEXT_PUBLIC_APP_MODE?.trim().toLowerCase();
  return raw === "prototype" ? "prototype" : "live_like_demo";
}

export function isLiveLikeDemoMode(): boolean {
  return getAppMode() === "live_like_demo";
}

export function isPrototypeMode(): boolean {
  return getAppMode() === "prototype";
}
