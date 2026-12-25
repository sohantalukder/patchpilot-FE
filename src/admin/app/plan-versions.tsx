"use client";

import type { PlanVersion } from "@patchpilot/api/admin";
import { rpcCode } from "@patchpilot/api/errors";
import { Badge } from "@patchpilot/ui/components/badge";
import { buttonClass } from "@patchpilot/ui/buttons";
import { LoadError } from "@patchpilot/ui/load-error";
import { Loading, Section } from "@patchpilot/ui/page";
import { TextField } from "@patchpilot/ui/text-field";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { api } from "./api";
import { FinanceTable, Td, Th, Tr } from "./finance-table";
import { priceCents, usd, wholeNumber } from "./finance-rules";
import { staffSignInHref } from "./sign-in";

const plansKey = ["finance", "plans"] as const;

/**
 * Every plan version. Published terms never change; a change is a new version that a second billing staff member
 * approves after a fresh sign-in. A Paddle price ID can be attached once.
 */
export function PlanVersions({ canChange, myId }: { canChange: boolean; myId: string }) {
  const client = useQueryClient();
  const q = useQuery({ queryKey: plansKey, queryFn: async () => (await api.finance.listPlans({})).plans });
  const refresh = () => void client.invalidateQueries({ queryKey: plansKey });
  const approve = useMutation({ mutationFn: (planId: string) => api.finance.approvePlan({ planId }), onSuccess: refresh });
  const [proposing, setProposing] = useState(false);

  return (
    <Section
      id="plans"
      title="Plan versions"
      description="Subscriptions keep the version they bought; new checkouts use the newest published one."
      action={
        canChange && !proposing ? (
          <button type="button" className={buttonClass.secondary} onClick={() => setProposing(true)}>
            Propose a version
          </button>
        ) : null
      }
    >
      {proposing ? <ProposeForm onDone={() => {
          setProposing(false);
          refresh();
        }} onCancel={() => setProposing(false)} /> : null}
      {q.isError ? (
        <LoadError what="plans" onRetry={() => void q.refetch()} retrying={q.isFetching} />
      ) : q.isPending ? (
        <Loading label="Loading plans…" shape="rows" />
      ) : (
        <FinanceTable
          minWidth="56rem"
          head={
            <>
              <Th>Plan</Th>
              <Th className="text-right">Price</Th>
              <Th className="text-right">Apps</Th>
              <Th className="text-right">Activations</Th>
              <Th className="text-right">Seats</Th>
              <Th className="text-right">Analytics</Th>
              <Th>Paddle price</Th>
              <Th>State</Th>
            </>
          }
        >
          {q.data.map((p) => (
            <Tr key={p.id}>
              <Td>
                <span className="font-medium">{p.name}</span> <span className="text-muted-foreground">v{p.version}</span>
              </Td>
              <Td className="text-right">{p.priceCents === 0 ? "Free" : usd(p.priceCents)}</Td>
              <Td className="text-right">{p.maxApps.toLocaleString("en-US")}</Td>
              <Td className="text-right">{p.monthlyActivations.toLocaleString("en-US")}</Td>
              <Td className="text-right">{p.seats.toLocaleString("en-US")}</Td>
              <Td className="text-right">{p.retentionDays} days</Td>
              <Td>{p.providerPriceId ? <span className="font-mono text-[13px]">{p.providerPriceId}</span> : p.priceCents > 0 && canChange ? <PriceForm plan={p} onDone={refresh} /> : "—"}</Td>
              <Td>
                {p.published ? (
                  <Badge variant="success">Published</Badge>
                ) : canChange && p.proposedBy !== myId ? (
                  <button type="button" className={buttonClass.primary} disabled={approve.isPending} onClick={() => approve.mutate(p.id)} aria-label={`Approve ${p.name} v${p.version}`}>
                    Approve
                  </button>
                ) : (
                  <Badge variant="warning">{p.proposedBy === myId ? "Waiting for another approver" : "Draft"}</Badge>
                )}
              </Td>
            </Tr>
          ))}
        </FinanceTable>
      )}
      {approve.isError ? <ApproveError error={approve.error} /> : null}
    </Section>
  );
}

/** A refused approval is either an old sign-in (step-up) or a missing role; never the raw message. */
function ApproveError({ error }: { error: unknown }) {
  if (rpcCode(error) === "failed_precondition") {
    return (
      <div role="alert" className="mt-3 rounded-lg border border-warning/30 bg-warning-soft p-3 text-sm">
        <p>For security, confirm it&apos;s you: sign in again, then approve.</p>
        <a href={staffSignInHref("/finance", true)} className={`mt-2 ${buttonClass.secondary}`}>
          Sign in again
        </a>
      </div>
    );
  }
  return (
    <p role="alert" className="mt-3 text-sm text-destructive">
      {rpcCode(error) === "permission_denied" ? "Only billing staff approve plan versions." : "Something went wrong. Try again."}
    </p>
  );
}

