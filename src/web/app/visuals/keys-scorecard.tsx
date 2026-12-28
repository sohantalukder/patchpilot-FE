import { keyCards } from "../compare/competitors";
import { LevelMark } from "./level-mark";

const link = "font-medium text-brand-text underline decoration-brand-text/40 underline-offset-4 hover:decoration-brand-text";

/** One card per tool answering who can sign what reaches your users' devices. PatchPilot's card is outlined. */
export function KeysScorecard() {
  return (
    <figure aria-labelledby="keys-scorecard-title">
      <figcaption id="keys-scorecard-title" className="text-xl font-semibold tracking-tight">
        Who can publish to your users&apos; devices?
      </figcaption>
      <ul className="mt-6 grid list-none! gap-4 pl-0! sm:grid-cols-2 lg:grid-cols-4 [&>li]:mt-0!">
        {keyCards.map((c) => (
          <li key={c.name} className={`flex flex-col rounded-xl bg-card p-5 shadow-xs ${c.name === "PatchPilot" ? "border-2 border-info" : "border"}`}>
            <h3 className="font-semibold">{c.name}</h3>
            <p className="mt-3 text-sm">
              <LevelMark level={c.level} />
            </p>
            <p className="mt-2 leading-6 font-medium text-pretty">{c.answer}</p>
            <p className="mt-2 text-sm leading-6 text-pretty text-muted-foreground">{c.detail}</p>
            <p className="mt-auto pt-4 text-sm">
              {c.sources.map((s) => (
                <a key={s.href} href={s.href} className={`${link} block`}>
                  {s.label}
                </a>
              ))}
            </p>
          </li>
        ))}
      </ul>
    </figure>
  );
}
