"use client";

import type { Screenshot } from "@patchpilot/api/customer";
import { panelClass } from "@patchpilot/ui/page";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";

import { api } from "../../../../../../../api";
import { orgKeys } from "../../../../../queries";

/** What the console says in place of a screenshot it can't show. */
export const screenshotStateText: Record<string, string> = {
  waiting: "The device hasn't sent this screenshot yet. It sends it once the error itself was accepted.",
  rejected: "The device sent something that wasn't a valid image, so PatchPilot didn't keep it.",
  deleted: "This screenshot was deleted: screenshots are kept 14 days, and an owner or admin can purge them sooner.",
};

/** Mask kinds as the outline labels them. */
const kindLabel: Record<string, string> = {
  text: "Text",
  image: "Image",
  input: "Input",
  secure: "Secure field",
  web: "Web view",
  video: "Video",
  custom: "Masked view",
  window: "Secure window",
};

/** The stored JPEG as a data URL; the console's CSP allows data: images. */
export function dataUrl(bytes: Uint8Array) {
  let text = "";
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:image/jpeg;base64,${btoa(text)}`;
}

/**
 * The masked screen at the moment of the error, with the view outline (the boxes the SDK painted over) on demand.
 * Shown only on sensitive reads; the image is fetched as bytes inside an RPC answer, never opened as a page.
 */
export function ScreenshotPanel({ orgId, appId, screenshot }: { orgId: string; appId: string; screenshot: Screenshot }) {
  const [outline, setOutline] = useState(false);
  const ready = screenshot.state === "ready";
  const image = useQuery({
    queryKey: [...orgKeys.monitoringSetup(orgId, appId), "screenshot", screenshot.id],
    queryFn: () => api.monitoring.getScreenshot({ organizationId: orgId, appId, id: screenshot.id }),
    enabled: ready,
    staleTime: Infinity,
  });
  const jpeg = image.data?.jpeg;
  const url = useMemo(() => (jpeg ? dataUrl(jpeg) : undefined), [jpeg]);
  const { width, height } = screenshot;

  return (
    <figure className={`${panelClass} space-y-3 p-4`}>
      <figcaption className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium">Screen at the error</span>
        {ready && screenshot.masks.length > 0 ? (
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
            <input type="checkbox" className="size-4 accent-primary" checked={outline} onChange={(e) => setOutline(e.target.checked)} />
            Show view outline
          </label>
        ) : null}
      </figcaption>
      {!ready ? (
        <p className="text-sm text-muted-foreground">{screenshotStateText[screenshot.state] ?? screenshotStateText.deleted}</p>
      ) : image.isError ? (
        <p role="alert" className="text-sm text-destructive">
          The screenshot couldn&apos;t be loaded.{" "}
          <button type="button" className="underline underline-offset-4" onClick={() => void image.refetch()}>
            Try again
          </button>
        </p>
      ) : (
        <div className="relative mx-auto w-full max-w-[18rem] overflow-hidden rounded-lg border bg-muted" style={{ aspectRatio: `${width} / ${height}` }}>
          {url ? (
            // eslint-disable-next-line @next/next/no-img-element -- a data URL of bytes from the API, nothing for next/image to optimize
            <img src={url} width={width} height={height} alt="The app's screen when the error happened, with text, inputs and images masked" className="size-full object-contain" />
          ) : (
            <span className="sr-only">Loading screenshot…</span>
          )}
          {outline ? (
            <ul aria-label="View outline" className="absolute inset-0">
              {screenshot.masks.map((m, i) => (
                <li
                  key={i}
                  title={kindLabel[m.kind] ?? m.kind}
                  className="absolute rounded-[2px] border border-primary bg-primary/10"
                  style={{ left: `${(m.x / width) * 100}%`, top: `${(m.y / height) * 100}%`, width: `${(m.w / width) * 100}%`, height: `${(m.h / height) * 100}%` }}
                >
                  <span className="sr-only">{kindLabel[m.kind] ?? m.kind}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      )}
      <p className="text-xs text-muted-foreground">Masking is done on the device and is best effort. Each view of a screenshot is recorded in the audit log.</p>
    </figure>
  );
}
