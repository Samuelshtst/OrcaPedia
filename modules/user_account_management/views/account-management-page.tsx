"use client";

import { FormEvent, KeyboardEvent, ClipboardEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  Check,
  CircleAlert,
  Clock3,
  LogOut,
  Mail,
  Phone,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { SiteHeader } from "@/shared/components/site-header";
import { ComplianceFooter } from "@/shared/components/compliance-footer";
import { DemoBanner } from "@/shared/components/demo-banner";
import { OtpInboxToast } from "@/shared/components/otp-inbox-toast";
import { isPrototypeMode } from "@/shared/lib/app-mode";
import { invalidateAuthSessionCache } from "@/shared/lib/use-auth-status";

type ContactType = "email" | "phone";
type ContactChangeStatus =
  | "PENDING_VERIFICATION"
  | "VERIFIED"
  | "EXPIRED"
  | "CANCELED"
  | "REJECTED";
type Tab = "profile" | "contact" | "preferences";

type ContactChangeRequest = {
  id: string;
  contactType: ContactType;
  contactValue: string;
  isMasked?: boolean;
  status: ContactChangeStatus;
  createdAt: number;
  expiresAt: number;
  resendAt: number;
  attemptsUsed: number;
  verifiedAt?: number;
  canceledAt?: number;
};

type ConsentRecord = {
  accepted: boolean;
  actedAt: number;
  version: string;
};

type AccountData = {
  fullName: string;
  contactType: ContactType;
  contactValue: string;
  createdAt: number | null;
  contactVerifiedAt: number | null;
  updatedAt: number | null;
  consentHistory: ConsentRecord[];
  contactChangeRequests: ContactChangeRequest[];
};

type DemoSession = {
  name: string;
  identifier: string;
  expiresAt: number;
  account?: unknown;
};

type Errors = {
  name?: string;
  contact?: string;
  otp?: string;
};

const SESSION_KEY = "orcapedia-demo-session";
const OTP_CODE = "123456";
const OTP_EXPIRY_SECONDS = 5 * 60;
const OTP_RESEND_SECONDS = 60;
const OTP_MAX_ATTEMPTS = 5;
const CONSENT_VERSION = "v1.0";
const DEMO_RESERVED_CONTACTS = ["terdaftar@contoh.id", "081200000000"];

const tabs: Array<{ id: Tab; label: string; icon: typeof UserRound }> = [
  { id: "profile", label: "Profil", icon: UserRound },
  { id: "contact", label: "Kontak Utama", icon: Phone },
  { id: "preferences", label: "Preferensi", icon: Bell },
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isContactType(value: unknown): value is ContactType {
  return value === "email" || value === "phone";
}

function isContactChangeStatus(value: unknown): value is ContactChangeStatus {
  return (
    value === "PENDING_VERIFICATION" ||
    value === "VERIFIED" ||
    value === "EXPIRED" ||
    value === "CANCELED" ||
    value === "REJECTED"
  );
}

function readContactChangeRequest(value: unknown): ContactChangeRequest | null {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    !isContactType(value.contactType) ||
    typeof value.contactValue !== "string" ||
    !isContactChangeStatus(value.status) ||
    typeof value.createdAt !== "number" ||
    !Number.isFinite(value.createdAt) ||
    typeof value.expiresAt !== "number" ||
    !Number.isFinite(value.expiresAt) ||
    typeof value.resendAt !== "number" ||
    !Number.isFinite(value.resendAt) ||
    typeof value.attemptsUsed !== "number" ||
    !Number.isInteger(value.attemptsUsed) ||
    value.attemptsUsed < 0
  ) {
    return null;
  }

  return {
    id: value.id,
    contactType: value.contactType,
    contactValue: value.contactValue,
    ...(typeof value.isMasked === "boolean" ? { isMasked: value.isMasked } : {}),
    status: value.status,
    createdAt: value.createdAt,
    expiresAt: value.expiresAt,
    resendAt: value.resendAt,
    attemptsUsed: value.attemptsUsed,
    ...(typeof value.verifiedAt === "number" ? { verifiedAt: value.verifiedAt } : {}),
    ...(typeof value.canceledAt === "number" ? { canceledAt: value.canceledAt } : {}),
  };
}

function createAccountData(session: DemoSession): AccountData {
  const stored = isRecord(session.account) ? session.account : {};
  const consentHistory = Array.isArray(stored.consentHistory)
    ? stored.consentHistory.filter(
        (record): record is ConsentRecord =>
          isRecord(record) &&
          typeof record.accepted === "boolean" &&
          typeof record.actedAt === "number" &&
          Number.isFinite(record.actedAt) &&
          typeof record.version === "string",
      )
    : [];
  const contactChangeRequests = Array.isArray(stored.contactChangeRequests)
    ? stored.contactChangeRequests
        .map(readContactChangeRequest)
        .filter((request): request is ContactChangeRequest => request !== null)
    : [];
  const identifierType = session.identifier.includes("@") ? "email" : "phone";

  return {
    fullName: typeof stored.fullName === "string" ? stored.fullName : session.name,
    contactType: isContactType(stored.contactType) ? stored.contactType : identifierType,
    contactValue:
      typeof stored.contactValue === "string" ? stored.contactValue : session.identifier,
    createdAt:
      typeof stored.createdAt === "number" && Number.isFinite(stored.createdAt)
        ? stored.createdAt
        : null,
    contactVerifiedAt:
      typeof stored.contactVerifiedAt === "number" && Number.isFinite(stored.contactVerifiedAt)
        ? stored.contactVerifiedAt
        : null,
    updatedAt:
      typeof stored.updatedAt === "number" && Number.isFinite(stored.updatedAt)
        ? stored.updatedAt
        : null,
    consentHistory,
    contactChangeRequests,
  };
}

function normalizeContact(type: ContactType, value: string): string {
  const trimmed = value.trim();
  if (type === "email") return trimmed.toLowerCase();

  let digits = trimmed.replace(/[\s\-().]/g, "");
  if (digits.startsWith("+62")) digits = `0${digits.slice(3)}`;
  else if (digits.startsWith("62")) digits = `0${digits.slice(2)}`;
  return digits;
}

function isValidContact(type: ContactType, value: string): boolean {
  if (type === "email") return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
  return /^08\d{8,11}$/.test(value);
}

function maskContact(type: ContactType, value: string): string {
  if (type === "email") {
    const [name, domain] = value.split("@");
    if (!name || !domain) return "Kontak tersimpan";
    return `${name.slice(0, 1)}***@${domain}`;
  }
  if (value.length < 8) return "Kontak tersimpan";
  return `${value.slice(0, 4)}****${value.slice(-3)}`;
}

function formatPendingContact(request: ContactChangeRequest): string {
  if (request.isMasked) return request.contactValue;
  return maskContact(request.contactType, request.contactValue);
}

function formatDate(value: number | null): string {
  if (value === null) return isPrototypeMode() ? "Belum tersedia dalam sesi demo" : "Belum tersedia";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(value);
}

function formatDateTime(value: number): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(value);
}

