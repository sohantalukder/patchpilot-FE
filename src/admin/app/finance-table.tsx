import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@patchpilot/ui/components/table";
import type { ComponentProps, ReactNode } from "react";

/** A dense, hairline-ruled table in a bordered frame, scrolling sideways on narrow screens. */
export function FinanceTable({ head, children, minWidth = "40rem" }: { head: ReactNode; children: ReactNode; minWidth?: string }) {
  return (
    <div className="overflow-x-auto rounded-xl border bg-card shadow-xs">
      <Table className="tabular-nums" style={{ minWidth }}>
        <TableHeader className="bg-muted/50">
          <TableRow className="hover:bg-transparent">{head}</TableRow>
        </TableHeader>
        <TableBody>{children}</TableBody>
      </Table>
    </div>
  );
}

export function Th({ className = "", ...props }: ComponentProps<typeof TableHead>) {
  return <TableHead scope="col" className={`h-9 px-3 text-xs font-medium text-muted-foreground ${className}`} {...props} />;
}

export function Td({ className = "", ...props }: ComponentProps<typeof TableCell>) {
  return <TableCell className={`h-11 px-3 py-2 ${className}`} {...props} />;
}

export { TableRow as Tr };
