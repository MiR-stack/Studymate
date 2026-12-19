import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/auth/error")({
  validateSearch: (search: Record<string, unknown>) => ({
    error: typeof search.error === "string" ? search.error : undefined,
  }),
  component: AuthError,
});

function AuthError() {
  const { error } = Route.useSearch();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background px-4 text-center text-foreground">
      <h1 className="text-2xl font-bold">We couldn't sign you in</h1>
      <p className="max-w-md text-base text-muted-foreground">
        {error === "missing_code"
          ? "The sign-in request was incomplete. Please try again."
          : "Something went wrong with Google or Facebook. Please try again."}
      </p>
      <Link
        to="/auth"
        className="inline-flex h-12 items-center rounded-full bg-primary px-6 text-base font-semibold text-primary-foreground transition-colors outline-hidden hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-ring"
      >
        Back to log in
      </Link>
    </div>
  );
}
