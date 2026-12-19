import { useEffect } from "react";
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";

import { setToken } from "@/lib/auth";

export const Route = createFileRoute("/auth/callback")({
  ssr: false,
  validateSearch: (search: Record<string, unknown>) => ({
    token: typeof search.token === "string" ? search.token : undefined,
    isNewUser: typeof search.isNewUser === "string" ? search.isNewUser : undefined,
  }),
  beforeLoad: ({ search }) => {
    if (typeof window === "undefined") return;
    if (!search.token) throw redirect({ to: "/auth" });
    setToken(search.token);
    throw redirect({ to: "/home" });
  },
  component: AuthCallback,
});

function AuthCallback() {
  const navigate = useNavigate();
  const { token } = Route.useSearch();

  useEffect(() => {
    if (!token) {
      void navigate({ to: "/auth", replace: true });
      return;
    }
    setToken(token);
    void navigate({ to: "/home", replace: true });
  }, [navigate, token]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 text-foreground">
      <p className="text-base font-semibold">Signing you in…</p>
    </div>
  );
}
