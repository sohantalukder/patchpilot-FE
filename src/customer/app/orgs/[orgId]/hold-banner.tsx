"use client";

import type { Timestamp } from "@bufbuild/protobuf/wkt";
import { TriangleAlert } from "lucide-react";
import Link from "next/link";

import { routes } from "../../routes";
import { quotaNotice } from "./billing/billing-rules";

/** The activations limit's effect on publishing, for every member (ADR-0019 §4). Nothing while under the limit. */
export function HoldBanner(props: { orgId: string; overSince?: Timestamp; restrictAt?: Timestamp; canBuy: boolean }) {
  const notice = quotaNotice(props.overSince, props.restrictAt);
  if (!notice) return null;
  return (
    <div role="status" className="flex flex-wrap items-start gap-3 rounded-xl border border-warning/40 bg-warning-soft p-4 text-sm">
      <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-warning" />
      <div className="min-w-0 flex-1">
        <p className="font-medium text-warning">{notice.title}</p>
        <p className="mt-1 max-w-[80ch] text-foreground/85">
          {notice.body} {props.canBuy ? null : "An owner or billing member can change the plan."}
        </p>
      </div>
      {props.canBuy ? (
        <Link href={routes.billing(props.orgId)} className="shrink-0 font-medium text-warning underline underline-offset-4">
          Change plan
        </Link>
      ) : null}
    </div>
  );
}
