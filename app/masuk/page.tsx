import { LoginPage } from "@/modules/user_login_logout_session_management/views/login-page";

type PageProps = {
  searchParams: Promise<{ reason?: string }>;
};

export default async function Page({ searchParams }: PageProps) {
  const { reason } = await searchParams;
  return <LoginPage initialBanner={reason === "ended" ? "ended" : reason === "required" ? "required" : null} />;
}
