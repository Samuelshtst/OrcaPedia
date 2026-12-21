"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AlertTriangle, RefreshCw, ShieldCheck, X } from "lucide-react";
import type { LegalDocKey, LegalDocumentDTO } from "@/shared/lib/legal-documents";

const DOC_TABS: ReadonlyArray<{ key: LegalDocKey; label: string }> = [
  { key: "terms", label: "Syarat & Ketentuan" },
  { key: "privacy", label: "Kebijakan Privasi" },
  { key: "faq", label: "FAQ" },
];

const legalDocCache = new Map<LegalDocKey, LegalDocumentDTO>();

function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/[*`]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

function resolveDocLinkTarget(href: string): LegalDocKey | null {
  const normalized = href.trim().toLowerCase();
  if (normalized.includes("kebijakan-privasi-orcapedia.md")) return "privacy";
  if (normalized.includes("syarat-dan-ketentuan-orcapedia.md")) return "terms";
  if (normalized.includes("faq-orcapedia-pengguna.md")) return "faq";
  if (normalized.includes("faq-orcapedia-brand-guidelines.md")) return "faq";
  return null;
}

function renderInlineMarkdown(
  text: string,
  options: {
    keyPrefix: string;
    onSwitchDoc: (key: LegalDocKey) => void;
    onJumpAnchor: (anchor: string) => void;
  }
): ReactNode[] {
  const tokens: ReactNode[] = [];
  const pattern =
    /(\[([^\]]+)\]\(([^)]+)\)|\*\*([^*]+)\*\*|`([^`]+)`|\*([^*]+)\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let tokenIdx = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }

    const key = `${options.keyPrefix}-${tokenIdx++}`;

    if (match[2] !== undefined && match[3] !== undefined) {
      const label = match[2];
      const href = match[3].trim();
      const targetDoc = resolveDocLinkTarget(href);

      if (targetDoc) {
        tokens.push(
          <button
            key={key}
            type="button"
            onClick={() => options.onSwitchDoc(targetDoc)}
            className="font-semibold text-[#0D9488] underline decoration-[#0D9488]/60 underline-offset-2 transition hover:text-[#0F766E]"
          >
            {label}
          </button>
        );
      } else if (href.startsWith("#")) {
        const anchor = href.slice(1);
        tokens.push(
          <button
            key={key}
            type="button"
            onClick={() => options.onJumpAnchor(anchor)}
            className="font-semibold text-[#0D9488] underline decoration-[#0D9488]/60 underline-offset-2 transition hover:text-[#0F766E]"
          >
            {label}
          </button>
        );
      } else if (href.startsWith("https://") || href.startsWith("http://")) {
        tokens.push(
          <a
            key={key}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#0D9488] underline decoration-[#0D9488]/60 underline-offset-2 hover:text-[#0F766E]"
          >
            {label}
          </a>
        );
      } else {
        tokens.push(label);
      }
    } else if (match[4] !== undefined) {
      tokens.push(
        <strong key={key} className="font-semibold text-[#0F172A]">
          {renderInlineMarkdown(match[4], {
            ...options,
            keyPrefix: `${key}-b`,
          })}
        </strong>
      );
    } else if (match[5] !== undefined) {
      tokens.push(
        <code
          key={key}
          className="rounded-md bg-[#F1F5F9] px-1.5 py-0.5 font-mono text-[12px] text-[#0F172A] tabular-nums"
        >
          {match[5]}
        </code>
      );
    } else if (match[6] !== undefined) {
      tokens.push(
        <em key={key} className="italic text-[#334155]">
          {renderInlineMarkdown(match[6], {
            ...options,
            keyPrefix: `${key}-i`,
          })}
        </em>
      );
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }

  return tokens;
}

type MdBlock =
  | { type: "heading"; level: 1 | 2 | 3; text: string }
  | { type: "blockquote"; lines: string[] }
  | { type: "table"; headers: string[]; rows: string[][] }
  | {
      type: "list";
      ordered: boolean;
      items: Array<{ text: string; subItems: string[] }>;
    }
  | { type: "hr" }
  | { type: "paragraph"; lines: string[] };

function isTableSeparatorLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes("|")) return false;
  const cells = trimmed
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => c.trim());
  return cells.length > 0 && cells.every((c) => /^:?-{3,}:?$/.test(c));
}

function splitTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => c.trim());
}