function PriceForm({ plan, onDone }: { plan: PlanVersion; onDone: () => void }) {
  const [value, setValue] = useState("");
  const set = useMutation({ mutationFn: () => api.finance.setPlanPrice({ planId: plan.id, providerPriceId: value.trim() }), onSuccess: onDone });
  return (
    <form
      className="flex items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        set.mutate();
      }}
    >
      <input
        aria-label={`Paddle price ID for ${plan.name} v${plan.version}`}
        placeholder="pri_…"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        aria-invalid={set.isError || undefined}
        aria-describedby={set.isError ? `price-error-${plan.id}` : undefined}
        className="h-8 w-44 rounded-md border bg-background px-2 font-mono text-[13px]"
      />
      <button type="submit" className={buttonClass.secondary} disabled={set.isPending || value.trim() === ""}>
        Set
      </button>
      {set.isError ? (
        <p id={`price-error-${plan.id}`} role="alert" className="text-sm text-destructive">
          {rpcCode(set.error) === "invalid_argument" ? "That isn't a Paddle price ID (pri_ and 26 characters)." : "That didn't work. Try again."}
        </p>
      ) : null}
    </form>
  );
}

type Field = "code" | "name" | "price" | "apps" | "activations" | "seats" | "retention" | "priceId";

function ProposeForm({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const [v, setV] = useState<Record<Field, string>>({ code: "", name: "", price: "", apps: "", activations: "", seats: "", retention: "", priceId: "" });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const propose = useMutation({ mutationFn: (req: Parameters<typeof api.finance.proposePlan>[0]) => api.finance.proposePlan(req), onSuccess: onDone });
  const field = (name: Field, label: string, hint?: string) => (
    <TextField label={label} hint={hint} value={v[name]} error={errors[name]} onChange={(e) => setV({ ...v, [name]: e.target.value })} />
  );
  return (
    <form
      className="mb-4 grid gap-4 rounded-xl border bg-card p-5 shadow-xs sm:grid-cols-2 lg:grid-cols-4"
      onSubmit={(e) => {
        e.preventDefault();
        const price = priceCents(v.price);
        const nums = {
          apps: wholeNumber(v.apps, 1, 100_000),
          activations: wholeNumber(v.activations, 0, 1_000_000_000),
          seats: wholeNumber(v.seats, 1, 100_000),
          retention: wholeNumber(v.retention, 1, 3650),
        };
        const next: Partial<Record<Field, string>> = {};
        if (!/^[a-z][a-z0-9_]{1,31}$/.test(v.code)) next.code = "Lowercase letters, digits or _, starting with a letter.";
        if (v.name.trim() === "") next.name = "Give it a name.";
        if ("error" in price) next.price = price.error;
        for (const [k, r] of Object.entries(nums)) if ("error" in r) next[k as Field] = r.error;
        setErrors(next);
        if (Object.keys(next).length > 0 || "error" in price) return;
        const n = (r: (typeof nums)[keyof typeof nums]) => ("value" in r ? r.value : 0);
        propose.mutate({
          code: v.code, name: v.name.trim(), priceCents: price.value, maxApps: n(nums.apps), monthlyActivations: n(nums.activations),
          seats: n(nums.seats), retentionDays: n(nums.retention), providerPriceId: v.priceId.trim(),
        });
      }}
    >
      {field("code", "Plan code", "An existing code adds a version")}
      {field("name", "Name")}
      {field("price", "Price a month (USD)")}
      {field("apps", "Apps")}
      {field("activations", "Activations a month")}
      {field("seats", "Seats")}
      {field("retention", "Analytics days")}
      {field("priceId", "Paddle price ID", "Optional; can be set later")}
      <div className="flex flex-wrap items-center gap-2 sm:col-span-2 lg:col-span-4">
        <button type="submit" className={buttonClass.primary} disabled={propose.isPending}>
          {propose.isPending ? "Proposing…" : "Propose draft"}
        </button>
        <button type="button" className={buttonClass.secondary} onClick={onCancel}>
          Cancel
        </button>
        {propose.isError ? (
          <p role="alert" className="text-sm text-destructive">
            {rpcCode(propose.error) === "invalid_argument" ? "The API refused these terms. Check the price and limits." : "Something went wrong. Try again."}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">It stays a draft until another billing staff member approves it.</p>
        )}
      </div>
    </form>
  );
}
