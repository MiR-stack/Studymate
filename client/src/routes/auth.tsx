import { Outlet, createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/auth")({
  ssr: false,
  component: () => <Outlet />,
});
