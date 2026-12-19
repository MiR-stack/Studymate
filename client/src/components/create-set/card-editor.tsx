import { useEffect, useRef, useState, type DragEvent, type KeyboardEvent } from "react";
import { Equal, Image as ImageIcon, Trash2 } from "lucide-react";

import { cn } from "@/lib/utils";

export type DraftCard = { id: string; term: string; definition: string };

function ImageSlot({ label }: { label: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  return (
    <>
      <button
        type="button"
        aria-label={label}
        onClick={() => inputRef.current?.click()}
        className="flex h-[60px] w-[84px] shrink-0 flex-col items-center justify-center gap-0.5 overflow-hidden rounded-sm border-2 border-dashed border-foreground/70 text-xs font-semibold text-foreground transition-colors outline-hidden hover:border-info hover:text-info focus-visible:ring-2 focus-visible:ring-ring"
      >
        {preview ? (
          <img src={preview} alt="" className="size-full object-cover" />
        ) : (
          <>
            <ImageIcon className="size-5" />
            Image
          </>
        )}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) setPreview(URL.createObjectURL(file));
        }}
      />
    </>
  );
}

function Field({
  label,
  placeholder,
  value,
  onChange,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block min-w-0">
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="h-12 w-full rounded-lg border-2 border-transparent bg-background px-4 text-base font-semibold text-foreground transition-colors outline-hidden placeholder:text-foreground/90 focus:border-info"
      />
      <span className="mt-3 block px-0.5 text-xs font-semibold tracking-wide text-foreground/80 uppercase">
        {label}
      </span>
    </label>
  );
}

export function CardEditor({
  card,
  index,
  canDelete,
  dragging,
  onChange,
  onDelete,
  onMove,
  onDragStart,
  onDragOverCard,
  onDragEnd,
}: {
  card: DraftCard;
  index: number;
  canDelete: boolean;
  dragging: boolean;
  onChange: (patch: Partial<DraftCard>) => void;
  onDelete: () => void;
  onMove: (direction: -1 | 1) => void;
  onDragStart: () => void;
  onDragOverCard: () => void;
  onDragEnd: () => void;
}) {
  const handleDragStart = (event: DragEvent<HTMLButtonElement>) => {
    const cardElement = event.currentTarget.closest("[data-card]");
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", card.id);
    if (cardElement) event.dataTransfer.setDragImage(cardElement, 24, 24);
    onDragStart();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowUp") {
      event.preventDefault();
      onMove(-1);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      onMove(1);
    }
  };

  return (
    <li
      data-card
      onDragOver={(event) => {
        event.preventDefault();
        onDragOverCard();
      }}
      onDrop={(event) => event.preventDefault()}
      className={cn(
        "rounded-2xl bg-secondary px-5 pt-4 pb-6 transition-[opacity,box-shadow] sm:px-6",
        dragging && "opacity-50 ring-2 ring-info",
      )}
    >
      <div className="flex items-center justify-between">
        <span className="text-base font-bold text-foreground">{index + 1}</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            draggable
            aria-label={`Reorder card ${index + 1}`}
            title="Drag to reorder"
            onDragStart={handleDragStart}
            onDragEnd={onDragEnd}
            onKeyDown={handleKeyDown}
            className="inline-flex size-9 cursor-grab items-center justify-center rounded-full text-foreground transition-colors outline-hidden hover:bg-secondary-strong focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
          >
            <Equal className="size-5" strokeWidth={2.5} />
          </button>
          <button
            type="button"
            aria-label={`Delete card ${index + 1}`}
            disabled={!canDelete}
            onClick={onDelete}
            className="inline-flex size-9 items-center justify-center rounded-full text-foreground transition-colors outline-hidden hover:bg-secondary-strong focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-35"
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      </div>
      <div className="mt-3 grid gap-x-6 gap-y-4 md:grid-cols-[84px_minmax(0,1fr)_minmax(0,1fr)_84px]">
        <ImageSlot label={`Add an image to term ${index + 1}`} />
        <Field
          label="Term"
          placeholder="Enter term"
          value={card.term}
          onChange={(term) => onChange({ term })}
        />
        <Field
          label="Definition"
          placeholder="Enter definition"
          value={card.definition}
          onChange={(definition) => onChange({ definition })}
        />
        <ImageSlot label={`Add an image to definition ${index + 1}`} />
      </div>
    </li>
  );
}
