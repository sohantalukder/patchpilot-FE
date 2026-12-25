import { useId, type InputHTMLAttributes, type Ref } from "react";

import { Input } from "../components/input";
import { Label } from "../components/label";

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: string;
  /** Shown instead of the hint and announced with the field. */
  error?: string;
  ref?: Ref<HTMLInputElement>;
};

/** Labelled text input whose hint or error is tied to it with aria-describedby. */
export function TextField({ label, hint, error, ref, className = "", ...input }: Props) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div className={className}>
      <Label htmlFor={id}>{label}</Label>
      <Input
        ref={ref}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={note ? `${id}-note` : undefined}
        className="mt-2 h-9 max-w-md"
        {...input}
      />
      {note ? (
        <p id={`${id}-note`} className={`mt-1.5 text-sm ${error ? "text-destructive" : "text-muted-foreground"}`}>
          {note}
        </p>
      ) : null}
    </div>
  );
}
