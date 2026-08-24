import { useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { toast } from "sonner";
import photoCafe from "@/assets/photo-cafe.jpg";
import photoSunset from "@/assets/photo-sunset.jpg";
import photoFlowers from "@/assets/photo-flowers.jpg";
import type { Photo } from "@/lib/letter";
import { cn } from "@/lib/utils";

const SAMPLES = [
  { src: photoCafe, caption: "Nosso café" },
  { src: photoSunset, caption: "Aquele fim de tarde" },
  { src: photoFlowers, caption: "As flores de sempre" },
];

export function PhotoUploader({
  photos,
  onChange,
}: {
  photos: Photo[];
  onChange: (photos: Photo[]) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const addFiles = (files: FileList | null) => {
    if (!files?.length) return;
    Array.from(files)
      .filter((f) => f.type.startsWith("image/"))
      .slice(0, 4)
      .forEach((file) => {
        const reader = new FileReader();
        reader.onload = () => {
          onChange([
            ...photos,
            { id: crypto.randomUUID(), src: String(reader.result), caption: "" },
          ]);
        };
        reader.readAsDataURL(file);
      });
    toast("Foto adicionada 📷");
  };

  return (
    <div className="space-y-5">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          addFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        className={cn(
          "cursor-pointer rounded-2xl border-2 border-dashed p-8 text-center transition-all duration-300",
          dragging
            ? "border-primary bg-blush/50 scale-[1.01]"
            : "border-border bg-surface-2/60 hover:border-primary/50",
        )}
      >
        <span className="mx-auto mb-3 grid h-11 w-11 place-items-center rounded-full bg-card text-primary shadow-soft">
          <ImagePlus className="h-5 w-5" />
        </span>
        <p className="text-sm font-medium">Arraste suas fotos aqui</p>
        <p className="mt-1 text-xs text-muted-foreground">ou clique para escolher do dispositivo</p>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => addFiles(e.target.files)}
        />
      </div>

      <div>
        <p className="mb-2 text-xs text-muted-foreground">Ou use uma foto de exemplo</p>
        <div className="flex gap-3">
          {SAMPLES.map((s) => (
            <button
              key={s.src}
              type="button"
              onClick={() => {
                onChange([...photos, { id: crypto.randomUUID(), src: s.src, caption: s.caption }]);
                toast("Foto adicionada 📷");
              }}
              className="group relative h-16 w-16 overflow-hidden rounded-xl border border-border shadow-soft transition-transform hover:-translate-y-0.5"
            >
              <img src={s.src} alt={s.caption} loading="lazy" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      </div>

      {photos.length > 0 && (
        <div className="space-y-3">
          {photos.map((photo) => (
            <div
              key={photo.id}
              className="flex animate-rise items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-soft"
            >
              <img src={photo.src} alt="" className="h-14 w-14 shrink-0 rounded-lg object-cover" />
              <input
                value={photo.caption}
                placeholder="Legenda da foto..."
                onChange={(e) =>
                  onChange(photos.map((p) => (p.id === photo.id ? { ...p, caption: e.target.value } : p)))
                }
                className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
              <button
                type="button"
                aria-label="Remover foto"
                onClick={() => onChange(photos.filter((p) => p.id !== photo.id))}
                className="shrink-0 rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-surface-2 hover:text-primary"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
