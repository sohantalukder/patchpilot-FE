import { useId, type InputHTMLAttributes, type Ref } from "react";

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
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      <input
        ref={ref}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={note ? `${id}-note` : undefined}
        className="mt-2 block min-h-11 w-full max-w-md rounded-md border border-border bg-background px-3 text-base aria-invalid:border-destructive"
        {...input}
      />
      {note ? (
        <p id={`${id}-note`} className={`mt-2 text-sm ${error ? "text-destructive" : "text-muted-foreground"}`}>
          {note}
        </p>
      ) : null}
    </div>
  );
}
