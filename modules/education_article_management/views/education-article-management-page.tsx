"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Archive,
  ArrowLeft,
  BookOpen,
  Check,
  CircleAlert,
  CirclePlay,
  Clock3,
  ExternalLink,
  FileClock,
  FileText,
  FlaskConical,
  History,
  Info,
  LockKeyhole,
  Plus,
  RefreshCw,
  Route,
  ShieldCheck,
  Timer,
  UnlockKeyhole,
  UserRound,
  X,
} from "lucide-react";
import { SiteHeader } from "@/shared/components/site-header";
import { ComplianceFooter } from "@/shared/components/compliance-footer";
import { DemoBanner } from "@/shared/components/demo-banner";
import { isPrototypeMode } from "@/shared/lib/app-mode";
import { useAuthSession } from "@/shared/lib/use-auth-status";
import { createDemoArticles, educationTopics } from "@/modules/education_article_management/data/demo-articles";
import {
  resolveLevel3UnlockReason,
  type EducationAccessContextDTO,
  type Level3UnlockReason,
} from "@/modules/education_article_management/types/education-access";
import type {
  ArticleSource,
  ArticleVersionStatus,
  EducationArticle,
  EducationArticleVersion,
  EducationLevel,
} from "@/modules/education_article_management/types/education-article";

type PageView = "catalog" | "detail" | "editorial";
type Scenario =
  | "anonymous"
  | "free"
  | "no-personalization"
  | "access-unavailable"
  | "quota-exhausted"
  | "premium"
  | "content-manager"
  | "reviewer";
type AccessDecision = "full" | "preview" | "login" | "unverified" | "quota";
type EditorState = {
  articleId?: string;
  versionNumber?: number;
  title: string;
  excerpt: string;
  body: string;
  level: EducationLevel;
  topicCode: string;
  estimatedReadMinutes: string;
  hasExternalData: boolean;
  sources: string;
  isSponsored: boolean;
  sponsorName: string;
  sponsorDisclosureReference: string;
  sponsorDisclosureApproved: boolean;
};
type DialogState =
  | { kind: "editor"; value: EditorState }
  | { kind: "review"; articleId: string }
  | { kind: "history"; articleId: string }
  | { kind: "archive"; articleId: string };

const SESSION_KEY = "orcapedia-demo-session";
const SCENARIO_KEY = "orcapedia-education-article-scenario";
const ARTICLES_KEY = "orcapedia-education-articles-demo-v1";
const BANNED_CLAIM = /(pasti\s+(untung|cuan|naik)|dijamin(\s+(untung|cuan|naik))?|tanpa\s+risiko|bebas\s+risiko)/i;
const statusLabels: Record<ArticleVersionStatus, string> = {
  DRAFT: "Draft",
  IN_REVIEW: "Dalam review",
  APPROVED: "Disetujui",
  REJECTED: "Ditolak",
  PUBLISHED: "Tayang",
  SUPERSEDED: "Digantikan",
};

function isScenario(value: string | null): value is Scenario {
  return value !== null && [
    "anonymous",
    "free",
    "no-personalization",
    "access-unavailable",
    "quota-exhausted",
    "premium",
    "content-manager",
    "reviewer",
  ].includes(value);
}

function isArticleList(value: unknown): value is EducationArticle[] {
  if (!Array.isArray(value)) return false;
  return value.every((article) =>
    typeof article?.id === "string" &&
    typeof article?.articleCode === "string" &&
    typeof article?.slug === "string" &&
    typeof article?.ownerName === "string" &&
    typeof article?.archived === "boolean" &&
    Array.isArray(article?.versions) &&
    article.versions.every((version: EducationArticleVersion) =>
      Number.isInteger(version.versionNumber) &&
      typeof version.title === "string" &&
      typeof version.excerpt === "string" &&
      Array.isArray(version.paragraphs) &&
      version.paragraphs.every((paragraph) => typeof paragraph === "string") &&
      Array.isArray(version.sources),
    ),
  );
}

function currentVersion(article: EducationArticle) {
  return [...article.versions].sort((a, b) => b.versionNumber - a.versionNumber)[0];
}

function publishedVersion(article: EducationArticle) {
  return article.versions.find((version) => version.status === "PUBLISHED");
}

function topicName(code: string) {
  return educationTopics.find((topic) => topic.code === code)?.name ?? "Topik lain";
}

