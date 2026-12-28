/** A short summary at the top of a docs page: three to five facts the page explains in full. */
export function AtAGlance({ items }: { items: string[] }) {
  return (
    <aside aria-labelledby="at-a-glance" className="mt-6 mb-10 rounded-xl border p-4 text-sm leading-6 sm:p-5">
      <p id="at-a-glance" className="font-medium text-foreground">
        At a glance
      </p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground marker:text-muted-foreground">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </aside>
  );
}
