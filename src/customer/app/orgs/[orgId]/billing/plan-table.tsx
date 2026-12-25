"use client";

import type { GetBillingData, Plan } from "@patchpilot/api/customer";
import { buttonClass } from "@patchpilot/ui/buttons";
import { LoadError } from "@patchpilot/ui/load-error";
import { Loading, Section } from "@patchpilot/ui/page";
import { useToast } from "@patchpilot/ui/toast";
import { useMutation, useQuery } from "@tanstack/react-query";
import { LoaderCircleIcon } from "lucide-react";
import { useEffect } from "react";

import { actionErrorMessage } from "../../../action-error";
import { api } from "../../../api";
import { DataTable, Td, Th, Tr } from "../apps/[appId]/data-table";
import { getBilling, listPlans, orgKeys } from "../queries";
import { priceLabel } from "./billing-rules";
import { withReturn } from "../../../checkout/return-path";
import { openExternal } from "./open-external";

const paying = new Set(["active", "trialing", "past_due"]);
/** After a switch, billing is re-read this often until Paddle's webhook lands, for about two minutes. */
const confirmPollMs = 3000;
const confirmPolls = 40;

/**
 * The plans on sale. Choosing one opens Paddle's checkout, or changes the existing subscription; the new limits
 * apply only after Paddle confirms the payment.
 */
export function PlanTable({ orgId, billing: b, canManage }: { orgId: string; billing: GetBillingData; canManage: boolean }) {
  const plans = useQuery({ queryKey: orgKeys.plans(orgId), queryFn: () => listPlans(orgId) });
  const subscribed = !!b.subscription && paying.has(b.subscription.status);
  const choose = useMutation({
    mutationFn: async (code: string) => {
      if (subscribed) {
        await api.billing.changePlan({ organizationId: orgId, planCode: code });
        return null;
      }
      return (await api.billing.startCheckout({ organizationId: orgId, planCode: code })).checkoutUrl;
    },
    onSuccess: (url) => {
      if (url) openExternal(withReturn(url, window.location.pathname));
    },
  });
  const target = choose.isSuccess && subscribed ? choose.variables : undefined;
  const waiting = !!target && b.plan?.code !== target;
  useQuery({
    queryKey: orgKeys.billing(orgId),
    queryFn: () => getBilling(orgId),
    enabled: waiting,
    refetchInterval: (q) => (waiting && q.state.dataUpdateCount < confirmPolls ? confirmPollMs : false),
  });
  const toast = useToast();
  const confirmedName = target && !waiting ? b.plan?.name : undefined;
  useEffect(() => {
    if (confirmedName) toast(`You're on ${confirmedName} now.`);
  }, [confirmedName, toast]);

  return (
    <Section
      id="plans"
      title="Plans"
      description={
        b.checkoutAvailable
          ? "Prices are monthly, in US dollars, before tax."
          : "Prices are monthly, in US dollars, before tax. Paid plans can't be bought here yet."
      }
    >
      {plans.isError ? (
        <LoadError what="plans" onRetry={() => void plans.refetch()} retrying={plans.isFetching} />
      ) : plans.isPending ? (
        <Loading label="Loading plans…" shape="rows" />
      ) : (
        <DataTable
          minWidth="44rem"
          head={
            <>
              <Th>Plan</Th>
              <Th className="text-right">Price</Th>
              <Th className="text-right">Apps</Th>
              <Th className="text-right">Activations a month</Th>
              <Th className="text-right">Seats</Th>
              <Th className="text-right">Analytics</Th>
              <Th>
                <span className="sr-only">Action</span>
              </Th>
            </>
          }
        >
          {plans.data.map((p) => (
            <Tr key={p.code}>
              <Td className="font-medium">{p.name}</Td>
              <Td className="text-right">{priceLabel(p.priceCents)}</Td>
              <Td className="text-right">{p.maxApps.toLocaleString("en-US")}</Td>
              <Td className="text-right">{p.monthlyActivations.toLocaleString("en-US")}</Td>
              <Td className="text-right">{p.seats.toLocaleString("en-US")}</Td>
              <Td className="text-right">{p.retentionDays} days</Td>
              <Td className="text-right">
                <PlanAction
                  plan={p}
                  current={b.plan?.code === p.code}
                  currentPriceCents={b.plan?.priceCents ?? 0}
                  canBuy={canManage}
                  pending={choose.isPending && choose.variables === p.code}
                  locked={choose.isPending || waiting}
                  onChoose={() => choose.mutate(p.code)}
                  subscribed={subscribed}
                />
              </Td>
            </Tr>
          ))}
        </DataTable>
      )}
      {choose.isError ? (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {actionErrorMessage(choose.error, {
            unavailable: "That plan can't be bought yet. Try again later.",
            aborted: "The subscription changed meanwhile. Refresh the page and try again.",
            invalid_argument: "To move to Free, cancel the subscription under Manage payment and invoices.",
          })}
        </p>
      ) : waiting ? (
        <p role="status" className="mt-2 text-sm text-muted-foreground">
          Changing your plan. The new limits show here once the payment is confirmed, usually within a minute.
        </p>
      ) : null}
    </Section>
  );
}

type ActionProps = {
  plan: Plan;
  current: boolean;
  currentPriceCents: number;
  canBuy: boolean;
  subscribed: boolean;
  /** This plan's request is in flight. */
  pending: boolean;
  /** Any plan change is in flight or awaiting Paddle; no second one starts. */
  locked: boolean;
  onChoose: () => void;
};

/** One subscription per organization: with one, the other plans offer an upgrade or downgrade of it. */
function PlanAction({ plan, current, currentPriceCents, canBuy, subscribed, pending, locked, onChoose }: ActionProps) {
  if (current) return <span className="text-sm text-muted-foreground">Current plan</span>;
  if (!canBuy || plan.priceCents === 0) return null;
  const verb = !subscribed ? "Choose" : plan.priceCents > currentPriceCents ? "Upgrade" : "Downgrade";
  return (
    <button
      type="button"
      className={subscribed ? buttonClass.secondary : buttonClass.primary}
      disabled={locked}
      aria-busy={pending}
      onClick={onChoose}
      aria-label={`${verb} ${subscribed ? "to " : ""}${plan.name}`}
    >
      {pending ? (
        <>
          <LoaderCircleIcon aria-hidden className="size-4 animate-spin motion-reduce:animate-none" />
          {subscribed ? "Changing…" : "Opening…"}
        </>
      ) : (
        verb
      )}
    </button>
  );
}