function formatDate(value: string | undefined) {
  if (!value) return "Belum diterbitkan";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "Tanggal tidak tersedia";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function statusStyle(status: ArticleVersionStatus) {
  if (status === "PUBLISHED") return "border-transparent bg-[#0D9488] text-white";
  if (status === "IN_REVIEW") return "border-[#F59E0B]/40 bg-[#F59E0B]/15 text-[#854D0E]";
  if (status === "APPROVED") return "border-[#80CBC4] bg-[#80CBC4]/30 text-[#0F172A]";
  if (status === "REJECTED") return "border-[#F59E0B] bg-white text-[#854D0E]";
  return "border-[#E2E8F0] bg-[#F9FAFB] text-[#475569]";
}

function levelStyle(level: EducationLevel) {
  if (level === 1) return "bg-[#0D9488]/10 text-[#0D9488]";
  if (level === 2) return "bg-[#0F172A]/[0.06] text-[#0F172A]";
  return "bg-[#F59E0B]/15 text-[#854D0E]";
}

function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function parseSources(value: string): { sources: ArticleSource[]; error: string | null } {
  const lines = value.split("\n").map((line) => line.trim()).filter(Boolean);
  const sources: ArticleSource[] = [];

  for (const line of lines) {
    const [title, rawUrl] = line.split("|").map((part) => part.trim());
    if (!title || !rawUrl) {
      return { sources: [], error: "Gunakan format Nama sumber | https://alamat-sumber." };
    }

    try {
      const url = new URL(rawUrl);
      if (url.protocol !== "https:") {
        return { sources: [], error: "Tautan sumber harus menggunakan HTTPS." };
      }
      sources.push({ title, url: url.toString() });
    } catch {
      return { sources: [], error: "Periksa kembali alamat HTTPS pada sumber." };
    }
  }

  return { sources, error: null };
}

function sourcesToText(sources: ArticleSource[]) {
  return sources.map((source) => `${source.title} | ${source.url}`).join("\n");
}

function makeEditorState(
  article?: EducationArticle,
  version?: EducationArticleVersion,
): EditorState {
  return {
    articleId: article?.id,
    versionNumber: version?.versionNumber,
    title: version?.title ?? "",
    excerpt: version?.excerpt ?? "",
    body: version?.paragraphs.join("\n\n") ?? "",
    level: version?.level ?? 1,
    topicCode: version?.topicCode ?? educationTopics.find((topic) => topic.active)?.code ?? "dasar",
    estimatedReadMinutes: String(version?.estimatedReadMinutes ?? 4),
    hasExternalData: version?.hasExternalData ?? false,
    sources: sourcesToText(version?.sources ?? []),
    isSponsored: version?.isSponsored ?? false,
    sponsorName: version?.sponsorName ?? "Mitra Edukasi",
    sponsorDisclosureReference: version?.sponsorDisclosureReference ?? "",
    sponsorDisclosureApproved: version?.sponsorDisclosureApproved ?? false,
  };
}

function mapLearningPathUnitCode(code: string) {
  if (code === "LU-06") return "LU-02";
  if (code === "LU-12") return "LU-03";
  if (code === "LU-21") return "LU-04";
  if (code === "LU-22") return "LU-05";
  return code;
}

export function EducationArticleManagementPage({
  view,
  slug,
}: {
  view: PageView;
  slug?: string;
}) {
  const isPrototype = isPrototypeMode();
  const auth = useAuthSession();
  const router = useRouter();
  const hasManualScenarioOverrideRef = useRef(false);
  const [articles, setArticles] = useState<EducationArticle[]>(() => createDemoArticles());
  const [scenario, setScenario] = useState<Scenario>("anonymous");
  const [liveAccess, setLiveAccess] = useState<EducationAccessContextDTO | null>(null);
  const [accessError, setAccessError] = useState(false);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState("");
  const [topicFilter, setTopicFilter] = useState("all");
  const [levelFilter, setLevelFilter] = useState(0);
  const [learningPathOnly, setLearningPathOnly] = useState(false);
  const [editorialFilter, setEditorialFilter] = useState("all");
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [toast, setToast] = useState("");
  const [auditEntries, setAuditEntries] = useState<string[]>([]);
  const [rubrics, setRubrics] = useState([false, false, false]);
  const [reviewNote, setReviewNote] = useState("");
  const [formError, setFormError] = useState("");

  const syncAccessContext = useCallback(async () => {
    try {
      const res = await fetch("/api/education/articles", { cache: "no-store" });
      if (!res.ok) {
        setAccessError(true);
        return;
      }
      const data = (await res.json()) as {
        ok?: boolean;
        accessContext?: EducationAccessContextDTO;
      };
      if (data?.ok && data.accessContext) {
        setLiveAccess(data.accessContext);
        setAccessError(false);
      } else {
        setAccessError(true);
      }
    } catch {
      setAccessError(true);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const init = async () => {
      let signedIn = false;
      try {
        const rawSession = window.sessionStorage.getItem(SESSION_KEY);
        if (rawSession) {
          const session = JSON.parse(rawSession) as { expiresAt?: number };
          signedIn = typeof session.expiresAt === "number" && session.expiresAt > Date.now();
        }

        const savedScenario = window.sessionStorage.getItem(SCENARIO_KEY);
        if (isPrototype && isScenario(savedScenario)) {
          setScenario(savedScenario);
        } else {
          setScenario(signedIn ? "free" : "anonymous");
        }

        const storedArticles = window.sessionStorage.getItem(ARTICLES_KEY);
        if (storedArticles) {
          const parsed: unknown = JSON.parse(storedArticles);
          if (!isArticleList(parsed)) throw new Error("Struktur data demo tidak sesuai.");
          setArticles(parsed);
        }
      } catch (error) {
        setStorageError(
          error instanceof Error
            ? `Data artikel demo tidak dapat dimuat: ${error.message}`
            : "Data artikel demo tidak dapat dimuat.",
        );
        setArticles(createDemoArticles());
      }

      await syncAccessContext();
      if (!cancelled) {
        setReady(true);
      }
    };

    void init();

    const handleFocus = () => {
      void syncAccessContext();
    };
    window.addEventListener("focus", handleFocus);
    return () => {
      cancelled = true;
      window.removeEventListener("focus", handleFocus);
    };
  }, [isPrototype, syncAccessContext]);

  useEffect(() => {
    if (!ready) return;
    try {
      window.sessionStorage.setItem(ARTICLES_KEY, JSON.stringify(articles));
    } catch {
      setStorageError("Perubahan belum tersimpan di sesi browser ini. Periksa ruang penyimpanan browser.");
    }
  }, [articles, ready]);

  useEffect(() => {
    if (!dialog) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDialog(null);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [dialog]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(""), 3800);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const usePrototypeOverride = isPrototype && hasManualScenarioOverrideRef.current;
  const isLoggedIn = usePrototypeOverride
    ? scenario !== "anonymous"
    : Boolean(liveAccess?.authenticated || auth.authenticated);
  const isStaff = usePrototypeOverride
    ? scenario === "content-manager" || scenario === "reviewer"
    : auth.isStaff;
  const isContentManager = usePrototypeOverride
    ? scenario === "content-manager"
    : auth.user?.role === "CONTENT_MANAGER" || auth.user?.role === "ADMIN";
  const isReviewer = usePrototypeOverride
    ? scenario === "reviewer"
    : auth.user?.role === "REVIEWER" || auth.user?.role === "ADMIN";
  const effectivePackageCode = usePrototypeOverride
    ? (scenario === "premium" ? "PREMIUM" : "FREE")
    : (liveAccess?.packageCode ?? "FREE");
  const effectivePackageName = usePrototypeOverride
    ? (scenario === "premium" ? "Premium" : "Free")
    : (liveAccess?.packageName ?? "Free");
  const isPaidActive = usePrototypeOverride
    ? scenario === "premium"
    : Boolean(liveAccess?.isPaidActive);
  const isLevel2Unlimited = usePrototypeOverride
    ? scenario === "premium"
    : Boolean(liveAccess?.level2Unlimited);
  const isPremium = usePrototypeOverride
    ? scenario === "premium"
    : Boolean(liveAccess?.isPaidActive && liveAccess?.packageCode === "PREMIUM");
  const isPlusActive =
    !usePrototypeOverride &&
    Boolean(liveAccess?.isPaidActive && liveAccess?.packageCode === "PLUS");
  const plusCreditsRemaining = liveAccess?.plusCreditsRemaining ?? 0;
  const staffRoleLabel = usePrototypeOverride
    ? (scenario === "content-manager" ? "Content Manager" : "Reviewer")
    : auth.user?.role === "ADMIN"
      ? "Admin"
      : auth.user?.role === "CONTENT_MANAGER"
        ? "Content Manager"
        : auth.user?.role === "REVIEWER"
          ? "Reviewer"
          : "Staf";
  const headerBadgeLabel = isStaff
    ? isPaidActive
      ? `${staffRoleLabel} · ${effectivePackageName}`
      : staffRoleLabel
    : effectivePackageName;
  const activeLearningPathCodes = useMemo(() => {
    const serverCodes = liveAccess?.learningPathUnitCodes ?? [];
    if (!usePrototypeOverride && serverCodes.length > 0) {
      return new Set(serverCodes.map(mapLearningPathUnitCode));
    }
    return new Set(["LU-01", "LU-02", "LU-03", "LU-04"]);
  }, [liveAccess?.learningPathUnitCodes, usePrototypeOverride]);
  const liveArticles = useMemo(
    () => articles.filter((article) => !article.archived && publishedVersion(article)),
    [articles],
  );
  const selectedArticle = view === "detail"
    ? liveArticles.find((article) => article.slug === slug)
    : undefined;
  const selectedVersion = selectedArticle ? publishedVersion(selectedArticle) : undefined;

  const pushAudit = (articleCode: string, action: string) => {
    const time = new Intl.DateTimeFormat("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date());
    setAuditEntries((entries) => [`${time} · ${action} · ${articleCode}`, ...entries].slice(0, 8));
  };

  const changeScenario = (nextScenario: Scenario) => {
    hasManualScenarioOverrideRef.current = true;
    setScenario(nextScenario);
    setTopicFilter("all");
    setLevelFilter(0);
    setLearningPathOnly(false);
    try {
      window.sessionStorage.setItem(SCENARIO_KEY, nextScenario);
    } catch {
      setStorageError("Skenario tidak dapat disimpan di sesi browser ini.");
    }
  };

  const getLevel3UnlockReason = (
    article: EducationArticle,
    version: EducationArticleVersion,
  ): Level3UnlockReason => {
    if (usePrototypeOverride) {
      return scenario === "premium" ? "premium" : null;
    }
    return resolveLevel3UnlockReason(liveAccess, {
      slug: article.slug,
      learningUnitCode: version.learningUnitCode,
    });
  };

  const getAccessDecision = (
    level: EducationLevel,
    article?: EducationArticle,
    version?: EducationArticleVersion,
  ): AccessDecision => {
    if (level === 1) return "full";
    if (!isLoggedIn) return "login";
    if (
      (usePrototypeOverride && scenario === "access-unavailable") ||
      (!usePrototypeOverride && accessError)
    ) {
      return "unverified";
    }
    if (level === 2) {
      if (isLevel2Unlimited) return "full";
      if (
        (usePrototypeOverride && scenario === "quota-exhausted") ||
        (!usePrototypeOverride &&
          liveAccess?.level2Quota &&
          !liveAccess.level2Quota.unlimited &&
          liveAccess.level2Quota.remaining === 0)
      ) {
        return "quota";
      }
      return "full";
    }
    if (article && version && getLevel3UnlockReason(article, version) !== null) {
      return "full";
    }
    return isPremium ? "full" : "preview";
  };

  const openArticle = (article: EducationArticle) => {
    const version = publishedVersion(article);
    if (!version) return;
    router.push(`/education/${article.slug}`);
    setToast("Artikel dibuka.");
  };

  const resetDemoArticles = () => {
    try {
      window.sessionStorage.removeItem(ARTICLES_KEY);
      setArticles(createDemoArticles());
      setStorageError("");
      setToast("Data artikel demo dikembalikan ke contoh awal.");
    } catch {
      setStorageError("Data demo tidak dapat diatur ulang pada sesi browser ini.");
    }
  };

  const saveEditor = (editor: EditorState) => {
    const title = editor.title.trim();
    const excerpt = editor.excerpt.trim();
    const body = editor.body.trim();
    if (!title || !excerpt || !body) {
      setFormError("Judul, ringkasan, dan isi artikel wajib diisi.");
      return;
    }
    if (BANNED_CLAIM.test(`${title} ${excerpt} ${body}`)) {
      setFormError("Teks menyiratkan hasil yang pasti. Ubah menjadi materi edukasi tanpa klaim keuntungan (BR-51).");
      return;
    }

    const parsedSources = parseSources(editor.sources);
    if (parsedSources.error) {
      setFormError(parsedSources.error);
      return;
    }
    if (editor.isSponsored && (!editor.sponsorName.trim() || !editor.sponsorDisclosureReference.trim())) {
      setFormError("Materi sponsor memerlukan nama sponsor dan referensi disclosure.");
      return;
    }

    const paragraphs = body.split(/\n\s*\n/).map((paragraph) => paragraph.trim()).filter(Boolean);
    const now = new Date().toISOString().slice(0, 10);
    const readMinutes = Number(editor.estimatedReadMinutes);
    if (!Number.isInteger(readMinutes) || readMinutes < 1 || readMinutes > 120) {
      setFormError("Estimasi waktu baca harus berupa angka 1–120 menit.");
      return;
    }

    if (editor.articleId && editor.versionNumber) {
      const article = articles.find((item) => item.id === editor.articleId);
      const version = article?.versions.find((item) => item.versionNumber === editor.versionNumber);
      if (!article || !version || version.status !== "DRAFT") {
        setFormError("Hanya versi draft yang dapat diubah.");
        return;
      }

      setArticles((items) => items.map((item) => item.id !== article.id ? item : {
        ...item,
        versions: item.versions.map((itemVersion) => itemVersion.versionNumber !== version.versionNumber ? itemVersion : {
          ...itemVersion,
          title,
          excerpt,
          paragraphs,
          level: editor.level,
          topicCode: editor.topicCode,
          estimatedReadMinutes: readMinutes,
          hasExternalData: editor.hasExternalData,
          sources: parsedSources.sources,
          isSponsored: editor.isSponsored,
          sponsorName: editor.isSponsored ? editor.sponsorName.trim() : undefined,
          sponsorDisclosureReference: editor.isSponsored ? editor.sponsorDisclosureReference.trim() : undefined,
          sponsorDisclosureApproved: editor.isSponsored && editor.sponsorDisclosureApproved,
          updatedAt: now,
        }),
      }));
      pushAudit(article.articleCode, "Draft diperbarui");
      setToast("Draft tersimpan dan belum tampil di katalog.");
    } else {
      const id = `article-${Date.now()}`;
      const baseSlug = slugify(title) || "artikel-edukasi";
      const existingSlugs = new Set(articles.map((article) => article.slug));
      let slug = baseSlug;
      let suffix = 2;
      while (existingSlugs.has(slug)) {
        slug = `${baseSlug}-${suffix}`;
        suffix += 1;
      }
      const articleCode = `EDU-DEMO-${Date.now()}`;
      const newArticle: EducationArticle = {
        id,
        articleCode,
        slug,
        ownerName: "Content Manager",
        archived: false,
        versions: [{
          versionNumber: 1,
          status: "DRAFT",
          title,
          excerpt,
          paragraphs,
          level: editor.level,
          topicCode: editor.topicCode,
          estimatedReadMinutes: readMinutes,
          updatedAt: now,
          authorName: "Content Manager",
          sources: parsedSources.sources,
          hasExternalData: editor.hasExternalData,
          isSponsored: editor.isSponsored,
          sponsorName: editor.isSponsored ? editor.sponsorName.trim() : undefined,
          sponsorDisclosureReference: editor.isSponsored ? editor.sponsorDisclosureReference.trim() : undefined,
          sponsorDisclosureApproved: editor.isSponsored && editor.sponsorDisclosureApproved,
        }],
      };
      setArticles((items) => [newArticle, ...items]);
      pushAudit(articleCode, "Artikel dibuat sebagai draft");
      setToast("Draft tersimpan dan belum tampil di katalog.");
    }
    setDialog(null);
    setFormError("");
  };

  const submitForReview = (article: EducationArticle, version: EducationArticleVersion) => {
    if (BANNED_CLAIM.test(`${version.title} ${version.excerpt} ${version.paragraphs.join(" ")}`)) {
      setToast("Pengajuan ditolak karena terdapat klaim hasil pasti (BR-51).");
      return;
    }
    if (version.isSponsored && (!version.sponsorDisclosureReference || !version.sponsorDisclosureApproved)) {
      setToast("Disclosure sponsor harus dikonfirmasi sebelum review.");
      return;
    }
    if (version.hasExternalData && version.sources.length === 0) {
      setToast("Tambahkan sekurang-kurangnya satu sumber HTTPS sebelum mengajukan review.");
      return;
    }

    setArticles((items) => items.map((item) => item.id !== article.id ? item : {
      ...item,
      versions: item.versions.map((itemVersion) => itemVersion.versionNumber !== version.versionNumber ? itemVersion : {
        ...itemVersion,
        status: "IN_REVIEW",
        reviewerName: "Reviewer Edukasi",
        updatedAt: new Date().toISOString().slice(0, 10),
      }),
    }));
    pushAudit(article.articleCode, "Versi diajukan untuk review");
    setToast("Versi diajukan untuk review.");
  };

  const reviewVersion = (article: EducationArticle, approve: boolean) => {
    const version = currentVersion(article);
    const note = reviewNote.trim();
    if (approve && !rubrics.every(Boolean)) {
      setFormError("Centang ketiga rubrik sebelum menyetujui.");
      return;
    }
    if (!approve && !note) {
      setFormError("Catatan wajib diisi saat menolak versi.");
      return;
    }
    if (approve && BANNED_CLAIM.test(`${version.title} ${version.excerpt} ${version.paragraphs.join(" ")}`)) {
      setFormError("Versi mengandung klaim hasil pasti. Versi tidak dapat disetujui.");
      return;
    }

    setArticles((items) => items.map((item) => item.id !== article.id ? item : {
      ...item,
      versions: item.versions.map((itemVersion) => itemVersion.versionNumber !== version.versionNumber ? itemVersion : {
        ...itemVersion,
        status: approve ? "APPROVED" : "REJECTED",
        reviewerName: "Reviewer Edukasi",
        reviewNotes: approve ? undefined : note,
        updatedAt: new Date().toISOString().slice(0, 10),
      }),
    }));
    pushAudit(article.articleCode, approve ? "Versi disetujui" : "Versi ditolak");
    setDialog(null);
    setRubrics([false, false, false]);
    setReviewNote("");
    setFormError("");
    setToast(approve ? "Versi disetujui; belum tayang sampai diterbitkan." : "Versi ditolak dengan catatan.");
  };

  const publishVersion = (article: EducationArticle, version: EducationArticleVersion) => {
    if (version.status !== "APPROVED") return;
    if (version.isSponsored && (!version.sponsorDisclosureReference || !version.sponsorDisclosureApproved)) {
      setToast("Publikasi diblokir: disclosure sponsor belum diverifikasi.");
      return;
    }
    const now = new Date().toISOString().slice(0, 10);
    setArticles((items) => items.map((item) => item.id !== article.id ? item : {
      ...item,
      archived: false,
      versions: item.versions.map((itemVersion) => ({
        ...itemVersion,
        status: itemVersion.versionNumber === version.versionNumber
          ? "PUBLISHED"
          : itemVersion.status === "PUBLISHED" ? "SUPERSEDED" : itemVersion.status,
        publishedAt: itemVersion.versionNumber === version.versionNumber ? now : itemVersion.publishedAt,
        updatedAt: itemVersion.versionNumber === version.versionNumber ? now : itemVersion.updatedAt,
      })),
    }));
    pushAudit(article.articleCode, `Versi ${version.versionNumber} diterbitkan`);
    setToast("Versi baru diterbitkan; versi sebelumnya tersimpan sebagai histori.");
  };

  const createRevision = (article: EducationArticle) => {
    const published = publishedVersion(article);
    const latest = currentVersion(article);
    const source = published ?? latest;
    const versionNumber = Math.max(...article.versions.map((version) => version.versionNumber)) + 1;
    const revision: EducationArticleVersion = {
      ...source,
      versionNumber,
      status: "DRAFT",
      authorName: "Content Manager",
      reviewerName: undefined,
      reviewNotes: undefined,
      publishedAt: undefined,
      updatedAt: new Date().toISOString().slice(0, 10),
      sources: source.sources.map((item) => ({ ...item })),
    };
    setArticles((items) => items.map((item) => item.id !== article.id ? item : {
      ...item,
      archived: false,
      versions: [...item.versions, revision],
    }));
    pushAudit(article.articleCode, `Draft revisi v${versionNumber} dibuat`);
    setToast(`Versi ${versionNumber} dibuat sebagai draft. Versi yang tayang tidak berubah.`);
  };

  const archiveArticle = (article: EducationArticle) => {
    setArticles((items) => items.map((item) => item.id === article.id ? { ...item, archived: true } : item));
    pushAudit(article.articleCode, "Artikel diarsipkan");
    setDialog(null);
    setToast("Artikel diarsipkan. Riwayat versi tetap tersimpan.");
  };

  const openEditor = (article?: EducationArticle) => {
    if (article) {
      const version = currentVersion(article);
      setDialog({ kind: "editor", value: makeEditorState(article, version) });
    } else {
      setDialog({ kind: "editor", value: makeEditorState() });
    }
    setFormError("");
  };

  const filteredArticles = useMemo(() => {
    return liveArticles.filter((article) => {
      const version = publishedVersion(article);
      if (!version) return false;
      if (topicFilter !== "all" && version.topicCode !== topicFilter) return false;
      if (levelFilter > 0 && version.level !== levelFilter) return false;
      if (
        learningPathOnly &&
        (!version.learningUnitCode || !activeLearningPathCodes.has(version.learningUnitCode))
      ) {
        return false;
      }
      return true;
    });
  }, [activeLearningPathCodes, learningPathOnly, levelFilter, liveArticles, topicFilter]);

  const visibleTopics = educationTopics.filter((topic) => topic.active);
  const articleForDialog = dialog && "articleId" in dialog
    ? articles.find((article) => article.id === dialog.articleId)
    : undefined;

  if (!ready) {
    return (
      <main className="min-h-screen bg-[#F9FAFB] px-4 py-10" aria-label="Memuat Education Center">
        <div className="mx-auto max-w-6xl">
          <div className="h-28 animate-pulse rounded-2xl bg-[#E2E8F0]" />
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {[0, 1, 2].map((item) => <div key={item} className="h-56 animate-pulse rounded-2xl bg-[#E2E8F0]" />)}
          </div>
        </div>
      </main>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F9FAFB] text-[#0F172A]">
      <DemoBanner
        label="DATA SIMULASI"
        description="Peran, entitlement, data, dan alur editorial belum terhubung ke layanan produksi."
      >
        <label htmlFor="education-scenario" className="font-semibold text-[#92400E]">Skenario demo:</label>
        <select
          id="education-scenario"
          className="min-h-12 rounded-xl border border-[#F59E0B]/50 bg-white px-3 text-xs font-semibold text-[#0F172A]"
          value={scenario}
          onChange={(event) => changeScenario(event.target.value as Scenario)}
        >
          <option value="anonymous">Pengunjung anonim</option>
          <option value="free">Pengguna Free</option>
          <option value="no-personalization">PB-08 tidak tersedia</option>
          <option value="access-unavailable">Akses belum terverifikasi</option>
          <option value="quota-exhausted">Kuota Level 2 habis</option>
          <option value="premium">Subscriber Premium</option>
          <option value="content-manager">Content Manager</option>
          <option value="reviewer">Reviewer</option>
        </select>
      </DemoBanner>

      <SiteHeader
        ariaLabel="Navigasi Education Center"
        navItems={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Artikel", href: "/education", active: view !== "editorial", icon: BookOpen },
          { label: "Video", href: "/video", icon: CirclePlay },
          { label: "Level 1", href: "/foundation" },
          { label: "Level 2", href: "/belajar/level-2" },
          { label: "Level 3", href: "/belajar/level-3" },
          ...(isStaff
            ? [
                {
                  label: "Editorial",
                  href: "/education/editorial",
                  active: view === "editorial",
                  icon: FileText,
                },
              ]
            : []),
        ]}
        rightSlot={
          !isLoggedIn ? (
            <button type="button" onClick={() => router.push("/masuk")} className="min-h-12 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white hover:bg-[#0F766E]">
              Masuk
            </button>
          ) : (
            <span
              className={`hidden rounded-full border px-3 py-1.5 text-xs font-semibold sm:inline-flex ${
                isPaidActive
                  ? "border-[#0D9488]/30 bg-[#0D9488]/10 text-[#0D9488]"
                  : "border-[#E2E8F0] bg-[#F9FAFB] text-[#475569]"
              }`}
              data-package-code={effectivePackageCode}
            >
              {headerBadgeLabel}
            </span>
          )
        }
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-12 pt-6">
        {storageError && (
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3 rounded-xl border border-[#F59E0B]/50 bg-[#FFF9ED] p-4 text-sm" role="alert">
            <p className="flex items-start gap-2"><CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#92400E]" />{storageError}</p>
            <button type="button" onClick={resetDemoArticles} className="min-h-12 rounded-lg border border-[#F59E0B]/50 px-3 font-semibold">Atur ulang data demo</button>
          </div>
        )}

        {view === "catalog" && (
          <>
            <section className="relative overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white p-6 md:p-8">
              <div className="pointer-events-none absolute -right-8 -top-20 h-72 w-72 rounded-full border border-[#0D9488]/10" />
              <div className="pointer-events-none absolute -right-2 -top-14 h-60 w-60 rounded-full border border-[#0D9488]/10" />
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#0D9488]">Pusat Edukasi OrcaPedia</p>
              <h1 className="mt-2 font-heading text-[28px] font-bold leading-tight md:text-4xl">Education Center</h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-[#475569] md:text-base">
                Artikel reksa dana berbahasa sederhana, dari dasar sampai analisis. Pilih topik dan level, lalu baca dengan ritme Anda sendiri.
              </p>
            </section>

            {!isLoggedIn ? (
              <div className="mt-5 flex flex-wrap items-center gap-3 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 text-sm leading-6">
                <Info className="h-5 w-5 shrink-0 text-[#0D9488]" strokeWidth={2} />
                <p className="flex-1">Anda sedang melihat katalog umum. Masuk untuk melihat relevansi jalur belajar dan status kuota Level 2. Materi Level 1 tersedia gratis.</p>
                <button type="button" onClick={() => router.push("/masuk")} className="inline-flex min-h-12 items-center rounded-xl border border-[#0D9488] px-3.5 text-sm font-semibold text-[#0D9488] hover:bg-[#0D9488]/10">Masuk</button>
              </div>
            ) : scenario === "no-personalization" ? (
              <div className="mt-5 flex items-start gap-3 rounded-xl border border-[#F59E0B]/40 bg-[#FFF9ED] px-4 py-3 text-sm leading-6">
                <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#92400E]" />
                <p><strong>Rekomendasi jalur belajar belum tersedia.</strong> Katalog umum tetap dapat Anda jelajahi berdasarkan topik dan level.</p>
              </div>
            ) : null}

            <section className="mt-5" aria-label="Filter artikel">
              <div className="flex gap-2 overflow-x-auto pb-2" role="group" aria-label="Filter topik">
                <button type="button" aria-pressed={topicFilter === "all"} onClick={() => setTopicFilter("all")} className={`min-h-12 shrink-0 rounded-full border px-4 text-sm font-medium ${topicFilter === "all" ? "border-[#0F172A] bg-[#0F172A] text-white" : "border-[#E2E8F0] bg-white text-[#475569]"}`}>
                  Semua topik <span className="tabular-nums opacity-75">{liveArticles.length}</span>
                </button>
                {visibleTopics.map((topic) => {
                  const count = liveArticles.filter((article) => publishedVersion(article)?.topicCode === topic.code).length;
                  return (
                    <button key={topic.code} type="button" aria-pressed={topicFilter === topic.code} onClick={() => setTopicFilter(topic.code)} className={`min-h-12 shrink-0 rounded-full border px-4 text-sm font-medium ${topicFilter === topic.code ? "border-[#0F172A] bg-[#0F172A] text-white" : "border-[#E2E8F0] bg-white text-[#475569]"}`}>
                      {topic.name} <span className="tabular-nums opacity-75">{count}</span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <div className="inline-flex overflow-hidden rounded-xl border border-[#E2E8F0] bg-white" role="group" aria-label="Filter level">
                  {[0, 1, 2, 3].map((level) => (
                    <button key={level} type="button" aria-pressed={levelFilter === level} onClick={() => setLevelFilter(level)} className={`min-h-12 border-r border-[#E2E8F0] px-3 text-sm last:border-r-0 ${levelFilter === level ? "bg-[#0D9488] font-semibold text-white" : "text-[#475569] hover:bg-[#F9FAFB]"}`}>
                      {level === 0 ? "Semua level" : `Level ${level}`}
                    </button>
                  ))}
                </div>
                {isLoggedIn && scenario !== "no-personalization" && (
                  <label className="inline-flex min-h-12 cursor-pointer items-center gap-2 text-sm text-[#475569]">
                    <input type="checkbox" checked={learningPathOnly} onChange={(event) => setLearningPathOnly(event.target.checked)} className="h-5 w-5 accent-[#0D9488]" />
                    {isPrototype ? "Hanya artikel di jalur belajar demo" : "Hanya artikel di jalur belajar Anda"}
                  </label>
                )}
                <span className="ml-auto text-sm text-[#475569]"><span className="tabular-nums">{filteredArticles.length}</span> artikel</span>
              </div>
            </section>

            {filteredArticles.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center">
                <BookOpen className="mx-auto h-8 w-8 text-[#475569]" />
                <h2 className="mt-3 font-heading font-bold">Belum ada artikel untuk filter ini</h2>
                <p className="mt-1 text-sm text-[#475569]">Coba pilih topik atau level lain.</p>
                <button type="button" onClick={() => { setTopicFilter("all"); setLevelFilter(0); setLearningPathOnly(false); }} className="mt-4 min-h-12 font-semibold text-[#0D9488]">Atur ulang filter</button>
              </div>
            ) : (
              <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {filteredArticles.map((article) => {
                  const version = publishedVersion(article);
                  if (!version) return null;
                  const onLearningPath =
                    isLoggedIn &&
                    scenario !== "no-personalization" &&
                    Boolean(
                      version.learningUnitCode &&
                        activeLearningPathCodes.has(version.learningUnitCode),
                    );
                  const unlockReason = version.level === 3
                    ? getLevel3UnlockReason(article, version)
                    : null;
                  const accessLabel = version.level === 1
                    ? "Gratis"
                    : version.level === 2
                      ? isLevel2Unlimited ? "Unlimited" : "Kuota Level 2"
                      : unlockReason === "premium"
                        ? "Termasuk Premium"
                        : unlockReason === "purchased"
                          ? "Dimiliki · My Library"
                          : unlockReason === "plus_credit"
                            ? "Terbuka · Kredit Plus"
                            : isPlusActive && plusCreditsRemaining > 0
                              ? "Kredit Plus tersedia · ada preview"
                              : "Berbayar · ada preview";
                  const AccessIcon =
                    version.level === 1 ||
                    (version.level === 2 && isLevel2Unlimited) ||
                    (version.level === 3 && unlockReason !== null)
                      ? UnlockKeyhole
                      : version.level === 2
                        ? Timer
                        : LockKeyhole;
                  return (
                    <article key={article.id} className="flex flex-col rounded-2xl border border-[#E2E8F0] bg-white p-5 transition-colors hover:border-[#0D9488]">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${levelStyle(version.level)}`}>Level {version.level}</span>
                        <span className="rounded-full border border-[#E2E8F0] bg-[#F9FAFB] px-2.5 py-1 text-xs text-[#475569]">{topicName(version.topicCode)}</span>
                        {onLearningPath && <span className="inline-flex items-center gap-1 rounded-full bg-[#80CBC4]/30 px-2.5 py-1 text-xs font-medium text-[#0F172A]"><Route className="h-3 w-3" strokeWidth={2} /> {isPrototype ? "Jalur demo" : "Jalur belajar"}</span>}
                        {version.isSponsored && <span className="rounded-full bg-[#F59E0B]/15 px-2.5 py-1 text-xs font-semibold text-[#854D0E]">Materi sponsor</span>}
                      </div>
                      <h2 className="mt-4 font-heading text-lg font-bold leading-snug">{version.title}</h2>
                      <p className="mt-2 flex-1 text-sm leading-6 text-[#475569]">{version.excerpt}</p>
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569]">
                        <span className="inline-flex items-center gap-1.5"><AccessIcon className="h-4 w-4" />{accessLabel}</span>
                        <span className="tabular-nums">±{version.estimatedReadMinutes} menit · Diperbarui {formatDate(version.updatedAt)}</span>
                      </div>
                      <button type="button" onClick={() => openArticle(article)} className="mt-4 min-h-12 w-full rounded-xl border border-[#0D9488] font-semibold text-[#0D9488] transition-colors hover:bg-[#0D9488] hover:text-white">
                        Baca artikel
                      </button>
                    </article>
                  );
                })}
              </div>
            )}
            <p className="mt-6 max-w-4xl text-xs leading-5 text-[#475569]">
              Label level adalah pengelompokan materi, bukan keputusan hak akses. Materi edukatif ini bukan nasihat investasi atau rekomendasi beli/jual. Kinerja masa lalu tidak menjamin kinerja masa depan.
            </p>
          </>
        )}

        {view === "detail" && (
          !selectedArticle || !selectedVersion ? (
            <div className="mx-auto max-w-xl rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center">
              <FileText className="mx-auto h-9 w-9 text-[#475569]" />
              <h1 className="mt-3 font-heading text-xl font-bold">Artikel tidak tersedia</h1>
              <p className="mt-2 text-sm text-[#475569]">Artikel ini belum diterbitkan atau sudah tidak ditayangkan.</p>
              <button type="button" onClick={() => router.push("/education")} className="mt-4 min-h-12 font-semibold text-[#0D9488]">Kembali ke Education Center</button>
            </div>
          ) : (
            <article className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
              <div className="min-w-0">
                <button type="button" onClick={() => router.push("/education")} className="mb-4 inline-flex min-h-12 items-center gap-2 text-sm font-medium text-[#475569] hover:text-[#0D9488]">
                  <ArrowLeft className="h-4 w-4" /> Education Center
                </button>
                <div className="flex flex-wrap gap-2">
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${levelStyle(selectedVersion.level)}`}>Level {selectedVersion.level}</span>
                  <span className="rounded-full border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs text-[#475569]">{topicName(selectedVersion.topicCode)}</span>
                </div>
                <h1 className="mt-3 max-w-4xl font-heading text-[28px] font-bold leading-tight md:text-4xl">{selectedVersion.title}</h1>
                <p className="mt-3 text-sm leading-6 text-[#475569]">
                  Oleh {selectedVersion.authorName} · Terbit {formatDate(selectedVersion.publishedAt)} · Diperbarui {formatDate(selectedVersion.updatedAt)} · ±{selectedVersion.estimatedReadMinutes} menit · Versi {selectedVersion.versionNumber}
                </p>

                {selectedVersion.isSponsored && (
                  <div className="mt-6 rounded-xl border border-[#F59E0B]/40 bg-[#FFF9ED] p-4 text-sm leading-6 text-[#475569]">
                    <strong className="text-[#854D0E]">Materi sponsor.</strong> Artikel ini didukung oleh {selectedVersion.sponsorName ?? "mitra edukasi"}. Dukungan sponsor tidak memengaruhi isi edukasi atau perbandingan produk.
                    <span className="ml-1">Referensi disclosure: <span className="tabular-nums">{selectedVersion.sponsorDisclosureReference}</span>.</span>
                  </div>
                )}

                {(() => {
                  const access = getAccessDecision(
                    selectedVersion.level,
                    selectedArticle,
                    selectedVersion,
                  );
                  const displayedParagraphs = access === "full"
                    ? selectedVersion.paragraphs
                    : access === "preview"
                      ? selectedVersion.paragraphs.slice(0, 1)
                      : [];
                  const showLevel2QuotaBanner =
                    selectedVersion.level === 2 &&
                    isLoggedIn &&
                    !isLevel2Unlimited &&
                    access === "full";
                  const l2Quota = liveAccess?.level2Quota;
                  return (
                    <>
                      {showLevel2QuotaBanner && (
                        <div className="mt-5 flex items-start gap-3 rounded-xl border border-[#0D9488]/20 bg-[#0D9488]/5 p-4 text-sm leading-6">
                          <Timer className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488]" strokeWidth={2} />
                          <p>
                            {!usePrototypeOverride && l2Quota && !l2Quota.unlimited ? (
                              <>
                                Sisa kuota Level 2 Anda: <strong className="tabular-nums">{l2Quota.remaining ?? 0} dari {l2Quota.limit} unit</strong>. Tingkatkan ke paket berbayar untuk akses tanpa batas.
                              </>
                            ) : (
                              <>
                                Contoh status kuota Level 2 berasal dari skenario demo. Kuota sebenarnya tidak berubah saat Anda membaca halaman ini.
                              </>
                            )}
                          </p>
                        </div>
                      )}
                      <div className="prose mt-6 max-w-none">
                        {displayedParagraphs.map((paragraph, index) => (
                          <p key={`${selectedArticle.id}-${index}`} className="mb-4 max-w-[68ch] text-base leading-[1.75] text-[#1E293B]">{paragraph}</p>
                        ))}
                      </div>
                      {access === "preview" && (
                        <div className="mt-5 rounded-2xl border border-[#F59E0B]/40 bg-[#FFF9ED] p-5">
                          <div className="flex items-start gap-3">
                            <LockKeyhole className="mt-1 h-5 w-5 shrink-0 text-[#854D0E]" strokeWidth={2} />
                            <div>
                              <h2 className="font-heading text-lg font-bold">Lanjutan artikel ini berbayar</h2>
                              <p className="mt-2 text-sm leading-6 text-[#475569]">
                                {isPlusActive && plusCreditsRemaining > 0 ? (
                                  <>
                                    Anda sedang membaca preview. Paket Plus Anda memiliki <strong className="tabular-nums">{plusCreditsRemaining} kredit Level 3</strong> tersisa yang dapat ditukarkan di halaman Level 3.
                                  </>
                                ) : (
                                  <>
                                    Anda sedang membaca preview. Isi lengkap Level 3 memerlukan paket Premium, penukaran kredit Plus, atau pembelian satuan.
                                  </>
                                )}
                              </p>
                              <div className="mt-3 flex flex-wrap gap-2">
                                <button type="button" onClick={() => router.push("/belajar/level-3")} className="min-h-12 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white hover:bg-[#0F766E]">
                                  {isPlusActive && plusCreditsRemaining > 0 ? "Tukar kredit di Level 3" : "Buka Level 3"}
                                </button>
                                <button type="button" onClick={() => router.push("/paket")} className="min-h-12 rounded-xl border border-[#E2E8F0] bg-white px-4 text-sm font-semibold text-[#0F172A] hover:bg-[#F9FAFB]">
                                  {isPrototype ? "Lihat paket (demo)" : "Lihat paket"}
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                      {access === "login" && (
                        <div className="mt-5 rounded-2xl border border-[#0D9488]/30 bg-white p-5">
                          <div className="flex items-start gap-3">
                            <UserRound className="mt-1 h-5 w-5 shrink-0 text-[#0D9488]" strokeWidth={2} />
                            <div>
                              <h2 className="font-heading text-lg font-bold">Masuk untuk melanjutkan membaca</h2>
                              <p className="mt-2 text-sm leading-6 text-[#475569]">Artikel Level 2 dan Level 3 memerlukan pemeriksaan akses. Materi Level 1 tetap gratis.</p>
                              <button type="button" onClick={() => router.push("/masuk")} className="mt-3 min-h-12 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white">Masuk</button>
                            </div>
                          </div>
                        </div>
                      )}
                      {access === "unverified" && (
                        <div className="mt-5 rounded-2xl border border-[#F59E0B]/50 bg-[#FFF9ED] p-5" role="alert">
                          <div className="flex items-start gap-3">
                            <ShieldCheck className="mt-1 h-5 w-5 shrink-0 text-[#854D0E]" strokeWidth={2} />
                            <div>
                              <h2 className="font-heading text-lg font-bold">Status akses belum dapat diverifikasi</h2>
                              <p className="mt-2 text-sm leading-6 text-[#475569]">Demi keamanan, isi artikel tidak ditampilkan sampai layanan akses mengonfirmasi hak Anda.</p>
                              <button
                                type="button"
                                onClick={() => {
                                  if (usePrototypeOverride) {
                                    setToast("Layanan akses belum tersedia pada skenario demo; konten tetap dikunci.");
                                  } else {
                                    void syncAccessContext();
                                  }
                                }}
                                className="mt-3 inline-flex min-h-12 items-center gap-2 font-semibold text-[#0D9488]"
                              >
                                <RefreshCw className="h-4 w-4" strokeWidth={2} /> Coba lagi
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                      {access === "quota" && (
                        <div className="mt-5 rounded-2xl border border-[#F59E0B]/50 bg-[#FFF9ED] p-5">
                          <div className="flex items-start gap-3">
                            <Clock3 className="mt-1 h-5 w-5 shrink-0 text-[#854D0E]" strokeWidth={2} />
                            <div>
                              <h2 className="font-heading text-lg font-bold">
                                {usePrototypeOverride ? "Kuota Level 2 demo telah habis" : "Kuota Level 2 Anda telah habis"}
                              </h2>
                              <p className="mt-2 text-sm leading-6 text-[#475569]">Isi artikel tidak ditampilkan sampai waktu reset berakhir atau Anda mengaktifkan paket berbayar.</p>
                              <div className="mt-3 flex flex-wrap gap-2">
                                <button type="button" onClick={() => router.push("/paket")} className="min-h-12 rounded-xl bg-[#0D9488] px-4 text-sm font-semibold text-white">Lihat paket</button>
                                <button type="button" onClick={() => router.push("/education")} className="min-h-12 px-2 font-semibold text-[#0D9488]">Kembali ke katalog</button>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                      {access === "full" && selectedVersion.sources.length > 0 && (
                        <section className="mt-8 border-t border-[#E2E8F0] pt-5" aria-labelledby="education-sources">
                          <h2 id="education-sources" className="font-heading text-lg font-bold">Sumber dan referensi</h2>
                          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm">
                            {selectedVersion.sources.map((source) => (
                              <li key={source.url}>
                                <a href={source.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center gap-1.5 text-[#0D9488] underline">
                                  {source.title}<ExternalLink className="h-3.5 w-3.5" strokeWidth={2} />
                                </a>
                              </li>
                            ))}
                          </ol>
                        </section>
                      )}
                    </>
                  );
                })()}
              </div>

              <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
                <section className="rounded-2xl border border-[#E2E8F0] bg-white p-4 text-sm">
                  <h2 className="font-heading font-bold">Tentang artikel ini</h2>
                  <dl className="mt-3 space-y-2 text-[#475569]">
                    <div className="flex justify-between gap-3"><dt>Pemilik</dt><dd className="text-right text-[#0F172A]">{selectedArticle.ownerName}</dd></div>
                    <div className="flex justify-between gap-3"><dt>Reviewer</dt><dd className="text-right text-[#0F172A]">{selectedVersion.reviewerName ?? "Belum ditetapkan"}</dd></div>
                    <div className="flex justify-between gap-3"><dt>Status</dt><dd><span className="rounded-full bg-[#0D9488] px-2 py-1 text-xs font-semibold text-white">Tayang</span></dd></div>
                  </dl>
                </section>
                <section className="flex gap-2 rounded-xl border border-[#E2E8F0] bg-white p-4 text-xs leading-5 text-[#475569]">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]" />
                  <p>Artikel ini bersifat edukatif, bukan nasihat investasi atau rekomendasi beli/jual. Kinerja masa lalu tidak menjamin kinerja masa depan. OrcaPedia tidak menerima dana investasi.</p>
                </section>
              </aside>
            </article>
          )
        )}

        {view === "editorial" && (
          !isPrototype && auth.loading ? (
            <div className="mx-auto max-w-xl rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center" aria-label="Memeriksa hak akses">
              <div className="mx-auto h-10 w-10 animate-pulse rounded-full bg-[#80CBC4]/40" />
              <p className="mt-4 text-sm font-semibold text-[#475569]">Memeriksa hak akses...</p>
            </div>
          ) : !isStaff ? (
            <div className="mx-auto max-w-xl rounded-2xl border border-[#F59E0B]/50 bg-[#FFF9ED] p-6 text-center" role="alert">
              <LockKeyhole className="mx-auto h-8 w-8 text-[#854D0E]" strokeWidth={2} />
              <h1 className="mt-3 font-heading text-xl font-bold">Editorial hanya untuk peran staf</h1>
              <p className="mt-2 text-sm leading-6 text-[#475569]">
                {isPrototype
                  ? "Editorial artikel hanya tersedia untuk peran Content Manager, Reviewer, atau Admin. Pilih peran staf pada skenario demo untuk meninjau tampilan editorial."
                  : "Editorial artikel hanya tersedia untuk peran Content Manager, Reviewer, atau Admin. Akun Anda saat ini tidak memiliki izin untuk mengakses halaman ini."}
              </p>
              <button type="button" onClick={() => router.push("/education")} className="mt-4 min-h-12 font-semibold text-[#0D9488]">Kembali ke Education Center</button>
            </div>
          ) : (
            <section>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h1 className="font-heading text-[28px] font-bold leading-tight md:text-4xl">Editorial Artikel</h1>
                  <p className="mt-1 text-sm leading-6 text-[#475569]">Kelola draft, review, publikasi, dan arsip. Perubahan tersimpan sementara di sesi browser demo.</p>
                </div>
                {isContentManager && (
                  <button type="button" onClick={() => openEditor()} className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#0D9488] px-4 font-semibold text-white hover:bg-[#0B7F75]">
                    <Plus className="h-4 w-4" /> Artikel baru
                  </button>
                )}
              </div>

              <div className="mt-4 flex items-start gap-3 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 text-sm leading-6">
                <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488]" />
                <p>Anda masuk sebagai <strong>{isContentManager ? "Content Manager" : "Reviewer"}</strong>.</p>
              </div>

              <div className="mt-5 flex gap-2 overflow-x-auto pb-2" role="group" aria-label="Filter status artikel">
                {[
                  ["all", "Semua"],
                  ["DRAFT", "Draft"],
                  ["IN_REVIEW", "Dalam review"],
                  ["APPROVED", "Disetujui"],
                  ["REJECTED", "Ditolak"],
                  ["PUBLISHED", "Tayang"],
                  ["ARCHIVED", "Arsip"],
                ].map(([filter, label]) => {
                  const count = articles.filter((article) => filter === "all"
                    ? true
                    : filter === "ARCHIVED"
                      ? article.archived
                      : !article.archived && currentVersion(article).status === filter).length;
                  return (
                    <button key={filter} type="button" aria-pressed={editorialFilter === filter} onClick={() => setEditorialFilter(filter)} className={`min-h-12 shrink-0 rounded-full border px-4 text-sm ${editorialFilter === filter ? "border-[#0F172A] bg-[#0F172A] font-semibold text-white" : "border-[#E2E8F0] bg-white text-[#475569]"}`}>
                      {label} <span className="tabular-nums opacity-75">{count}</span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-2 space-y-3">
                {articles.filter((article) => editorialFilter === "all"
                  ? true
                  : editorialFilter === "ARCHIVED"
                    ? article.archived
                    : !article.archived && currentVersion(article).status === editorialFilter)
                  .map((article) => {
                    const latest = currentVersion(article);
                    const published = publishedVersion(article);
                    const status = article.archived ? "SUPERSEDED" : latest.status;
                    return (
                      <article key={article.id} className="rounded-2xl border border-[#E2E8F0] bg-white p-4 md:p-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${statusStyle(status)}`}>{article.archived ? "Diarsipkan" : statusLabels[latest.status]}</span>
                              {published && latest.status !== "PUBLISHED" && !article.archived && <span className="rounded-full bg-[#0D9488]/10 px-2.5 py-1 text-xs font-semibold text-[#0D9488]">v{published.versionNumber} masih tayang</span>}
                              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${levelStyle(latest.level)}`}>Level {latest.level}</span>
                              {latest.isSponsored && <span className="rounded-full bg-[#F59E0B]/15 px-2.5 py-1 text-xs font-semibold text-[#854D0E]">Sponsor</span>}
                            </div>
                            <h2 className="mt-2 font-heading font-bold leading-snug">{latest.title}</h2>
                            <p className="mt-1 text-xs leading-5 text-[#475569]">{topicName(latest.topicCode)} · Versi {latest.versionNumber} · Pemilik: {article.ownerName} · Reviewer: {latest.reviewerName ?? "Belum ditetapkan"}</p>
                            {latest.status === "REJECTED" && latest.reviewNotes && (
                              <p className="mt-3 rounded-lg border border-[#F59E0B]/30 bg-[#FFF9ED] px-3 py-2 text-sm leading-5"><strong>Catatan reviewer:</strong> {latest.reviewNotes}</p>
                            )}
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {isContentManager && !article.archived && latest.status === "DRAFT" && (
                              <>
                                <button type="button" onClick={() => openEditor(article)} className="inline-flex min-h-12 items-center gap-2 rounded-lg border border-[#E2E8F0] px-3 text-sm font-semibold hover:bg-[#F9FAFB]"><FileText className="h-4 w-4" /> Edit draft</button>
                                <button type="button" onClick={() => submitForReview(article, latest)} className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-[#0D9488] px-3 text-sm font-semibold text-white"><Check className="h-4 w-4" /> Ajukan review</button>
                              </>
                            )}
                            {isContentManager && !article.archived && latest.status === "REJECTED" && (
                              <button type="button" onClick={() => createRevision(article)} className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-[#0D9488] px-3 text-sm font-semibold text-white"><Plus className="h-4 w-4" /> Buat revisi</button>
                            )}
                            {isContentManager && !article.archived && latest.status === "APPROVED" && (
                              <button type="button" onClick={() => publishVersion(article, latest)} className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-[#0D9488] px-3 text-sm font-semibold text-white"><Check className="h-4 w-4" /> Terbitkan</button>
                            )}
                            {isContentManager && !article.archived && latest.status === "PUBLISHED" && (
                              <>
                                <button type="button" onClick={() => createRevision(article)} className="inline-flex min-h-12 items-center gap-2 rounded-lg border border-[#E2E8F0] px-3 text-sm font-semibold"><Plus className="h-4 w-4" /> Buat revisi</button>
                                <button type="button" onClick={() => setDialog({ kind: "archive", articleId: article.id })} className="inline-flex min-h-12 items-center gap-2 rounded-lg border border-[#E2E8F0] px-3 text-sm font-semibold"><Archive className="h-4 w-4" /> Arsipkan</button>
                              </>
                            )}
                            {isReviewer && !article.archived && latest.status === "IN_REVIEW" && (
                              <button type="button" onClick={() => { setRubrics([false, false, false]); setReviewNote(""); setFormError(""); setDialog({ kind: "review", articleId: article.id }); }} className="inline-flex min-h-12 items-center gap-2 rounded-lg bg-[#0D9488] px-3 text-sm font-semibold text-white"><Check className="h-4 w-4" strokeWidth={2} /> Tinjau</button>
                            )}
                            <button type="button" onClick={() => setDialog({ kind: "history", articleId: article.id })} className="inline-flex min-h-12 items-center gap-2 rounded-lg border border-[#E2E8F0] px-3 text-sm font-semibold"><History className="h-4 w-4" /> Riwayat</button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
              </div>

              <section className="mt-8 rounded-2xl border border-[#E2E8F0] bg-white p-4" aria-labelledby="demo-audit-title">
                <h2 id="demo-audit-title" className="inline-flex items-center gap-2 font-heading font-bold"><FileClock className="h-4 w-4 text-[#0D9488]" /> Audit terbaru (simulasi PB-30)</h2>
                <ul className="mt-3 space-y-2 text-sm leading-5 text-[#475569]">
                  {auditEntries.length ? auditEntries.map((entry, index) => <li key={`${entry}-${index}`}>{entry}</li>) : <li>Belum ada aksi pada sesi ini. Isi artikel tidak dicatat dalam panel ini.</li>}
                </ul>
              </section>
            </section>
          )
        )}

      </main>

      <ComplianceFooter
        extraNote={
          <p>
            Materi ini untuk edukasi, bukan nasihat investasi atau instruksi transaksi.
            {isPrototype ? " Data artikel dan akses pada halaman ini adalah simulasi." : ""}
          </p>
        }
      />

      {dialog && (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-[#0F172A]/60 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) { setDialog(null); setFormError(""); } }}>
          <section role="dialog" aria-modal="true" aria-labelledby="education-dialog-title" className="my-auto max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl md:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="education-dialog-title" className="font-heading text-xl font-bold">
                  {dialog.kind === "editor" ? dialog.value.articleId ? "Edit draft artikel" : "Artikel baru" : dialog.kind === "review" ? "Tinjau versi artikel" : dialog.kind === "history" ? "Riwayat versi" : "Arsipkan artikel?"}
                </h2>
                <p className="mt-1 text-sm leading-5 text-[#475569]">
                  {dialog.kind === "editor" ? "Perubahan tersimpan sebagai draft demo dan tidak langsung tampil di katalog." : dialog.kind === "review" ? "Gunakan rubrik editorial sebelum menyetujui atau menolak." : dialog.kind === "history" ? articleForDialog ? currentVersion(articleForDialog).title : "" : "Artikel tidak lagi tampil di katalog; histori versi tetap disimpan."}
                </p>
              </div>
              <button type="button" onClick={() => { setDialog(null); setFormError(""); }} className="grid min-h-12 min-w-12 place-items-center rounded-lg text-[#475569] hover:bg-[#F9FAFB]" aria-label="Tutup dialog"><X className="h-5 w-5" /></button>
            </div>

            {dialog.kind === "editor" && (
              <div className="mt-5 space-y-4">
                <label className="block text-sm font-semibold">Judul
                  <input value={dialog.value.title} onChange={(event) => setDialog({ ...dialog, value: { ...dialog.value, title: event.target.value } })} className="mt-1 min-h-12 w-full rounded-lg border border-[#E2E8F0] px-3 font-normal" maxLength={250} />
                </label>
                <label className="block text-sm font-semibold">Ringkasan
                  <textarea value={dialog.value.excerpt} onChange={(event) => setDialog({ ...dialog, value: { ...dialog.value, excerpt: event.target.value } })} className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-3 font-normal" rows={2} maxLength={600} />
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-sm font-semibold">Topik
                    <select value={dialog.value.topicCode} onChange={(event) => setDialog({ ...dialog, value: { ...dialog.value, topicCode: event.target.value } })} className="mt-1 min-h-12 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 font-normal">
                      {educationTopics.map((topic) => <option key={topic.code} value={topic.code} disabled={!topic.active}>{topic.name}{topic.active ? "" : " (nonaktif)"}</option>)}
                    </select>
                  </label>
                  <label className="block text-sm font-semibold">Level
                    <select value={dialog.value.level} onChange={(event) => setDialog({ ...dialog, value: { ...dialog.value, level: Number(event.target.value) as EducationLevel } })} className="mt-1 min-h-12 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 font-normal">
                      <option value={1}>Level 1</option><option value={2}>Level 2</option><option value={3}>Level 3</option>
                    </select>
                  </label>
                </div>
                <label className="block text-sm font-semibold">Isi artikel
                  <textarea value={dialog.value.body} onChange={(event) => setDialog({ ...dialog, value: { ...dialog.value, body: event.target.value } })} className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-3 font-normal leading-6" rows={8} placeholder="Pisahkan paragraf dengan satu baris kosong." />
                  <span className="mt-1 block text-xs font-normal text-[#475569]">Teks ditampilkan sebagai paragraf biasa; HTML tidak dijalankan.</span>
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-sm font-semibold">Estimasi waktu baca (menit)
                    <input type="number" min={1} max={120} value={dialog.value.estimatedReadMinutes} onChange={(event) => setDialog({ ...dialog, value: { ...dialog.value, estimatedReadMinutes: event.target.value } })} className="mt-1 min-h-12 w-full rounded-lg border border-[#E2E8F0] px-3 font-normal tabular-nums" />
                  </label>
                  <label className="flex min-h-12 items-center gap-2 self-end text-sm font-medium">
                    <input type="checkbox" checked={dialog.value.hasExternalData} onChange={(event) => setDialog({ ...dialog, value: { ...dialog.value, hasExternalData: event.target.checked } })} className="h-5 w-5 accent-[#0D9488]" />
                    Menggunakan informasi eksternal
                  </label>
                </div>
                <label className="block text-sm font-semibold">Sumber (satu per baris: Nama | https://alamat)
                  <textarea value={dialog.value.sources} onChange={(event) => setDialog({ ...dialog, value: { ...dialog.value, sources: event.target.value } })} className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-3 font-normal" rows={3} placeholder="Dokumen resmi | https://..." />
                </label>
                <div className="space-y-3 rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-4">
                  <label className="flex min-h-12 items-center gap-2 text-sm font-semibold">
                    <input type="checkbox" checked={dialog.value.isSponsored} onChange={(event) => setDialog({ ...dialog, value: { ...dialog.value, isSponsored: event.target.checked } })} className="h-5 w-5 accent-[#0D9488]" />
                    Materi sponsor
                  </label>
                  {dialog.value.isSponsored && (
                    <>
                      <label className="block text-sm font-semibold">Nama sponsor
                        <input value={dialog.value.sponsorName} onChange={(event) => setDialog({ ...dialog, value: { ...dialog.value, sponsorName: event.target.value } })} className="mt-1 min-h-12 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 font-normal" />
                      </label>
                      <label className="block text-sm font-semibold">Referensi disclosure
                        <input value={dialog.value.sponsorDisclosureReference} onChange={(event) => setDialog({ ...dialog, value: { ...dialog.value, sponsorDisclosureReference: event.target.value } })} className="mt-1 min-h-12 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 font-normal" placeholder="Contoh: DSC-DEMO-004" />
                      </label>
                      <label className="flex min-h-12 items-center gap-2 text-xs leading-5 text-[#475569]">
                        <input type="checkbox" checked={dialog.value.sponsorDisclosureApproved} onChange={(event) => setDialog({ ...dialog, value: { ...dialog.value, sponsorDisclosureApproved: event.target.checked } })} className="h-5 w-5 shrink-0 accent-[#0D9488]" />
                        Disclosure ditandai disetujui dalam simulasi ini. Verifikasi aktual harus melalui PB-30.
                      </label>
                    </>
                  )}
                </div>
                {formError && <p className="rounded-lg border border-[#F59E0B]/40 bg-[#FFF9ED] px-3 py-2 text-sm text-[#854D0E]" role="alert">{formError}</p>}
                <div className="flex flex-wrap justify-end gap-2">
                  <button type="button" onClick={() => { setDialog(null); setFormError(""); }} className="min-h-12 rounded-xl border border-[#E2E8F0] px-4 font-semibold">Batal</button>
                  <button type="button" onClick={() => saveEditor(dialog.value)} className="min-h-12 rounded-xl bg-[#0D9488] px-4 font-semibold text-white">Simpan draft</button>
                </div>
              </div>
            )}

            {dialog.kind === "review" && articleForDialog && (
              <div className="mt-5">
                <p className="font-semibold">{currentVersion(articleForDialog).title}</p>
                <fieldset className="mt-4 space-y-3">
                  <legend className="mb-2 text-sm font-semibold">Rubrik editorial</legend>
                  {[
                    "Tidak menyatakan atau menyiratkan keuntungan yang pasti",
                    "Tidak berisi instruksi beli/jual atau nasihat personal",
                    "Sumber, tanggal data, dan disclaimer memadai",
                  ].map((label, index) => (
                    <label key={label} className="flex min-h-12 items-center gap-3 text-sm leading-5">
                      <input type="checkbox" checked={rubrics[index]} onChange={(event) => setRubrics((items) => items.map((checked, itemIndex) => itemIndex === index ? event.target.checked : checked))} className="h-5 w-5 accent-[#0D9488]" />
                      {label}
                    </label>
                  ))}
                </fieldset>
                <label className="mt-4 block text-sm font-semibold">Catatan keputusan
                  <textarea value={reviewNote} onChange={(event) => setReviewNote(event.target.value)} className="mt-1 w-full rounded-lg border border-[#E2E8F0] px-3 py-3 font-normal" rows={3} placeholder="Wajib diisi bila menolak." maxLength={2000} />
                </label>
                {formError && <p className="mt-3 rounded-lg border border-[#F59E0B]/40 bg-[#FFF9ED] px-3 py-2 text-sm text-[#854D0E]" role="alert">{formError}</p>}
                <div className="mt-5 flex flex-wrap justify-end gap-2">
                  <button type="button" onClick={() => setDialog(null)} className="min-h-12 rounded-xl border border-[#E2E8F0] px-4 font-semibold">Batal</button>
                  <button type="button" onClick={() => reviewVersion(articleForDialog, false)} className="min-h-12 rounded-xl border border-[#F59E0B] px-4 font-semibold text-[#854D0E]">Tolak</button>
                  <button type="button" onClick={() => reviewVersion(articleForDialog, true)} className="min-h-12 rounded-xl bg-[#0D9488] px-4 font-semibold text-white">Setujui</button>
                </div>
              </div>
            )}

            {dialog.kind === "history" && articleForDialog && (
              <div className="mt-5">
                <ol className="space-y-2">
                  {[...articleForDialog.versions].sort((a, b) => b.versionNumber - a.versionNumber).map((version) => (
                    <li key={version.versionNumber} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] px-3 py-3 text-sm">
                      <span className="tabular-nums font-semibold">Versi {version.versionNumber} · {formatDate(version.updatedAt)}</span>
                      <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${statusStyle(version.status)}`}>{statusLabels[version.status]}</span>
                    </li>
                  ))}
                </ol>
                <p className="mt-3 text-xs leading-5 text-[#475569]">Versi lama tidak dihapus dari histori pada prototipe ini.</p>
                <div className="mt-4 flex justify-end"><button type="button" onClick={() => setDialog(null)} className="min-h-12 rounded-xl border border-[#E2E8F0] px-4 font-semibold">Tutup</button></div>
              </div>
            )}

            {dialog.kind === "archive" && articleForDialog && (
              <div className="mt-5">
                <p className="text-sm leading-6 text-[#475569]">{articleForDialog.versions.find((version) => version.status === "PUBLISHED")?.title}</p>
                <p className="mt-2 text-sm leading-6 text-[#475569]">Artikel tidak akan tampil lagi di katalog. Metadata dan histori versi tetap tersimpan pada data demo.</p>
                <div className="mt-5 flex flex-wrap justify-end gap-2">
                  <button type="button" onClick={() => setDialog(null)} className="min-h-12 rounded-xl border border-[#E2E8F0] px-4 font-semibold">Batal</button>
                  <button type="button" onClick={() => archiveArticle(articleForDialog)} className="min-h-12 rounded-xl bg-[#0F172A] px-4 font-semibold text-white">Ya, arsipkan</button>
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-5 right-4 z-[60] max-w-sm rounded-xl bg-[#0F172A] px-4 py-3 text-sm leading-5 text-white shadow-lg" role="status">{toast}</div>
      )}
    </div>
  );
}
