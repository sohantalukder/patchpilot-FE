import { checkedOn, type Source } from "./competitors";

/** The date the facts were checked and the vendor pages they came from. */
export function CheckedNote({ sources }: { sources?: Source[] }) {
  return (
    <div className="mt-4 text-sm leading-6 text-muted-foreground">
      <p>Checked {checkedOn}. Vendors change often; follow the links.</p>
      {sources && (
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
          {sources.map((s) => (
            <li key={s.href}>
              <a href={s.href} className="font-medium text-brand-text underline decoration-brand-text/40 underline-offset-4 hover:decoration-brand-text">
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
