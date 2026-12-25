"use client";

import { ConsoleShell, tabClass } from "@patchpilot/ui/console-shell";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import type { ReactNode } from "react";

import { AccountBar } from "./account-bar";
import { CustomerSidebar, CustomerSidebarHeader, CustomerTitle, useCustomerTabs } from "./customer-nav";
import { meQuery } from "./session";
import { StatusPanel } from "./status-panel";

/** The customer console frame. It appears once the API confirms the session; until then the page owns the screen. */
export function CustomerShell({ children }: { children: ReactNode }) {
  const me = useQuery(meQuery);
  const tabs = useCustomerTabs();
  return (
    <ConsoleShell
      tone="customer"
      chrome={me.isSuccess}
      sidebarHeader={<CustomerSidebarHeader />}
      sidebar={<CustomerSidebar />}
      sidebarFooter={<StatusPanel compact />}
      title={<CustomerTitle />}
      end={me.isSuccess ? <AccountBar me={me.data} /> : null}
      tabs={
        tabs
          ? tabs.map((t) => (
              <Link key={t.href} href={t.href} aria-current={t.active ? "page" : undefined} className={tabClass(t.active)}>
                {t.label}
              </Link>
            ))
          : undefined
      }
    >
      {children}
    </ConsoleShell>
  );
}
