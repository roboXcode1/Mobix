"use client";
import { CircleAlert, ImageIcon, LoaderCircle } from "lucide-react";
import { useState } from "react";

const isWebUrl = (value: string) => {
  try { return ["http:", "https:"].includes(new URL(value).protocol); } catch { return false; }
};

function Preview({ src }: { src: string }) {
  const [state, setState] = useState<"loading" | "shown" | "failed">("loading");
  if (state === "failed")
    return <Message icon={CircleAlert} bad>This image couldn&apos;t be loaded. Check that the link opens a picture directly.</Message>;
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

/** A link field with a live preview of the picture it points to. */
export function ImageUrlInput({ defaultValue, ...input }: React.ComponentProps<"input"> & { defaultValue: string | number }) {
  const [value, setValue] = useState(String(defaultValue));
  const url = value.trim();
  return (
    <>
      <div className="relative">
        <ImageIcon className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
        <input {...input} type="url" value={value} onChange={(e) => setValue(e.target.value)} className="control !pl-10" />
      </div>
      {/* A fixed shape, so the form doesn't jump as pictures load. */}
      <div aria-live="polite" className="relative mt-2 flex aspect-[16/9] items-center justify-center overflow-hidden rounded-xl border border-dashed border-line bg-paper">
        {!url ? <Message icon={ImageIcon}>Paste an image link to see it here.</Message>
          : !isWebUrl(url) ? <Message icon={CircleAlert} bad>Enter a full link starting with http:// or https://.</Message>
          : <Preview key={url} src={url} />}
      </div>
    </>
  );
}