function parseMarkdownBlocks(markdown: string): MdBlock[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: MdBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    if (/^-{3,}$/.test(trimmed)) {
      blocks.push({ type: "hr" });
      i++;
      continue;
    }

    const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      blocks.push({
        type: "heading",
        level: headingMatch[1].length as 1 | 2 | 3,
        text: headingMatch[2].trim(),
      });
      i++;
      continue;
    }

    if (trimmed.startsWith(">")) {
      const bqLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        bqLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i++;
      }
      blocks.push({ type: "blockquote", lines: bqLines });
      continue;
    }

    if (
      trimmed.includes("|") &&
      i + 1 < lines.length &&
      isTableSeparatorLine(lines[i + 1])
    ) {
      const headers = splitTableRow(trimmed);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length) {
        const rowTrimmed = lines[i].trim();
        if (!rowTrimmed || !rowTrimmed.includes("|")) break;
        rows.push(splitTableRow(rowTrimmed));
        i++;
      }
      blocks.push({ type: "table", headers, rows });
      continue;
    }

    const orderedMatch = rawLine.match(/^\s*(\d+)\.\s+(.+)$/);
    const unorderedMatch = rawLine.match(/^[-*]\s+(.+)$/);
    if (orderedMatch || unorderedMatch) {
      const ordered = Boolean(orderedMatch);
      const items: Array<{ text: string; subItems: string[] }> = [];
      while (i < lines.length) {
        const cur = lines[i];
        const subMatch = cur.match(/^\s{2,}[-*]\s+(.+)$/);
        if (subMatch && items.length > 0) {
          items[items.length - 1].subItems.push(subMatch[1].trim());
          i++;
          continue;
        }
        const itemMatch = ordered
          ? cur.match(/^\d+\.\s+(.+)$/)
          : cur.match(/^[-*]\s+(.+)$/);
        if (!itemMatch) break;
        items.push({ text: itemMatch[1].trim(), subItems: [] });
        i++;
      }
      blocks.push({ type: "list", ordered, items });
      continue;
    }

    const paraLines: string[] = [];
    while (i < lines.length) {
      const cur = lines[i];
      const curTrimmed = cur.trim();
      if (
        !curTrimmed ||
        /^-{3,}$/.test(curTrimmed) ||
        /^#{1,3}\s+/.test(curTrimmed) ||
        curTrimmed.startsWith(">") ||
        /^\d+\.\s+/.test(cur) ||
        /^[-*]\s+/.test(cur) ||
        (curTrimmed.includes("|") &&
          i + 1 < lines.length &&
          isTableSeparatorLine(lines[i + 1]))
      ) {
        break;
      }
      paraLines.push(curTrimmed);
      i++;
    }
    if (paraLines.length > 0) {
      blocks.push({ type: "paragraph", lines: paraLines });
    } else {
      i++;
    }
  }

  return blocks;
}

