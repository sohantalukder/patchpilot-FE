"use client";

import type { Timestamp } from "@bufbuild/protobuf/wkt";
import { timestampDate } from "@bufbuild/protobuf/wkt";
import { useQuery } from "@tanstack/react-query";
import { Clapperboard } from "lucide-react";
import Link from "next/link";

import { api } from "../../../../../../../api";
import { routes } from "../../../../../../../routes";
import { orgKeys } from "../../../../../queries";

/** A link to the replay of the session an event happened in, at the error's moment; nothing when it wasn't recorded. */
export function ReplayLink({ orgId, appId, sessionId, time }: { orgId: string; appId: string; sessionId: string; time?: Timestamp }) {
  const replay = useQuery({
    queryKey: [...orgKeys.app(orgId, appId), "replay", sessionId],
    queryFn: () => api.monitoring.getReplay({ organizationId: orgId, appId, sessionId }),
    enabled: sessionId !== "",
    retry: false,
  });
  if (!replay.data || replay.data.segments.length === 0) return null;
  return (
    <Link
      href={routes.appReplay(orgId, appId, sessionId, time ? timestampDate(time).toISOString() : undefined)}
      className="inline-flex items-center gap-1.5 text-xs text-primary underline-offset-4 hover:underline"
    >
      <Clapperboard aria-hidden className="size-3.5" />
      Watch the session replay
    </Link>
  );
}
