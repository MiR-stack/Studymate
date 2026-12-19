import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Check, ChevronsUpDown, Folder as FolderIcon } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { itemCount, toFolder } from "@/lib/folders";
import { foldersQuery } from "@/lib/queries";
import { CreateFolderDialog } from "./folder-dialogs";

const showOptions = ["Created by you", "All"] as const;

/** The Folders section of the library: create a folder and open the existing ones. */
export function FoldersTab() {
  const { data: apiFolders = [] } = useQuery(foldersQuery);
  const folders = apiFolders.map(toFolder);
  const [creating, setCreating] = useState(false);
  // Every folder is created by you, so both choices list the same folders.
  const [show, setShow] = useState<(typeof showOptions)[number]>("Created by you");

  return (
    <>
      <div className="mt-14 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 rounded-2xl bg-secondary py-4 pr-4 pl-5">
        <FolderIcon className="size-7 shrink-0 text-muted-foreground" />
        <p className="truncate text-base font-semibold">Create a folder to organize your sets</p>
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="inline-flex h-10 shrink-0 items-center rounded-full bg-primary px-[18px] text-sm font-semibold text-primary-foreground transition-colors outline-hidden hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-ring"
        >
          Create
        </button>
      </div>

      <div className="mt-6">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={`Show: ${show}`}
              className="inline-flex h-10 items-center gap-2.5 rounded-full px-4 text-sm font-semibold text-foreground transition-colors outline-hidden hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
            >
              {show}
              <ChevronsUpDown className="size-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="start"
            sideOffset={8}
            className="w-[200px] rounded-2xl border-border bg-popover p-2 shadow-xl"
          >
            {showOptions.map((option) => (
              <DropdownMenuItem
                key={option}
                onSelect={() => setShow(option)}
                className="h-10 cursor-pointer justify-between rounded-lg px-4 text-sm font-semibold text-foreground focus:bg-accent focus:text-accent-foreground"
              >
                {option}
                {option === show ? <Check className="size-4" /> : null}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {folders.length > 0 ? (
        <ul className="mt-10 space-y-2">
          {folders.map((folder) => (
            <li
              key={folder.id}
              className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 rounded-xl px-4 py-3 transition-colors hover:bg-card"
            >
              <span className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-secondary text-muted-foreground">
                <FolderIcon className="size-6" />
              </span>
              <div className="min-w-0">
                <Link
                  to="/folders/$folderId"
                  params={{ folderId: folder.id }}
                  className="block truncate rounded-sm text-base leading-6 font-semibold outline-hidden hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {folder.name}
                </Link>
                <p className="truncate text-sm leading-6 font-semibold text-foreground/90">
                  Folder
                  <span aria-hidden className="mx-2.5 inline-block size-1 rounded-full bg-current align-middle" />
                  {itemCount(folder)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-16 text-center text-base font-semibold text-muted-foreground">
          You have no folders yet.
        </p>
      )}

      <CreateFolderDialog open={creating} onOpenChange={setCreating} />
    </>
  );
}