function LegalMarkdownContent({
  markdown,
  onSwitchDoc,
  onJumpAnchor,
}: {
  markdown: string;
  onSwitchDoc: (key: LegalDocKey) => void;
  onJumpAnchor: (anchor: string) => void;
}) {
  const blocks = useMemo(() => parseMarkdownBlocks(markdown), [markdown]);

  return (
    <div className="space-y-4 text-sm leading-relaxed text-[#334155]">
      {blocks.map((block, idx) => {
        const prefix = `md-${idx}`;
        const inlineOpts = { keyPrefix: prefix, onSwitchDoc, onJumpAnchor };

        if (block.type === "hr") {
          return <hr key={prefix} className="my-4 border-[#E2E8F0]" />;
        }

        if (block.type === "heading") {
          // Judul H1 sudah ditampilkan di header modal
          if (block.level === 1) return null;
          if (block.level === 2) {
            return (
              <h3
                key={prefix}
                id={`legal-sec-${slugifyHeading(block.text)}`}
                className="font-heading scroll-mt-4 pt-2 text-lg font-bold leading-snug text-[#0F172A]"
              >
                {renderInlineMarkdown(block.text, inlineOpts)}
              </h3>
            );
          }
          return (
            <h4
              key={prefix}
              className="font-heading pt-1 text-base font-semibold leading-snug text-[#0F172A]"
            >
              {renderInlineMarkdown(block.text, inlineOpts)}
            </h4>
          );
        }

        if (block.type === "blockquote") {
          const joined = block.lines.join(" ");
          const isAmberNote = /catatan penggunaan:/i.test(joined);
          return (
            <div
              key={prefix}
              className={`flex items-start gap-3 rounded-xl border p-4 text-sm leading-relaxed ${
                isAmberNote
                  ? "border-[#F59E0B]/50 bg-[#FFFBEB] text-[#78350F]"
                  : "border-[#0D9488]/30 bg-[#0D9488]/5 text-[#0F172A]"
              }`}
            >
              {isAmberNote ? (
                <AlertTriangle
                  className="mt-0.5 h-5 w-5 shrink-0 text-[#D97706]"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              ) : (
                <ShieldCheck
                  className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488]"
                  strokeWidth={2}
                  aria-hidden="true"
                />
              )}
              <div className="space-y-1.5">
                {block.lines.map((line, lineIdx) => (
                  <p key={`${prefix}-q-${lineIdx}`}>
                    {renderInlineMarkdown(line, {
                      ...inlineOpts,
                      keyPrefix: `${prefix}-q-${lineIdx}`,
                    })}
                  </p>
                ))}
              </div>
            </div>
          );
        }

        if (block.type === "table") {
          return (
            <div
              key={prefix}
              className="overflow-x-auto rounded-xl border border-[#E2E8F0]"
            >
              <table className="w-full min-w-[460px] border-collapse text-left text-xs sm:text-sm">
                <thead className="bg-[#F8FAFC] text-[#0F172A]">
                  <tr>
                    {block.headers.map((header, hIdx) => (
                      <th
                        key={`${prefix}-th-${hIdx}`}
                        className="border-b border-[#E2E8F0] px-3 py-2.5 font-semibold"
                      >
                        {renderInlineMarkdown(header, {
                          ...inlineOpts,
                          keyPrefix: `${prefix}-th-${hIdx}`,
                        })}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] bg-white">
                  {block.rows.map((row, rIdx) => (
                    <tr key={`${prefix}-tr-${rIdx}`}>
                      {row.map((cell, cIdx) => (
                        <td
                          key={`${prefix}-td-${rIdx}-${cIdx}`}
                          className="px-3 py-2.5 align-top text-[#334155] tabular-nums"
                        >
                          {renderInlineMarkdown(cell, {
                            ...inlineOpts,
                            keyPrefix: `${prefix}-td-${rIdx}-${cIdx}`,
                          })}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        if (block.type === "list") {
          const ListTag = block.ordered ? "ol" : "ul";
          return (
            <ListTag
              key={prefix}
              className={`space-y-1.5 pl-5 ${
                block.ordered ? "list-decimal" : "list-disc"
              }`}
            >
              {block.items.map((item, iIdx) => (
                <li key={`${prefix}-li-${iIdx}`} className="pl-1">
                  <span>
                    {renderInlineMarkdown(item.text, {
                      ...inlineOpts,
                      keyPrefix: `${prefix}-li-${iIdx}`,
                    })}
                  </span>
                  {item.subItems.length > 0 ? (
                    <ul className="mt-1.5 list-disc space-y-1 pl-5">
                      {item.subItems.map((sub, sIdx) => (
                        <li key={`${prefix}-li-${iIdx}-sub-${sIdx}`}>
                          {renderInlineMarkdown(sub, {
                            ...inlineOpts,
                            keyPrefix: `${prefix}-li-${iIdx}-sub-${sIdx}`,
                          })}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </li>
              ))}
            </ListTag>
          );
        }

        return (
          <div key={prefix} className="space-y-1.5">
            {block.lines.map((line, lIdx) => (
              <p key={`${prefix}-p-${lIdx}`}>
                {renderInlineMarkdown(line, {
                  ...inlineOpts,
                  keyPrefix: `${prefix}-p-${lIdx}`,
                })}
              </p>
            ))}
          </div>
        );
      })}
    </div>
  );
}

export interface LegalDocumentModalProps {
  open: boolean;
  initialDoc: LegalDocKey;
  onClose: () => void;
}

export function LegalDocumentModal({
  open,
  initialDoc,
  onClose,
}: LegalDocumentModalProps) {
  const [activeDoc, setActiveDoc] = useState<LegalDocKey>(initialDoc);
  const [docData, setDocData] = useState<LegalDocumentDTO | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      setActiveDoc(initialDoc);
    }
  }, [open, initialDoc]);

  const loadDocument = useCallback(async (key: LegalDocKey, force = false) => {
    if (!force && legalDocCache.has(key)) {
      setDocData(legalDocCache.get(key) ?? null);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/legal/${key}`);
      if (!res.ok) {
        setError("Dokumen belum dapat dimuat saat ini. Silakan coba lagi.");
        return;
      }
      const data = (await res.json()) as {
        ok: boolean;
        document?: LegalDocumentDTO;
      };
      if (!data.ok || !data.document) {
        setError("Dokumen tidak tersedia.");
        return;
      }
      legalDocCache.set(key, data.document);
      setDocData(data.document);
    } catch {
      setError("Koneksi terputus saat memuat dokumen. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    void loadDocument(activeDoc);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [open, activeDoc, loadDocument]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  const handleJumpAnchor = useCallback((anchor: string) => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const target = container.querySelector<HTMLElement>(
      `#legal-sec-${CSS.escape(anchor)}`
    );
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  if (!open) return null;

  const currentTabMeta = DOC_TABS.find((t) => t.key === activeDoc);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#0F172A]/60 p-3 backdrop-blur-sm sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-doc-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white text-[#0F172A] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header sticky dengan tab 3 dokumen */}
        <div className="shrink-0 border-b border-[#E2E8F0] bg-white px-5 pt-4 sm:px-6">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2
                id="legal-doc-modal-title"
                className="font-heading text-xl font-bold leading-tight text-[#0F172A]"
              >
                {docData?.key === activeDoc
                  ? docData.title
                  : currentTabMeta?.label ?? "Dokumen Legal OrcaPedia"}
              </h2>
              {docData?.key === activeDoc && docData.updatedAt ? (
                <p className="mt-1 text-xs text-[#475569]">
                  Terakhir diperbarui:{" "}
                  <span className="font-medium text-[#0F172A]">
                    {docData.updatedAt}
                  </span>
                </p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup dokumen"
              className="grid h-12 w-12 shrink-0 place-items-center rounded-xl text-[#475569] transition hover:bg-[#F1F5F9] hover:text-[#0F172A]"
            >
              <X className="h-5 w-5" strokeWidth={2} />
            </button>
          </div>

          <div
            role="tablist"
            aria-label="Pilih dokumen resmi OrcaPedia"
            className="mt-3 flex gap-1 overflow-x-auto"
          >
            {DOC_TABS.map((tab) => {
              const selected = activeDoc === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveDoc(tab.key)}
                  className={`inline-flex min-h-[48px] shrink-0 items-center border-b-2 px-3.5 text-sm font-semibold whitespace-nowrap transition ${
                    selected
                      ? "border-[#0D9488] text-[#0D9488]"
                      : "border-transparent text-[#475569] hover:text-[#0F172A]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Isi dokumen scrollable */}
        <div
          ref={scrollContainerRef}
          className="flex-1 overflow-y-auto px-5 py-5 sm:px-6"
        >
          {loading ? (
            <div className="animate-pulse space-y-3" aria-busy="true">
              <div className="h-5 w-2/3 rounded bg-[#E2E8F0]" />
              <div className="h-16 rounded-xl bg-[#E2E8F0]" />
              <div className="h-4 w-full rounded bg-[#E2E8F0]" />
              <div className="h-4 w-5/6 rounded bg-[#E2E8F0]" />
              <div className="h-4 w-4/5 rounded bg-[#E2E8F0]" />
              <div className="h-28 rounded-xl bg-[#E2E8F0]" />
            </div>
          ) : error ? (
            <div className="rounded-xl border border-[#F59E0B]/50 bg-[#FFFBEB] p-5 text-sm text-[#78350F]">
              <p className="font-semibold">{error}</p>
              <button
                type="button"
                onClick={() => void loadDocument(activeDoc, true)}
                className="mt-3 inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#F59E0B]/60 bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#F9FAFB]"
              >
                <RefreshCw className="h-4 w-4" strokeWidth={2} />
                Coba lagi
              </button>
            </div>
          ) : docData && docData.key === activeDoc ? (
            <LegalMarkdownContent
              markdown={docData.markdown}
              onSwitchDoc={setActiveDoc}
              onJumpAnchor={handleJumpAnchor}
            />
          ) : null}
        </div>

        {/* Footer sticky */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-[#E2E8F0] bg-[#F9FAFB] px-5 py-3 sm:px-6">
          <p className="hidden text-xs text-[#475569] sm:block">
            OrcaPedia · Edukasi &amp; Agregasi Informasi Reksa Dana
          </p>
          <button
            type="button"
            onClick={onClose}
            className="ml-auto inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#0D9488] px-6 text-sm font-semibold text-white transition hover:bg-[#0F766E]"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
