import { useRef, useState } from "react";
import { ImagePlus, Pencil, RotateCcw, RotateCw, Replace, X } from "lucide-react";
import { toast } from "sonner";
import photoCafe from "@/assets/photo-cafe.jpg";
import photoSunset from "@/assets/photo-sunset.jpg";
import photoFlowers from "@/assets/photo-flowers.jpg";
import { createLetterId, DEFAULT_PHOTO_CROP, type Photo, type PhotoCrop } from "@/lib/letter";
import { MAX_PHOTOS_PER_LETTER } from "@/lib/letter-sharing";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const replaceTargetId = useRef<string | null>(null);
  const dragRef = useRef<{ x: number; y: number; cropX: number; cropY: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftCrop, setDraftCrop] = useState<PhotoCrop>(DEFAULT_PHOTO_CROP);

  const addFiles = async (files: FileList | null, replaceId?: string) => {
    if (!files?.length) return;
    const imageFiles = Array.from(files).filter((file) => file.type.startsWith("image/"));
    if (imageFiles.length === 0) {
      toast("Selecione arquivos de imagem para adicionar à carta.");
      return;
    }

    const availableSlots = replaceId ? 1 : Math.max(0, MAX_PHOTOS_PER_LETTER - photos.length);
    const filesToAdd = imageFiles.slice(0, availableSlots);
    if (filesToAdd.length === 0) {
      toast(`Você pode adicionar até ${MAX_PHOTOS_PER_LETTER} fotos por carta.`);
      return;
    }

    try {
      const newPhotos = await Promise.all(filesToAdd.map(readPhotoFile));
      if (replaceId) {
        const replacement = newPhotos[0];
        if (!replacement) return;
        onChange(
          photos.map((photo) =>
            photo.id === replaceId
              ? { ...replacement, id: photo.id, caption: photo.caption }
              : photo,
          ),
        );
        toast("Foto substituída.");
      } else {
        onChange([...photos, ...newPhotos]);
        toast(
          `${newPhotos.length} foto${newPhotos.length === 1 ? "" : "s"} adicionada${newPhotos.length === 1 ? "" : "s"} 📷`,
        );
      }
    } catch {
      toast("Não foi possível carregar as fotos selecionadas. Tente novamente.");
    }

    if (!replaceId && imageFiles.length > filesToAdd.length) {
      toast(`O limite é de ${MAX_PHOTOS_PER_LETTER} fotos por carta.`);
    }
  };

  const activePhoto = photos.find((photo) => photo.id === editingId);

  return (
    <div className="space-y-5">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          void addFiles(event.dataTransfer.files);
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
          onChange={(event) => {
            void addFiles(event.target.files);
            event.currentTarget.value = "";
          }}
        />
      </div>

      <input
        ref={replaceInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => {
          if (replaceTargetId.current) void addFiles(event.target.files, replaceTargetId.current);
          event.currentTarget.value = "";
          replaceTargetId.current = null;
        }}
      />

      <div>
        <p className="mb-2 text-xs text-muted-foreground">Ou use uma foto de exemplo</p>
        <div className="flex gap-3">
          {SAMPLES.map((sample) => (
            <button
              key={sample.src}
              type="button"
              disabled={photos.length >= MAX_PHOTOS_PER_LETTER}
              onClick={() => {
                if (photos.length >= MAX_PHOTOS_PER_LETTER) return;
                onChange([
                  ...photos,
                  {
                    id: createLetterId("photo"),
                    src: sample.src,
                    caption: sample.caption,
                    crop: DEFAULT_PHOTO_CROP,
                  },
                ]);
                toast("Foto adicionada 📷");
              }}
              className="group relative h-16 w-16 overflow-hidden rounded-xl border border-border shadow-soft transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <img
                src={sample.src}
                alt={sample.caption}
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
              <img
                src={photo.src}
                alt=""
                className="h-14 w-14 shrink-0 rounded-lg object-cover"
                style={{
                  transform: `translate(${photo.crop.x}%, ${photo.crop.y}%) scale(${photo.crop.zoom}) rotate(${photo.crop.rotation}deg)`,
                }}
              />
              <div className="min-w-0 flex-1 space-y-2">
                <label className="sr-only" htmlFor={`photo-caption-${photo.id}`}>
                  Legenda da foto
                </label>
                <input
                  id={`photo-caption-${photo.id}`}
                  value={photo.caption}
                  placeholder="Legenda da foto..."
                  onChange={(event) =>
                    onChange(
                      photos.map((item) =>
                        item.id === photo.id ? { ...item, caption: event.target.value } : item,
                      ),
                    )
                  }
                  className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(photo.id);
                      setDraftCrop({ ...photo.crop });
                    }}
                    className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                  >
                    <Pencil className="h-3 w-3" /> Ajustar enquadramento
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      replaceTargetId.current = photo.id;
                      replaceInputRef.current?.click();
                    }}
                    className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-primary"
                  >
                    <Replace className="h-3 w-3" /> Substituir
                  </button>
                </div>
              </div>
              <button
                type="button"
                aria-label="Remover foto"
                onClick={() => onChange(photos.filter((item) => item.id !== photo.id))}
                className="shrink-0 rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-surface-2 hover:text-primary"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      <Dialog
        open={Boolean(activePhoto)}
        onOpenChange={(open) => {
          if (!open) {
            setEditingId(null);
            dragRef.current = null;
          }
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Ajustar fotografia</DialogTitle>
            <DialogDescription>
              Arraste para enquadrar, aproxime com o zoom e gire até ficar como deseja.
            </DialogDescription>
          </DialogHeader>
          {activePhoto && (
            <>
              <div
                className="mx-auto aspect-square w-full max-w-[340px] touch-none cursor-grab overflow-hidden rounded-2xl bg-surface-2 active:cursor-grabbing"
                onPointerDown={(event) => {
                  event.currentTarget.setPointerCapture(event.pointerId);
                  dragRef.current = {
                    x: event.clientX,
                    y: event.clientY,
                    cropX: draftCrop.x,
                    cropY: draftCrop.y,
                  };
                }}
                onPointerMove={(event) => {
                  if (!dragRef.current) return;
                  const rect = event.currentTarget.getBoundingClientRect();
                  const start = dragRef.current;
                  setDraftCrop((current) => ({
                    ...current,
                    x: clampOffset(
                      start.cropX + ((event.clientX - start.x) / rect.width) * 100,
                      current.zoom,
                    ),
                    y: clampOffset(
                      start.cropY + ((event.clientY - start.y) / rect.height) * 100,
                      current.zoom,
                    ),
                  }));
                }}
                onPointerUp={() => {
                  dragRef.current = null;
                }}
                onPointerCancel={() => {
                  dragRef.current = null;
                }}
              >
                <img
                  src={activePhoto.src}
                  alt="Pré-visualização do enquadramento"
                  draggable={false}
                  className="h-full w-full select-none object-cover"
                  style={{
                    transform: `translate(${draftCrop.x}%, ${draftCrop.y}%) scale(${draftCrop.zoom}) rotate(${draftCrop.rotation}deg)`,
                  }}
                />
              </div>
              <label className="block space-y-2 text-sm">
                <span className="flex justify-between">
                  <span>Zoom</span>
                  <span className="text-muted-foreground">{draftCrop.zoom.toFixed(1)}×</span>
                </span>
                <input
                  type="range"
                  min="1"
                  max="3"
                  step="0.05"
                  value={draftCrop.zoom}
                  onChange={(event) => {
                    const zoom = Number(event.target.value);
                    setDraftCrop((crop) => ({
                      ...crop,
                      zoom,
                      x: clampOffset(crop.x, zoom),
                      y: clampOffset(crop.y, zoom),
                    }));
                  }}
                  className="w-full accent-primary"
                />
              </label>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setDraftCrop((crop) => ({
                        ...crop,
                        rotation: (crop.rotation + 270) % 360,
                      }))
                    }
                    className="rounded-full border border-border p-2 text-muted-foreground hover:text-primary"
                    aria-label="Girar para a esquerda"
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDraftCrop((crop) => ({
                        ...crop,
                        rotation: (crop.rotation + 90) % 360,
                      }))
                    }
                    className="rounded-full border border-border p-2 text-muted-foreground hover:text-primary"
                    aria-label="Girar para a direita"
                  >
                    <RotateCw className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDraftCrop(DEFAULT_PHOTO_CROP)}
                    className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-2 text-xs text-muted-foreground hover:text-primary"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Redefinir
                  </button>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    className="rounded-full px-4 py-2 text-sm text-muted-foreground hover:bg-surface-2"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(
                        photos.map((photo) =>
                          photo.id === activePhoto.id ? { ...photo, crop: draftCrop } : photo,
                        ),
                      );
                      setEditingId(null);
                    }}
                    className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
                  >
                    Salvar ajuste
                  </button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function readPhotoFile(file: File): Promise<Photo> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        reject(new Error("Não foi possível ler a foto."));
        return;
      }
      resolve({
        id: createLetterId("photo"),
        src: reader.result,
        caption: "",
        crop: DEFAULT_PHOTO_CROP,
      });
    };
    reader.onerror = () => reject(reader.error ?? new Error("Não foi possível ler a foto."));
    reader.readAsDataURL(file);
  });
}

function clampOffset(value: number, zoom: number): number {
  const limit = Math.max(0, (zoom - 1) * 50);
  return Math.min(limit, Math.max(-limit, value));
}
