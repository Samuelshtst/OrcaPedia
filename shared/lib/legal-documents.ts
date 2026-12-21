import { readFile } from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";

export type LegalDocKey = "terms" | "privacy" | "faq";

export const LEGAL_DOC_KEYS: readonly LegalDocKey[] = [
  "terms",
  "privacy",
  "faq",
] as const;

export interface LegalDocumentDTO {
  key: LegalDocKey;
  tabLabel: string;
  title: string;
  updatedAt: string | null;
  markdown: string;
}

type LegalDocMeta = {
  key: LegalDocKey;
  tabLabel: string;
  title: string;
};

const LEGAL_DOC_META: Record<LegalDocKey, LegalDocMeta> = {
  terms: {
    key: "terms",
    tabLabel: "Syarat & Ketentuan",
    title: "Syarat dan Ketentuan OrcaPedia",
  },
  privacy: {
    key: "privacy",
    tabLabel: "Kebijakan Privasi",
    title: "Kebijakan Privasi OrcaPedia",
  },
  faq: {
    key: "faq",
    tabLabel: "FAQ",
    title: "FAQ Pengguna OrcaPedia",
  },
};

function isLegalDocKey(value: string): value is LegalDocKey {
  return value === "terms" || value === "privacy" || value === "faq";
}

function getLegalDocAbsolutePath(key: LegalDocKey): string {
  // Gunakan literal path per dokumen agar pelacakan file Next.js/Vercel akurat.
  switch (key) {
    case "terms":
      return path.join(
        process.cwd(),
        "product",
        "general",
        "Syarat-dan-Ketentuan-OrcaPedia.md"
      );
    case "privacy":
      return path.join(
        process.cwd(),
        "product",
        "general",
        "Kebijakan-Privasi-OrcaPedia.md"
      );
    case "faq":
      return path.join(
        process.cwd(),
        "product",
        "general",
        "FAQ-OrcaPedia-Pengguna.md"
      );
  }
}

export async function readLegalDocument(
  doc: string
): Promise<LegalDocumentDTO | null> {
  if (!isLegalDocKey(doc)) return null;
  const meta = LEGAL_DOC_META[doc];
  const filePath = getLegalDocAbsolutePath(doc);
  const raw = await readFile(filePath, "utf8");
  const markdown = raw.replace(/\r\n/g, "\n");
  const updatedMatch = markdown.match(/^\*\*Terakhir diperbarui:\*\*\s*(.+)$/m);
  const cleanedMarkdown = markdown
    .replace(/^#\s+.+\n+/, "")
    .replace(/^\*\*Terakhir diperbarui:\*\*\s*.+\n*/m, "")
    .replace(/^---\s*\n+/, "")
    .trimStart();
  return {
    key: meta.key,
    tabLabel: meta.tabLabel,
    title: meta.title,
    updatedAt: updatedMatch ? updatedMatch[1].trim() : null,
    markdown: cleanedMarkdown,
  };
}

export async function handleGetLegalDocument(
  doc: string
): Promise<NextResponse> {
  try {
    const document = await readLegalDocument(doc);
    if (!document) {
      return NextResponse.json(
        { ok: false, message: "Dokumen tidak ditemukan." },
        { status: 404 }
      );
    }
    return NextResponse.json({ ok: true, document });
  } catch {
    return NextResponse.json(
      { ok: false, message: "Dokumen belum dapat dimuat saat ini." },
      { status: 500 }
    );
  }
}
