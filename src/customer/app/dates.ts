import { timestampDate, type Timestamp } from "@bufbuild/protobuf/wkt";

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

/** A protobuf timestamp as a <time>-ready pair, or undefined when unset. */
export function formatTimestamp(ts: Timestamp | undefined) {
  if (!ts) return undefined;
  const date = timestampDate(ts);
  return { iso: date.toISOString(), text: dateFormat.format(date) };
}
