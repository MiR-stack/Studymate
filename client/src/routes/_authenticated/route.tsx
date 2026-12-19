import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { getToken } from "@/lib/auth";
import { meQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ context }) => {
    if (!getToken()) throw redirect({ to: "/auth" });
    try {
      const user = await context.queryClient.ensureQueryData(meQuery);
      return { user };
    } catch {
      throw redirect({ to: "/auth" });
    }
  },
  component: () => <Outlet />,
});
