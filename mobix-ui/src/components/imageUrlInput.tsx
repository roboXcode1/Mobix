"use client";
import { CircleAlert, ImageIcon, LoaderCircle, Upload, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { IMAGE_TYPES, imageProblem, isUploadedImage } from "@/business/rules";
import { Button } from "./ui";

const isWebUrl = (value: string) => {
  try { return ["http:", "https:"].includes(new URL(value).protocol); } catch { return false; }
};

function Preview({ src }: { src: string }) {
  const [state, setState] = useState<"loading" | "shown" | "failed">("loading");
  if (state === "failed")
    return <Message icon={CircleAlert} bad>This image couldn&apos;t be loaded. Check that it is a picture and that the link opens it directly.</Message>;
  return (
    <>
      {state === "loading" && <LoaderCircle className="absolute size-7 animate-spin text-brand" aria-label="Loading image" />}
      {/* The link can point to any host, so next/image's host allow-list doesn't fit here. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={(img) => { if (img?.complete) setState(img.naturalWidth ? "shown" : "failed"); }}
        src={src} alt="Preview of the product" referrerPolicy="no-referrer" onLoad={() => setState("shown")} onError={() => setState("failed")}
        className={`h-full w-full object-contain p-3 ${state === "shown" ? "" : "opacity-0"}`} />
    </>
  );
}

function Message({ icon: Icon, bad, children }: { icon: typeof ImageIcon; bad?: boolean; children: React.ReactNode }) {
  return (
    <span className={`flex flex-col items-center gap-2 px-6 text-center text-sm ${bad ? "text-danger" : "text-muted"}`}>
      <Icon className="size-7" strokeWidth={1.6} aria-hidden="true" />{children}
    </span>
  );
}

/** A picture from this device or from a link, with a live preview. A chosen file is sent as `${name}File`. */
export function ImageUrlInput({ defaultValue, name, id, ...input }: React.ComponentProps<"input"> & { defaultValue: string | number }) {
  const [value, setValue] = useState(String(defaultValue));
  const [picked, setPicked] = useState<{ name: string; src: string } | null>(null);
  const [problem, setProblem] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const url = value.trim();
  const uploaded = !picked && isUploadedImage(url);

  // Frees the preview when another file replaces it or the form closes.
  useEffect(() => () => { if (picked) URL.revokeObjectURL(picked.src); }, [picked]);

  const clear = () => {
    if (fileInput.current) fileInput.current.value = "";
    setPicked(null);
    setProblem("");
  };
  const pick = (file: File | undefined) => {
    if (!file) return clear();
    const wrong = imageProblem(file);
    if (wrong) { clear(); return setProblem(wrong); }
    setProblem("");
    setPicked({ name: file.name, src: URL.createObjectURL(file) });
  };

  return (
    <>
      <div className="flex flex-col gap-2 sm:flex-row">
        {picked || uploaded ? (
          <div className="control flex min-w-0 flex-1 items-center gap-2 !py-0 !pr-0">
            <ImageIcon className="size-4 shrink-0 text-muted" aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate">{picked?.name ?? "Uploaded image"}</span>
            <button type="button" aria-label="Remove image" onClick={() => { if (picked) clear(); else setValue(""); }} className="flex size-11 shrink-0 items-center justify-center rounded-xl text-muted hover:text-danger"><X className="size-4" aria-hidden="true" /></button>
            {uploaded && <input type="hidden" name={name} value={url} />}
          </div>
        ) : (
          <div className="relative min-w-0 flex-1">
            <ImageIcon className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input {...input} id={id} name={name} type="url" value={value} onChange={(e) => setValue(e.target.value)} className="control !pl-10" />
          </div>
        )}
        <Button variant="secondary" onClick={() => fileInput.current?.click()}><Upload className="size-4" aria-hidden="true" />Upload image</Button>
        <input ref={fileInput} type="file" name={`${name}File`} accept={IMAGE_TYPES.join(",")} aria-label="Upload image" tabIndex={-1} className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
      </div>
      {problem && <p role="alert" className="mt-1 text-sm font-medium text-danger">{problem}</p>}
      {/* A fixed shape, so the form doesn't jump as pictures load. */}
      <div aria-live="polite" className="relative mt-2 flex aspect-[16/9] items-center justify-center overflow-hidden rounded-xl border border-dashed border-line bg-paper">
        {picked ? <Preview key={picked.src} src={picked.src} />
          : !url ? <Message icon={ImageIcon}>Upload an image or paste a link to see it here.</Message>
          : !uploaded && !isWebUrl(url) ? <Message icon={CircleAlert} bad>Enter a full link starting with http:// or https://.</Message>
          : <Preview key={url} src={url} />}
      </div>
    </>
  );
}