function formatCountdown(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
}

export function AccountManagementPage() {
  const isPrototype = isPrototypeMode();
  const router = useRouter();
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);
  const toastTimer = useRef<number | null>(null);
  const [session, setSession] = useState<DemoSession | null>(null);
  const [account, setAccount] = useState<AccountData | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>("profile");
  const [nameInput, setNameInput] = useState("");
  const [contactInput, setContactInput] = useState("");
  const [contactTypeInput, setContactTypeInput] = useState<ContactType>("email");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [errors, setErrors] = useState<Errors>({});
  const [notice, setNotice] = useState("");
  const [toast, setToast] = useState("");
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    if (!logoutOpen) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") setLogoutOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [logoutOpen]);

  async function handleConfirmLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Tetap lanjutkan pembersihan sesi klien
    }
    invalidateAuthSessionCache();
    setLogoutOpen(false);
    router.push("/masuk");
  }
  const [loading, setLoading] = useState(true);
  const [resendingOtp, setResendingOtp] = useState(false);
  const [clock, setClock] = useState(0);
  const [otpToastOpen, setOtpToastOpen] = useState(false);

  const loadServerAccount = async (): Promise<AccountData | null> => {
    const res = await fetch("/api/account", { cache: "no-store" });
    if (res.status === 401) {
      window.sessionStorage.removeItem(SESSION_KEY);
      router.replace("/masuk?reason=required");
      return null;
    }
    if (!res.ok) {
      setNotice("Data akun belum dapat dimuat dari server. Silakan coba lagi.");
      return null;
    }
    const data = (await res.json()) as {
      ok: boolean;
      user?: {
        fullName: string;
        contactType: "EMAIL" | "PHONE";
        contactValue: string;
        createdAt?: string;
        updatedAt?: string;
        contactVerifiedAt?: string | null;
      };
      consentHistory?: Array<{
        id: string;
        consentType: string;
        documentVersion: string;
        accepted: boolean;
        actionAt: string;
      }>;
      pendingContactChange?: {
        id: string;
        newContactType: "EMAIL" | "PHONE";
        maskedNewContact: string;
        expiresAt: string;
        status: ContactChangeStatus;
      } | null;
    };
    if (!data.ok || !data.user) return null;

    const u = data.user;
    const contactType: ContactType = u.contactType === "PHONE" ? "phone" : "email";
    const consents: ConsentRecord[] = (data.consentHistory ?? [])
      .filter((c) => c.consentType === "MARKETING_COMMUNICATION")
      .map((c) => ({
        accepted: Boolean(c.accepted),
        actedAt: new Date(c.actionAt).getTime(),
        version: c.documentVersion || CONSENT_VERSION,
      }));

    const pendingList: ContactChangeRequest[] = data.pendingContactChange
      ? [
          {
            id: data.pendingContactChange.id,
            contactType:
              data.pendingContactChange.newContactType === "PHONE"
                ? "phone"
                : "email",
            contactValue: data.pendingContactChange.maskedNewContact,
            isMasked: true,
            status: data.pendingContactChange.status,
            createdAt: Date.now(),
            expiresAt: new Date(data.pendingContactChange.expiresAt).getTime(),
            resendAt: Date.now() + OTP_RESEND_SECONDS * 1000,
            attemptsUsed: 0,
          },
        ]
      : [];

    const nextAccount: AccountData = {
      fullName: u.fullName,
      contactType,
      contactValue: u.contactValue,
      createdAt: u.createdAt ? new Date(u.createdAt).getTime() : null,
      contactVerifiedAt: u.contactVerifiedAt
        ? new Date(u.contactVerifiedAt).getTime()
        : null,
      updatedAt: u.updatedAt ? new Date(u.updatedAt).getTime() : null,
      consentHistory: consents,
      contactChangeRequests: pendingList,
    };

    setAccount(nextAccount);
    setNameInput(nextAccount.fullName);
    setContactTypeInput(nextAccount.contactType);

    const syncedSession: DemoSession = {
      name: u.fullName,
      identifier: u.contactValue,
      expiresAt: Date.now() + 24 * 60 * 60 * 1000,
    };
    setSession(syncedSession);
    try {
      window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(syncedSession));
    } catch {
      // Abaikan jika penyimpanan sesi diblokir browser
    }
    return nextAccount;
  };

  useEffect(() => {
    if (!isPrototype) {
      let active = true;
      (async () => {
        try {
          await loadServerAccount();
        } catch {
          if (active) {
            setNotice("Tidak dapat terhubung ke server akun. Periksa koneksi Anda.");
          }
        } finally {
          if (active) {
            setLoading(false);
            setClock(Date.now());
          }
        }
      })();
      return () => {
        active = false;
      };
    }

    let activeSession: DemoSession | null = null;
    try {
      const rawSession = window.sessionStorage.getItem(SESSION_KEY);
      if (rawSession) {
        const parsed: unknown = JSON.parse(rawSession);
        if (
          isRecord(parsed) &&
          typeof parsed.name === "string" &&
          typeof parsed.identifier === "string" &&
          typeof parsed.expiresAt === "number" &&
          Number.isFinite(parsed.expiresAt)
        ) {
          activeSession = {
            name: parsed.name,
            identifier: parsed.identifier,
            expiresAt: parsed.expiresAt,
            ...(isRecord(parsed.account) ? { account: parsed.account } : {}),
          };
        }
      }
    } catch {
      setNotice("Data sesi tidak dapat dibaca. Silakan masuk kembali.");
    }

    if (!activeSession || activeSession.expiresAt <= Date.now()) {
      window.sessionStorage.removeItem(SESSION_KEY);
      router.replace("/masuk?reason=required");
      return;
    }

    const nextAccount = createAccountData(activeSession);
    setSession(activeSession);
    setAccount(nextAccount);
    setNameInput(nextAccount.fullName);
    setContactTypeInput(nextAccount.contactType);
    setLoading(false);
    setClock(Date.now());
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router, isPrototype]);

  useEffect(() => {
    const timer = window.setInterval(() => setClock(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(
    () => () => {
      if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    },
    [],
  );

  useEffect(() => {
    if (!session || session.expiresAt > clock) return;
    window.sessionStorage.removeItem(SESSION_KEY);
    router.replace("/masuk?reason=ended");
  }, [clock, router, session]);

  const pendingRequest = account?.contactChangeRequests.find(
    (request) => request.status === "PENDING_VERIFICATION",
  );

  useEffect(() => {
    if (!account || !pendingRequest || pendingRequest.expiresAt > clock) return;
    const nextAccount: AccountData = {
      ...account,
      contactChangeRequests: account.contactChangeRequests.map((request) =>
        request.id === pendingRequest.id ? { ...request, status: "EXPIRED" } : request,
      ),
    };
    persistAccount(nextAccount);
    setNotice("Permintaan kedaluwarsa. Kontak utama Anda tidak berubah.");
  }, [account, clock, pendingRequest]);

  const updateSession = (
    nextAccount: AccountData,
    updates: Partial<Pick<DemoSession, "name" | "identifier">> = {},
  ): boolean => {
    if (!session) return false;
    const nextSession: DemoSession = {
      ...session,
      ...updates,
      account: nextAccount,
    };
    try {
      window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(nextSession));
    } catch {
      setNotice("Perubahan belum tersimpan. Periksa penyimpanan sesi lalu coba lagi.");
      return false;
    }
    setSession(nextSession);
    setAccount(nextAccount);
    return true;
  };

  const persistAccount = (nextAccount: AccountData): boolean => updateSession(nextAccount);

  const showToast = (message: string) => {
    setToast(message);
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 4000);
  };

  const saveName = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!account || !session) return;

    const nextName = nameInput.trim().replace(/\s+/g, " ");
    const validName =
      nextName.length >= 2 &&
      nextName.length <= 60 &&
      /\p{L}/u.test(nextName) &&
      /^[\p{L}\s.'-]+$/u.test(nextName);
    if (!validName) {
      setErrors((current) => ({
        ...current,
        name: "Nama lengkap wajib diisi (2–60 huruf).",
      }));
      return;
    }

    if (!isPrototype) {
      try {
        const res = await fetch("/api/account", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fullName: nextName }),
        });
        const data = (await res.json()) as {
          ok: boolean;
          message?: string;
          user?: { fullName: string; updatedAt?: string };
        };
        if (!res.ok || !data.ok || !data.user) {
          setErrors((current) => ({
            ...current,
            name: data.message ?? "Nama belum dapat diperbarui.",
          }));
          return;
        }
        const updatedAtMs = data.user.updatedAt
          ? new Date(data.user.updatedAt).getTime()
          : Date.now();
        const nextAccount = {
          ...account,
          fullName: data.user.fullName,
          updatedAt: updatedAtMs,
        };
        setAccount(nextAccount);
        setNameInput(data.user.fullName);
        setErrors((current) => ({ ...current, name: undefined }));
        setNotice("");
        try {
          const nextSess = { ...session, name: data.user.fullName };
          setSession(nextSess);
          window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(nextSess));
        } catch {
          // ignore storage issue
        }
        invalidateAuthSessionCache();
        showToast("Perubahan profil berhasil disimpan.");
      } catch {
        setNotice("Gagal menghubungi server. Coba lagi sebentar.");
      }
      return;
    }

    const now = Date.now();
    const nextAccount = { ...account, fullName: nextName, updatedAt: now };
    if (updateSession(nextAccount, { name: nextName })) {
      setNameInput(nextName);
      setErrors((current) => ({ ...current, name: undefined }));
      setNotice("");
      showToast("Nama berhasil diperbarui.");
    }
  };

  const startContactChange = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!account || pendingRequest) return;

    const normalized = normalizeContact(contactTypeInput, contactInput);
    if (!contactInput.trim()) {
      setErrors((current) => ({ ...current, contact: "Kontak baru wajib diisi." }));
      return;
    }
    if (!isValidContact(contactTypeInput, normalized)) {
      setErrors((current) => ({
        ...current,
        contact:
          contactTypeInput === "email"
            ? "Format email belum sesuai. Contoh: nama@email.com."
            : "Format nomor HP belum sesuai. Contoh: 0812xxxxxxxx.",
      }));
      return;
    }
    if (contactTypeInput === account.contactType && normalized === account.contactValue) {
      setErrors((current) => ({
        ...current,
        contact: "Kontak ini sudah menjadi kontak utama Anda.",
      }));
      return;
    }
    if (!isPrototype) {
      try {
        const res = await fetch("/api/account/contact-change", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ newContact: normalized }),
        });
        const data = (await res.json()) as {
          ok: boolean;
          requestId?: string;
          maskedNewContact?: string;
          expiresAt?: string;
          message?: string;
        };
        if (!res.ok || !data.ok || !data.requestId) {
          setErrors((current) => ({
            ...current,
            contact: data.message ?? "Permintaan perubahan kontak ditolak.",
          }));
          return;
        }
        const now = Date.now();
        const request: ContactChangeRequest = {
          id: data.requestId,
          contactType: contactTypeInput,
          contactValue: data.maskedNewContact ?? normalized,
          isMasked: Boolean(data.maskedNewContact),
          status: "PENDING_VERIFICATION",
          createdAt: now,
          expiresAt: data.expiresAt
            ? new Date(data.expiresAt).getTime()
            : now + OTP_EXPIRY_SECONDS * 1000,
          resendAt: now + OTP_RESEND_SECONDS * 1000,
          attemptsUsed: 0,
        };
        setAccount({
          ...account,
          contactChangeRequests: [request, ...account.contactChangeRequests],
        });
        setOtp(["", "", "", "", "", ""]);
        setErrors((current) => ({ ...current, contact: undefined, otp: undefined }));
        setNotice("");
        showToast("Kode verifikasi telah dikirim ke kontak baru Anda.");
        setOtpToastOpen(false);
        window.setTimeout(() => setOtpToastOpen(true), 600);
        window.setTimeout(() => otpRefs.current[0]?.focus(), 0);
      } catch {
        setNotice("Gagal mengajukan perubahan kontak. Periksa koneksi Anda.");
      }
      return;
    }

    if (DEMO_RESERVED_CONTACTS.includes(normalized)) {
      setErrors((current) => ({
        ...current,
        contact: "Kontak ini tidak dapat digunakan. Coba kontak lain.",
      }));
      return;
    }

    const now = Date.now();
    const request: ContactChangeRequest = {
      id: String(now),
      contactType: contactTypeInput,
      contactValue: normalized,
      status: "PENDING_VERIFICATION",
      createdAt: now,
      expiresAt: now + OTP_EXPIRY_SECONDS * 1000,
      resendAt: now + OTP_RESEND_SECONDS * 1000,
      attemptsUsed: 0,
    };
    const nextAccount = {
      ...account,
      contactChangeRequests: [request, ...account.contactChangeRequests],
    };
    if (persistAccount(nextAccount)) {
      setOtp(["", "", "", "", "", ""]);
      setErrors((current) => ({ ...current, contact: undefined, otp: undefined }));
      setNotice("");
      showToast("Kode OTP demo: 123456. Produksi akan mengirim kode ke kontak baru.");
      window.setTimeout(() => otpRefs.current[0]?.focus(), 0);
    }
  };

  const updatePendingRequest = (
    request: ContactChangeRequest,
    changes: Partial<ContactChangeRequest>,
  ) => {
    if (!account) return;
    const nextAccount = {
      ...account,
      contactChangeRequests: account.contactChangeRequests.map((item) =>
        item.id === request.id ? { ...item, ...changes } : item,
      ),
    };
    persistAccount(nextAccount);
  };

  const verifyContact = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!account || !pendingRequest) return;
    if (Date.now() >= pendingRequest.expiresAt) {
      updatePendingRequest(pendingRequest, { status: "EXPIRED" });
      setNotice("Kode kedaluwarsa. Kontak utama Anda tidak berubah.");
      return;
    }
    if (pendingRequest.attemptsUsed >= OTP_MAX_ATTEMPTS) return;

    if (!isPrototype) {
      try {
        const res = await fetch("/api/account/contact-change", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            requestId: pendingRequest.id,
            otpCode: otp.join(""),
          }),
        });
        const data = (await res.json()) as { ok: boolean; message?: string };
        if (!res.ok || !data.ok) {
          setOtp(["", "", "", "", "", ""]);
          setErrors((current) => ({
            ...current,
            otp: data.message ?? "Kode OTP tidak sesuai.",
          }));
          otpRefs.current[0]?.focus();
          return;
        }
        await loadServerAccount();
        invalidateAuthSessionCache();
        setContactInput("");
        setOtp(["", "", "", "", "", ""]);
        setErrors({});
        setNotice("");
        setOtpToastOpen(false);
        showToast("Kontak utama berhasil diganti. Gunakan kontak baru untuk masuk.");
      } catch {
        setNotice("Gagal memverifikasi kode OTP. Coba lagi sebentar.");
      }
      return;
    }

    const attemptsUsed = pendingRequest.attemptsUsed + 1;
    if (otp.join("") !== OTP_CODE) {
      updatePendingRequest(pendingRequest, { attemptsUsed });
      setOtp(["", "", "", "", "", ""]);
      setErrors((current) => ({
        ...current,
        otp:
          attemptsUsed < OTP_MAX_ATTEMPTS
            ? `Kode salah. Sisa percobaan: ${OTP_MAX_ATTEMPTS - attemptsUsed}.`
            : "Percobaan habis. Kirim ulang untuk mendapatkan kode baru.",
      }));
      otpRefs.current[0]?.focus();
      return;
    }

    const conflict = DEMO_RESERVED_CONTACTS.includes(pendingRequest.contactValue);
    if (conflict) {
      updatePendingRequest(pendingRequest, { status: "REJECTED", attemptsUsed });
      setNotice("Kontak ini tidak dapat digunakan. Kontak lama tetap aktif.");
      setErrors((current) => ({ ...current, otp: undefined }));
      return;
    }

    const now = Date.now();
    const nextAccount: AccountData = {
      ...account,
      contactType: pendingRequest.contactType,
      contactValue: pendingRequest.contactValue,
      contactVerifiedAt: now,
      updatedAt: now,
      contactChangeRequests: account.contactChangeRequests.map((request) =>
        request.id === pendingRequest.id
          ? { ...request, status: "VERIFIED", verifiedAt: now, attemptsUsed }
          : request,
      ),
    };
    if (
      updateSession(nextAccount, {
        identifier: pendingRequest.contactValue,
      })
    ) {
      setContactInput("");
      setOtp(["", "", "", "", "", ""]);
      setErrors({});
      setNotice("");
      showToast("Kontak utama berhasil diganti. Gunakan kontak baru untuk masuk.");
    }
  };

  const resendOtp = async () => {
    if (!account || !pendingRequest || resendingOtp || Date.now() < pendingRequest.resendAt) {
      return;
    }

    if (!isPrototype) {
      setResendingOtp(true);
      try {
        const res = await fetch("/api/account/contact-change", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ requestId: pendingRequest.id }),
        });
        const data = (await res.json()) as {
          ok: boolean;
          maskedNewContact?: string;
          expiresAt?: string;
          message?: string;
        };
        if (!res.ok || !data.ok) {
          setErrors((current) => ({
            ...current,
            otp: data.message ?? "Kode verifikasi belum dapat dikirim ulang.",
          }));
          return;
        }
        const now = Date.now();
        updatePendingRequest(pendingRequest, {
          attemptsUsed: 0,
          contactValue: data.maskedNewContact ?? pendingRequest.contactValue,
          isMasked: Boolean(data.maskedNewContact) || pendingRequest.isMasked,
          expiresAt: data.expiresAt
            ? new Date(data.expiresAt).getTime()
            : now + OTP_EXPIRY_SECONDS * 1000,
          resendAt: now + OTP_RESEND_SECONDS * 1000,
        });
        setOtp(["", "", "", "", "", ""]);
        setErrors((current) => ({ ...current, otp: undefined }));
        setNotice("");
        showToast("Kode verifikasi baru telah dikirim.");
        setOtpToastOpen(false);
        window.setTimeout(() => setOtpToastOpen(true), 600);
        otpRefs.current[0]?.focus();
      } catch {
        setNotice("Gagal mengirim ulang kode verifikasi. Periksa koneksi Anda.");
      } finally {
        setResendingOtp(false);
      }
      return;
    }

    const now = Date.now();
    updatePendingRequest(pendingRequest, {
      attemptsUsed: 0,
      expiresAt: now + OTP_EXPIRY_SECONDS * 1000,
      resendAt: now + OTP_RESEND_SECONDS * 1000,
    });
    setOtp(["", "", "", "", "", ""]);
    setErrors((current) => ({ ...current, otp: undefined }));
    showToast("Kode baru dibuat. Kode OTP demo: 123456.");
    otpRefs.current[0]?.focus();
  };

  const cancelContactChange = async () => {
    if (!pendingRequest) return;
    if (!isPrototype) {
      try {
        await fetch("/api/account/contact-change", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ requestId: pendingRequest.id }),
        });
      } catch {
        setNotice("Gagal membatalkan permintaan di server. Coba lagi.");
        return;
      }
    }
    updatePendingRequest(pendingRequest, {
      status: "CANCELED",
      canceledAt: Date.now(),
    });
    setOtp(["", "", "", "", "", ""]);
    setErrors((current) => ({ ...current, otp: undefined }));
    setOtpToastOpen(false);
    setNotice("Permintaan dibatalkan. Kontak utama Anda tidak berubah.");
  };

  const toggleCommunicationConsent = async () => {
    if (!account) return;
    const currentConsent = account.consentHistory[0]?.accepted ?? false;
    const nextConsent = !currentConsent;

    if (!isPrototype) {
      try {
        const res = await fetch("/api/account/consent", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            accepted: nextConsent,
            documentVersion: CONSENT_VERSION,
          }),
        });
        const data = (await res.json()) as {
          ok: boolean;
          message?: string;
          consent?: {
            accepted: boolean;
            actionAt: string;
            documentVersion: string;
          };
        };
        if (!res.ok || !data.ok || !data.consent) {
          setNotice(data.message ?? "Preferensi komunikasi belum dapat disimpan.");
          return;
        }
        const record: ConsentRecord = {
          accepted: data.consent.accepted,
          actedAt: new Date(data.consent.actionAt).getTime(),
          version: data.consent.documentVersion,
        };
        setAccount({
          ...account,
          consentHistory: [record, ...account.consentHistory],
        });
        setNotice("");
        showToast(
          nextConsent
            ? "Preferensi komunikasi diaktifkan dan tersimpan."
            : "Preferensi komunikasi dinonaktifkan dan tersimpan.",
        );
      } catch {
        setNotice("Gagal menyimpan preferensi komunikasi. Periksa koneksi Anda.");
      }
      return;
    }

    const record: ConsentRecord = {
      accepted: nextConsent,
      actedAt: Date.now(),
      version: CONSENT_VERSION,
    };
    if (
      persistAccount({
        ...account,
        consentHistory: [record, ...account.consentHistory],
      })
    ) {
      setNotice("");
      showToast(
        nextConsent
          ? "Preferensi komunikasi diaktifkan."
          : "Preferensi komunikasi dinonaktifkan.",
      );
    }
  };

  const updateOtpDigit = (index: number, value: string) => {
    const digit = value.replace(/\D/g, "").slice(-1);
    setOtp((current) => current.map((item, itemIndex) => (itemIndex === index ? digit : item)));
    setErrors((current) => ({ ...current, otp: undefined }));
    if (digit && index < 5) otpRefs.current[index + 1]?.focus();
  };

  const handleOtpKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Backspace" && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    const digits = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!digits) return;
    setOtp((current) => current.map((_, index) => digits[index] ?? ""));
    otpRefs.current[Math.min(digits.length, 6) - 1]?.focus();
    setErrors((current) => ({ ...current, otp: undefined }));
  };

  if (loading) {
    return (
      <main className="grid min-h-screen place-items-center bg-[#F9FAFB] px-4" aria-live="polite">
        <p className="text-sm text-[#475569]">Memuat akun Anda...</p>
      </main>
    );
  }

  if (!account || !session) return null;

  const currentConsent = account.consentHistory[0]?.accepted ?? false;
  const remainingSeconds = pendingRequest
    ? Math.max(0, Math.ceil((pendingRequest.expiresAt - clock) / 1000))
    : 0;
  const resendSeconds = pendingRequest
    ? Math.max(0, Math.ceil((pendingRequest.resendAt - clock) / 1000))
    : 0;
  const nameChanged = nameInput.trim().replace(/\s+/g, " ") !== account.fullName;
  const latestRequest = account.contactChangeRequests[0];
  const contactStatus = pendingRequest
    ? "Menunggu Verifikasi"
    : latestRequest?.status === "VERIFIED"
      ? "Berhasil"
      : latestRequest?.status === "EXPIRED"
        ? "Kedaluwarsa"
        : latestRequest?.status === "CANCELED"
          ? "Dibatalkan"
          : latestRequest?.status === "REJECTED"
            ? "Tidak dapat digunakan"
            : "Terverifikasi";

  return (
    <div className="flex min-h-screen flex-col bg-[#F9FAFB] text-[#0F172A]">
      <DemoBanner
        label="MODE DEMO"
        description="Perubahan profil dan kontak hanya tersimpan di sesi browser ini."
      />
      <SiteHeader
        navItems={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Belajar", href: "/education" },
          { label: "Katalog", href: "/katalog" },
          { label: "Langganan Saya", href: "/akun/langganan" },
          { label: "Akun Saya", href: "/akun", active: true },
        ]}
        ariaLabel="Navigasi akun"
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:py-10">
        <div className="mb-7">
          <p className="text-sm text-[#475569]">Kelola data akun dan preferensi Anda.</p>
          <h1 className="mt-1 font-heading text-[28px] font-bold leading-tight md:text-4xl">Akun Saya</h1>
        </div>

        {notice && (
          <div
            className="mb-5 flex items-start gap-2 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4 text-sm text-[#92400E]"
            role="status"
          >
            <CircleAlert className="mt-0.5 h-5 w-5 shrink-0" />
            <p>{notice}</p>
          </div>
        )}

        <div className="grid gap-5 lg:grid-cols-[230px_minmax(0,1fr)]">
          <nav
            className="flex gap-2 overflow-x-auto rounded-2xl border border-[#E2E8F0] bg-white p-2 lg:h-fit lg:flex-col"
            aria-label="Bagian pengaturan akun"
            role="tablist"
          >
            {tabs.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                role="tab"
                id={`account-tab-${id}`}
                aria-selected={activeTab === id}
                aria-controls={`account-panel-${id}`}
                onClick={() => setActiveTab(id)}
                className={`inline-flex min-h-12 shrink-0 items-center gap-2 rounded-xl px-4 text-sm font-medium transition-colors ${
                  activeTab === id
                    ? "border border-[#E2E8F0] bg-[#F9FAFB] text-[#0F172A]"
                    : "text-[#475569] hover:bg-[#F9FAFB]"
                }`}
              >
                <Icon className="h-4 w-4" strokeWidth={2} />
                {label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setLogoutOpen(true)}
              className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-xl px-4 text-sm font-semibold text-[#92400E] transition-colors hover:bg-[#FFFBEB] lg:mt-2 lg:border-t lg:border-[#E2E8F0] lg:pt-2"
            >
              <LogOut className="h-4 w-4" strokeWidth={2} />
              Keluar Akun
            </button>
          </nav>

          <div className="min-w-0">
            {activeTab === "profile" && (
              <section
                id="account-panel-profile"
                role="tabpanel"
                aria-labelledby="account-tab-profile"
                className="space-y-5"
              >
                <article className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6">
                  <div className="mb-5">
                    <h2 className="font-heading text-xl font-bold">Profil</h2>
                    <p className="mt-1 text-sm text-[#475569]">Perbarui nama yang digunakan di akun Anda.</p>
                  </div>
                  <form onSubmit={saveName} noValidate>
                    <label htmlFor="full-name" className="mb-1.5 block text-sm font-medium">
                      Nama lengkap
                    </label>
                    <input
                      id="full-name"
                      value={nameInput}
                      maxLength={60}
                      onChange={(event) => {
                        setNameInput(event.target.value);
                        setErrors((current) => ({ ...current, name: undefined }));
                      }}
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={errors.name ? "name-error" : undefined}
                      className="min-h-12 w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-[15px] focus:border-[#0D9488] focus:outline-none focus:ring-2 focus:ring-[#0D9488]/25"
                      autoComplete="name"
                    />
                    {errors.name && (
                      <p id="name-error" className="mt-1.5 text-[13px] text-[#92400E]" role="alert">
                        {errors.name}
                      </p>
                    )}
                    <div className="mt-4 flex flex-wrap gap-3">
                      <button
                        type="submit"
                        disabled={!nameChanged}
                        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-5 font-semibold text-white transition-colors hover:bg-[#0B7A70] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Check className="h-4 w-4" strokeWidth={2} />
                        Simpan
                      </button>
                      <button
                        type="button"
                        disabled={!nameChanged}
                        onClick={() => {
                          setNameInput(account.fullName);
                          setErrors((current) => ({ ...current, name: undefined }));
                        }}
                        className="min-h-12 rounded-xl border border-[#E2E8F0] bg-white px-5 font-semibold text-[#0F172A] hover:border-[#0D9488] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Batal
                      </button>
                    </div>
                  </form>
                  <dl className="mt-6 grid gap-4 border-t border-[#E2E8F0] pt-5 sm:grid-cols-2">
                    <div>
                      <dt className="text-xs font-medium text-[#475569]">Status akun</dt>
                      <dd className="mt-1 inline-flex min-h-8 items-center rounded-full bg-[#80CBC4]/20 px-3 text-sm font-semibold text-[#0F766E]">
                        {isPrototype ? "Aktif · Demo" : "Aktif"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-[#475569]">Dibuat</dt>
                      <dd className="mt-2 text-sm tabular-nums">{formatDate(account.createdAt)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-[#475569]">Kontak terverifikasi</dt>
                      <dd className="mt-2 text-sm">
                        {account.contactVerifiedAt ? formatDate(account.contactVerifiedAt) : isPrototype ? "Status riil tidak tersedia dalam demo" : "Terverifikasi"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-[#475569]">Terakhir diperbarui</dt>
                      <dd className="mt-2 text-sm">{formatDate(account.updatedAt)}</dd>
                    </div>
                  </dl>
                </article>

                <article className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6">
                  <h2 className="font-heading text-lg font-bold">Profil risiko</h2>
                  <p className="mt-2 text-sm text-[#475569]">
                    Ringkasan profil risiko Anda dapat dilihat pada halaman Hasil Profil setelah menyelesaikan asesmen.
                  </p>
                  <Link
                    href="/hasil-profil"
                    className="mt-3 inline-flex min-h-12 items-center text-sm font-semibold text-[#0D9488] hover:underline"
                  >
                    Lihat Hasil Profil
                  </Link>
                </article>
              </section>
            )}

            {activeTab === "contact" && (
              <section
                id="account-panel-contact"
                role="tabpanel"
                aria-labelledby="account-tab-contact"
                className="space-y-5"
              >
                <article className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <h2 className="font-heading text-xl font-bold">Kontak Utama</h2>
                      <p className="mt-1 text-sm text-[#475569]">
                        Setiap akun menggunakan satu kontak utama (Email atau Nomor HP) untuk masuk. Kontak lama tetap dipakai sampai kontak baru selesai diverifikasi.
                      </p>
                    </div>
                    <span className="inline-flex min-h-8 w-fit items-center rounded-full bg-[#F9FAFB] px-3 text-xs font-semibold text-[#475569]">
                      {contactStatus}
                    </span>
                  </div>

                  <div className="mt-5 flex items-center gap-3 rounded-xl border border-[#E2E8F0] bg-[#F9FAFB] p-4">
                    {account.contactType === "email" ? (
                      <Mail className="h-5 w-5 text-[#0D9488]" strokeWidth={2} />
                    ) : (
                      <Phone className="h-5 w-5 text-[#0D9488]" strokeWidth={2} />
                    )}
                    <div>
                      <p className="text-xs text-[#475569]">
                        Kontak saat ini · {account.contactType === "email" ? "Email" : "Nomor HP"}
                      </p>
                      <p className="mt-0.5 font-medium">{maskContact(account.contactType, account.contactValue)}</p>
                    </div>
                    <ShieldCheck className="ml-auto h-5 w-5 text-[#0D9488]" strokeWidth={2} aria-label="Kontak akun saat ini" />
                  </div>

                  {pendingRequest ? (
                    <div className="mt-5 rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4">
                      <h3 className="font-heading font-semibold">Verifikasi kontak baru</h3>
                      <p className="mt-1 text-sm text-[#475569]">
                        Masukkan 6 digit kode yang dikirim ke{" "}
                        <span className="font-medium">
                          {formatPendingContact(pendingRequest)}
                        </span>
                        .
                      </p>
                      <p className="mt-1 text-xs text-[#475569]">
                        Kontak lama di atas tetap aktif sampai OTP diverifikasi. Setelah berhasil, kontak baru akan menggantikannya sebagai kontak utama.
                      </p>
                      {isPrototype && (
                        <p className="mt-2 text-xs text-[#92400E]">
                          Mode demo: kode OTP simulasi <span className="tabular-nums font-semibold">123456</span>
                        </p>
                      )}

                      <form className="mt-4" onSubmit={verifyContact}>
                        <div className="flex flex-wrap gap-2" aria-label="Kode verifikasi 6 digit">
                          {otp.map((digit, index) => (
                            <input
                              key={index}
                              ref={(element) => {
                                otpRefs.current[index] = element;
                              }}
                              value={digit}
                              onChange={(event) => updateOtpDigit(index, event.target.value)}
                              onKeyDown={(event) => handleOtpKeyDown(index, event)}
                              onPaste={handleOtpPaste}
                              aria-label={`Digit OTP ${index + 1}`}
                              autoComplete={index === 0 ? "one-time-code" : "off"}
                              inputMode="numeric"
                              maxLength={1}
                              className="h-14 w-12 rounded-xl border border-[#E2E8F0] bg-white text-center text-xl font-semibold tabular-nums focus:border-[#0D9488] focus:outline-none focus:ring-2 focus:ring-[#0D9488]/25"
                            />
                          ))}
                        </div>
                        {errors.otp && (
                          <p className="mt-2 text-[13px] text-[#92400E]" role="alert">
                            {errors.otp}
                          </p>
                        )}
                        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[#475569]">
                          <span className="inline-flex items-center gap-1.5 tabular-nums">
                            <Clock3 className="h-4 w-4" strokeWidth={2} />
                            Kedaluwarsa dalam {formatCountdown(remainingSeconds)}
                          </span>
                          <span className="tabular-nums">Percobaan: {OTP_MAX_ATTEMPTS - pendingRequest.attemptsUsed}/{OTP_MAX_ATTEMPTS}</span>
                        </div>
                        <div className="mt-4 flex flex-wrap gap-3">
                          <button
                            type="submit"
                            disabled={otp.join("").length !== 6 || pendingRequest.attemptsUsed >= OTP_MAX_ATTEMPTS}
                            className="min-h-12 rounded-xl bg-[#0D9488] px-5 font-semibold text-white hover:bg-[#0B7A70] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            Verifikasi
                          </button>
                          <button
                            type="button"
                            disabled={resendSeconds > 0 || resendingOtp}
                            onClick={() => void resendOtp()}
                            className="min-h-12 rounded-xl border border-[#E2E8F0] bg-white px-4 font-semibold text-[#0F172A] hover:border-[#0D9488] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {resendingOtp
                              ? "Mengirim ulang..."
                              : resendSeconds > 0
                                ? `Kirim ulang (${formatCountdown(resendSeconds)})`
                                : "Kirim ulang kode"}
                          </button>
                          <button
                            type="button"
                            onClick={cancelContactChange}
                            className="min-h-12 rounded-xl px-4 font-semibold text-[#475569] hover:bg-white"
                          >
                            Batalkan
                          </button>
                        </div>
                      </form>
                    </div>
                  ) : (
                    <form className="mt-6 border-t border-[#E2E8F0] pt-5" onSubmit={startContactChange} noValidate>
                      <h3 className="font-heading text-lg font-bold">Ganti kontak utama</h3>
                      <p className="mt-1 text-sm text-[#475569]">
                        Pilih Email atau Nomor HP untuk menggantikan kontak utama Anda saat ini (akun hanya menyimpan 1 kontak utama, bukan keduanya sekaligus).
                      </p>
                      <div className="mt-4 grid grid-cols-2 gap-2">
                        {(["email", "phone"] as const).map((type) => (
                          <button
                            key={type}
                            type="button"
                            aria-pressed={contactTypeInput === type}
                            onClick={() => {
                              setContactTypeInput(type);
                              setContactInput("");
                              setErrors((current) => ({ ...current, contact: undefined }));
                            }}
                            className={`min-h-12 rounded-xl border px-4 text-sm font-semibold ${
                              contactTypeInput === type
                                ? "border-[#0F172A] bg-[#0F172A] text-white"
                                : "border-[#E2E8F0] bg-white text-[#475569]"
                            }`}
                          >
                            {type === "email" ? "Email" : "Nomor HP"}
                          </button>
                        ))}
                      </div>
                      <label htmlFor="new-contact" className="mb-1.5 mt-4 block text-sm font-medium">
                        {contactTypeInput === "email" ? "Email baru" : "Nomor HP baru"}
                      </label>
                      <input
                        id="new-contact"
                        type={contactTypeInput === "email" ? "email" : "tel"}
                        value={contactInput}
                        onChange={(event) => {
                          setContactInput(event.target.value);
                          setErrors((current) => ({ ...current, contact: undefined }));
                        }}
                        placeholder={contactTypeInput === "email" ? "nama@email.com" : "0812xxxxxxxx"}
                        autoComplete={contactTypeInput === "email" ? "email" : "tel"}
                        aria-invalid={Boolean(errors.contact)}
                        aria-describedby={errors.contact ? "contact-error" : undefined}
                        className="min-h-12 w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-[15px] focus:border-[#0D9488] focus:outline-none focus:ring-2 focus:ring-[#0D9488]/25"
                      />
                      {errors.contact && (
                        <p id="contact-error" className="mt-1.5 text-[13px] text-[#92400E]" role="alert">
                          {errors.contact}
                        </p>
                      )}
                      {contactTypeInput !== account.contactType && (
                        <p className="mt-3 rounded-xl border border-[#80CBC4]/60 bg-[#0D9488]/5 px-3.5 py-2.5 text-xs leading-relaxed text-[#0F172A]">
                          Setelah OTP terverifikasi,{" "}
                          <strong>
                            {contactTypeInput === "phone" ? "Nomor HP" : "Email"}
                          </strong>{" "}
                          baru akan menggantikan{" "}
                          <strong>
                            {account.contactType === "email" ? "Email" : "Nomor HP"}
                          </strong>{" "}
                          saat ini sebagai kontak masuk Anda.
                        </p>
                      )}
                      <button
                        type="submit"
                        className="mt-4 min-h-12 rounded-xl bg-[#0D9488] px-5 font-semibold text-white hover:bg-[#0B7A70]"
                      >
                        Kirim kode verifikasi
                      </button>
                    </form>
                  )}
                  <p className="mt-5 text-xs leading-relaxed text-[#475569]">
                    Kontak baru harus diverifikasi melalui kode OTP 6 digit yang dikirim ke alamat tujuan sebelum menggantikan kontak utama Anda.
                  </p>
                </article>
              </section>
            )}

            {activeTab === "preferences" && (
              <section
                id="account-panel-preferences"
                role="tabpanel"
                aria-labelledby="account-tab-preferences"
                className="space-y-5"
              >
                <article className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6">
                  <h2 className="font-heading text-xl font-bold">Preferensi komunikasi</h2>
                  <p className="mt-1 text-sm text-[#475569]">
                    Pilihan ini opsional dan tidak aktif sampai Anda mengaktifkannya.
                  </p>

                  <div className="mt-5 flex items-center justify-between gap-4 rounded-xl border border-[#E2E8F0] p-4">
                    <div>
                      <p className="font-medium">Terima info edukasi dan promo OrcaPedia</p>
                      <p className="mt-1 text-sm text-[#475569]">Anda dapat mengubah pilihan ini kapan saja.</p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={currentConsent}
                      aria-label="Terima info edukasi dan promo OrcaPedia"
                      onClick={toggleCommunicationConsent}
                      className="relative grid min-h-12 w-14 shrink-0 place-items-center"
                    >
                      <span
                        className={`absolute inset-x-0 top-1/2 h-8 -translate-y-1/2 rounded-full transition-colors ${
                          currentConsent ? "bg-[#0D9488]" : "bg-[#CBD5E1]"
                        }`}
                      />
                      <span
                        className={`absolute top-3 h-6 w-6 rounded-full bg-white transition-[left] ${
                          currentConsent ? "left-7" : "left-1"
                        }`}
                      />
                    </button>
                  </div>

                  <div className="mt-4 rounded-xl border border-[#80CBC4]/50 bg-[#80CBC4]/10 p-4 text-sm text-[#334155]">
                    Pemberitahuan keamanan dan layanan esensial tetap dikirim dan tidak termasuk pengaturan ini.
                  </div>

                  <div className="mt-6">
                    <h3 className="font-heading font-bold">Riwayat perubahan</h3>
                    <ul className="mt-3 space-y-3">
                      {account.consentHistory.length === 0 ? (
                        <li className="text-sm text-[#475569]">
                          Belum ada riwayat. Status awal: belum memberikan persetujuan.
                        </li>
                      ) : (
                        account.consentHistory.map((record, index) => (
                          <li
                            key={`${record.actedAt}-${index}`}
                            className="flex flex-col justify-between gap-1 border-b border-[#E2E8F0] pb-3 text-sm sm:flex-row sm:gap-4"
                          >
                            <span>
                              {record.accepted ? "Diaktifkan" : "Dinonaktifkan"}: info edukasi dan promo
                              <span className="ml-2 text-xs text-[#475569]">({record.version})</span>
                            </span>
                            <time className="shrink-0 tabular-nums text-[#475569]" dateTime={new Date(record.actedAt).toISOString()}>
                              {formatDateTime(record.actedAt)}
                            </time>
                          </li>
                        ))
                      )}
                    </ul>
                  </div>
                </article>
              </section>
            )}
          </div>
        </div>

        <aside className="mt-6 rounded-2xl border border-[#E2E8F0] bg-white p-4 text-sm leading-relaxed text-[#475569]">
          <p>
            Profil risiko dikelola di modul Profil Risiko. KYC, SID, dan RDN dilakukan di APERD.
          </p>
        </aside>
      </main>

      <ComplianceFooter />

      {!isPrototype && pendingRequest && (
        <OtpInboxToast
          open={otpToastOpen}
          channel={pendingRequest.contactType === "phone" ? "SMS" : "EMAIL"}
          recipient={formatPendingContact(pendingRequest)}
          code={OTP_CODE}
          onAutoFill={() => {
            setOtp(OTP_CODE.split(""));
            setErrors((current) => ({ ...current, otp: undefined }));
            setOtpToastOpen(false);
          }}
          onDismiss={() => setOtpToastOpen(false)}
        />
      )}

      {logoutOpen && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-[#0F172A]/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="account-logout-title"
          onClick={() => !loggingOut && setLogoutOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2
              id="account-logout-title"
              className="font-heading text-xl font-bold text-[#0F172A]"
            >
              Keluar dari akun Anda?
            </h2>
            <p className="mt-2 text-sm text-[#475569]">
              Sesi Anda pada perangkat ini akan berakhir. Anda dapat masuk kembali kapan saja.
            </p>
            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={loggingOut}
                onClick={() => setLogoutOpen(false)}
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-5 text-sm font-semibold text-[#0F172A] hover:bg-[#F9FAFB]"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={loggingOut}
                onClick={() => void handleConfirmLogout()}
                className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#0F172A] px-5 text-sm font-semibold text-white hover:bg-[#1E293B] disabled:opacity-60"
              >
                {loggingOut ? "Memproses..." : "Ya, Keluar"}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div
          className="fixed bottom-5 right-5 z-50 max-w-[calc(100%-2.5rem)] rounded-xl bg-[#0F172A] px-4 py-3 text-sm text-white shadow-lg"
          role="status"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
