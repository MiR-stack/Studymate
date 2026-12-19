import { useState } from "react";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";

import { LogoMark } from "@/components/home/icons";
import { api } from "@/lib/api";
import { getToken } from "@/lib/auth";

export const Route = createFileRoute("/auth/")({
  ssr: false,
  beforeLoad: () => {
    if (getToken()) throw redirect({ to: "/home" });
  },
  head: () => ({
    meta: [
      { title: "Log in | Quizlet" },
      { name: "description", content: "Log in or sign up to open your flashcards, folders and study modes." },
      { property: "og:title", content: "Log in | Quizlet" },
      { property: "og:description", content: "Log in or sign up to open your flashcards, folders and study modes." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

const oauthButton =
  "inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-full border px-3 text-sm leading-5 font-medium outline-hidden transition-opacity focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60";

function AuthPage() {
  const [busy, setBusy] = useState<"google" | "facebook" | null>(null);

  const startOAuth = (provider: "google" | "facebook") => {
    setBusy(provider);
    window.location.href = api.url(`/api/auth/${provider}`);
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="mx-auto flex h-16 w-full max-w-[1200px] items-center px-4 sm:px-8">
        <Link to="/" className="flex items-center gap-2.5 rounded-lg outline-hidden focus-visible:ring-2 focus-visible:ring-ring">
          <LogoMark className="size-7" />
          <span className="text-xl font-bold tracking-tight">Quizlet</span>
        </Link>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 pb-24">
        <div className="w-full max-w-[420px] rounded-[24px] border-2 border-border/60 bg-card p-8 text-center">
          <h1 className="text-2xl leading-8 font-bold">Log in or sign up</h1>
          <p className="mt-3 text-base leading-6 text-muted-foreground">
            Use your Google or Facebook account to open your flashcards, folders and study modes.
          </p>
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => startOAuth("google")}
            className={`${oauthButton} google-button mt-8`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" className="size-[18px]">
              <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
              <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
              <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
            </svg>
            Continue with Google
          </button>
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => startOAuth("facebook")}
            className={`${oauthButton} mt-3 bg-[#1877F2] text-white hover:opacity-90`}
          >
            Continue with Facebook
          </button>
        </div>
      </main>
    </div>
  );
}
