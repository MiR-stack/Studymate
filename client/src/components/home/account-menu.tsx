import { useQueryClient } from "@tanstack/react-query";
import { useNavigate, useRouteContext } from "@tanstack/react-router";
import { LogOut } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { api } from "@/lib/api";

/** The round profile button: shows who is signed in and lets them log out. */
export function AccountMenu() {
  const { user } = useRouteContext({ from: "/_authenticated" });
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const name = user.displayName || user.username || user.email || "Your account";

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await api.logout();
    void navigate({ to: "/auth", replace: true });
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Your profile"
          className="inline-flex size-10 items-center justify-center rounded-full bg-secondary text-sm font-bold text-foreground uppercase outline-hidden transition-colors hover:bg-primary focus-visible:ring-2 focus-visible:ring-ring"
        >
          {name.charAt(0)}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-[260px] rounded-2xl border-border bg-popover p-2 shadow-xl"
      >
        <div className="px-4 py-3">
          <p className="truncate text-sm font-semibold text-foreground">{name}</p>
          {user.email && user.email !== name ? (
            <p className="truncate text-sm text-muted-foreground">{user.email}</p>
          ) : null}
        </div>
        <DropdownMenuItem
          onSelect={() => void signOut()}
          className="h-10 cursor-pointer gap-4 rounded-lg px-4 text-sm font-semibold text-foreground focus:bg-accent focus:text-accent-foreground"
        >
          <LogOut className="size-5" />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
