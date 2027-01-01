"use client";

import { buttonClass } from "@patchpilot/ui/buttons";
import { Popover, PopoverContent, PopoverTrigger } from "@patchpilot/ui/components/popover";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";

import { actionErrorMessage } from "../../../../../../action-error";
import { api } from "../../../../../../api";
import { routes } from "../../../../../../routes";
import { orgKeys } from "../../../../queries";
import { newWidgetId } from "../dashboards/widget-form";
import { datasetOf, type ExploreState } from "./explore-fields";

/** The widget an Explore query becomes: a line when grouped, else a number, titled after its measure and group. */
export function widgetFor(spec: ExploreState, taken: string[]) {
  const d = datasetOf(spec.dataset);
  const measure = d.measures.find((m) => m.value === spec.measure)?.label ?? spec.measure;
  const group = d.groups.find((g) => g.value === spec.groupBy)?.label ?? spec.groupBy;
  const grouped = spec.groupBy !== "";
  return {
    id: newWidgetId(taken),
    title: `${d.label}: ${measure}${grouped ? ` by ${group.toLowerCase()}` : ""}`.slice(0, 64),
    kind: grouped ? "line" : "number",
    width: grouped ? 2 : 1,
    dataset: spec.dataset,
    measure: spec.measure,
    groupBy: spec.groupBy,
    query: spec.query,
  };
}

/** Adds the current Explore query to a dashboard the member picks, as the last widget; the save names the version it read. */
export function AddToDashboard({ orgId, appId, spec }: { orgId: string; appId: string; spec: ExploreState }) {
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const [added, setAdded] = useState<{ id: string; name: string }>();
  const dashboards = useQuery({
    queryKey: [...orgKeys.app(orgId, appId), "dashboards"],
    queryFn: () => api.monitoring.listDashboards({ organizationId: orgId, appId }),
    enabled: open,
  });
  const add = useMutation({
    mutationFn: async (id: string) => {
      const res = await api.monitoring.getDashboard({ organizationId: orgId, appId, id });
      const d = res.dashboard!;
      const widget = widgetFor(spec, d.widgets.map((w) => w.id));
      await api.monitoring.updateDashboard({ organizationId: orgId, appId, id, version: d.version, name: d.name, days: d.days, widgets: [...d.widgets, widget] });
      return { id, name: d.name };
    },
    onSuccess: (x) => {
      setAdded(x);
      void client.invalidateQueries({ queryKey: [...orgKeys.app(orgId, appId), "dashboard", x.id] });
      void client.invalidateQueries({ queryKey: [...orgKeys.app(orgId, appId), "dashboards"] });
    },
  });
  const list = dashboards.data?.dashboards ?? [];
  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) setAdded(undefined);
      }}
    >
      <PopoverTrigger className={buttonClass.secondary}>Add to dashboard</PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        {added ? (
          <p role="status" className="px-4 py-3 text-sm">
            Added to{" "}
            <Link href={routes.appDashboard(orgId, appId, added.id)} className="font-medium underline">
              {added.name}
            </Link>
            .
          </p>
        ) : list.length === 0 ? (
          <p className="px-4 py-3 text-sm text-muted-foreground">{dashboards.isPending ? "Loading dashboards…" : "No dashboards yet. Make one under Dashboards first."}</p>
        ) : (
          <ul className="max-h-72 overflow-y-auto py-1">
            {list.map((d) => (
              <li key={d.id} className="px-1">
                <button type="button" disabled={add.isPending} onClick={() => add.mutate(d.id)} className="w-full truncate rounded-sm px-3 py-1.5 text-left text-sm hover:bg-accent">
                  {d.name}
                </button>
              </li>
            ))}
          </ul>
        )}
        {add.isError ? (
          <p role="alert" className="px-4 pb-3 text-sm text-destructive">
            {actionErrorMessage(add.error, {
              permission_denied: "Only owners, admins, developers and release managers edit dashboards.",
              aborted: "Someone saved that dashboard at the same moment; try again.",
            })}
          </p>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}
