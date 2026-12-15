import { useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { toast } from "sonner";
import photoCafe from "@/assets/photo-cafe.jpg";
import photoSunset from "@/assets/photo-sunset.jpg";
import photoFlowers from "@/assets/photo-flowers.jpg";
import type { Photo } from "@/lib/letter";
import { MAX_PHOTOS_PER_LETTER } from "@/lib/letter-sharing";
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

  const addFiles = async (files: FileList | null) => {
    if (!files?.length) return;

    const imageFiles = Array.from(files).filter((file) => file.type.startsWith("image/"));
    if (imageFiles.length === 0) {
      toast("Selecione arquivos de imagem para adicionar à carta.");
      return;
    }

    const availableSlots = Math.max(0, MAX_PHOTOS_PER_LETTER - photos.length);
    const filesToAdd = imageFiles.slice(0, availableSlots);

    if (filesToAdd.length === 0) {
      toast(`Você pode adicionar até ${MAX_PHOTOS_PER_LETTER} fotos por carta.`);
      return;
    }

    try {
      const newPhotos = await Promise.all(
        filesToAdd.map(
          (file) =>
            new Promise<Photo>((resolve, reject) => {
              const reader = new FileReader();
              reader.onload = () => {
                if (typeof reader.result !== "string") {
                  reject(new Error("Não foi possível ler a foto."));
                  return;
                }
                resolve({ id: crypto.randomUUID(), src: reader.result, caption: "" });
              };
              reader.onerror = () =>
                reject(reader.error ?? new Error("Não foi possível ler a foto."));
              reader.readAsDataURL(file);
            }),
        ),
      );
      onChange([...photos, ...newPhotos]);
      toast(
        `${newPhotos.length} foto${newPhotos.length === 1 ? "" : "s"} adicionada${newPhotos.length === 1 ? "" : "s"} 📷`,
      );
    } catch {
      toast("Não foi possível carregar as fotos selecionadas. Tente novamente.");
    }

    if (imageFiles.length > filesToAdd.length) {
      toast(`O limite é de ${MAX_PHOTOS_PER_LETTER} fotos por carta.`);
    }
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
          void addFiles(e.dataTransfer.files);
        }}
        onClick={() => {
          if (photos.length < MAX_PHOTOS_PER_LETTER) inputRef.current?.click();
        }}
        className={cn(
          "rounded-2xl border-2 border-dashed p-8 text-center transition-all duration-300",
          photos.length < MAX_PHOTOS_PER_LETTER && "cursor-pointer",
          dragging
            ? "border-primary bg-blush/50 scale-[1.01]"
            : "border-border bg-surface-2/60 hover:border-primary/50",
          photos.length >= MAX_PHOTOS_PER_LETTER && "cursor-not-allowed opacity-60",
        )}
      >
        <span className="mx-auto mb-3 grid h-11 w-11 place-items-center rounded-full bg-card text-primary shadow-soft">
          <ImagePlus className="h-5 w-5" />
        </span>
        <p className="text-sm font-medium">Arraste suas fotos aqui</p>
        <p className="mt-1 text-xs text-muted-foreground">
          {photos.length < MAX_PHOTOS_PER_LETTER
            ? `ou clique para escolher do dispositivo · até ${MAX_PHOTOS_PER_LETTER} fotos`
            : `Limite de ${MAX_PHOTOS_PER_LETTER} fotos atingido`}
        </p>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          disabled={photos.length >= MAX_PHOTOS_PER_LETTER}
          onChange={(e) => {
            void addFiles(e.target.files);
            e.currentTarget.value = "";
          }}
        />
      </div>

      <div>
        <p className="mb-2 text-xs text-muted-foreground">Ou use uma foto de exemplo</p>
        <div className="flex gap-3">
          {SAMPLES.map((s) => (
            <button
              key={s.src}
              type="button"
              disabled={photos.length >= MAX_PHOTOS_PER_LETTER}
              onClick={() => {
                if (photos.length >= MAX_PHOTOS_PER_LETTER) return;
                onChange([...photos, { id: crypto.randomUUID(), src: s.src, caption: s.caption }]);
                toast("Foto adicionada 📷");
              }}
              className="group relative h-16 w-16 overflow-hidden rounded-xl border border-border shadow-soft transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <img
                src={s.src}
                alt={s.caption}
                loading="lazy"
                className="h-full w-full object-cover"
              />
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
                  onChange(
                    photos.map((p) => (p.id === photo.id ? { ...p, caption: e.target.value } : p)),
                  )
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
