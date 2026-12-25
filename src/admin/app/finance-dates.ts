import { timestampDate, type Timestamp } from "@bufbuild/protobuf/wkt";

const fmt = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

/** A protobuf timestamp as a short date, or a dash when unset. */
export function formatDate(ts: Timestamp | undefined): string {
  return ts ? fmt.format(timestampDate(ts)) : "—";
}
