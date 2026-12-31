/**
 * Text a device sent (error types and messages, frames, steps, tags, log lines): rendered as plain text in its own
 * bidirectional run, so markup stays literal and control characters can't reorder the text around it. Never pass it
 * to an href or dangerouslySetInnerHTML.
 */
export function DeviceText({ children, className }: { children: string; className?: string }) {
  return (
    <bdi dir="auto" className={`[unicode-bidi:isolate] ${className ?? ""}`}>
      {children}
    </bdi>
  );
}
