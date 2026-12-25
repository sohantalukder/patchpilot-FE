"use client";

import { CheckCircle2Icon, XIcon } from "lucide-react";
import { Toast as ToastPrimitive } from "radix-ui";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

type Item = { id: number; message: string };

const ToastContext = createContext<(message: string) => void>(() => {});

/** Shows a short confirmation in the corner, announced politely to screen readers (Radix Toast). */
export function useToast() {
  return useContext(ToastContext);
}

/** Holds the app's toasts; mount once around the app. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Item[]>([]);
  const show = useCallback((message: string) => setItems((list) => [...list, { id: Date.now() + Math.random(), message }]), []);
  const drop = (id: number) => setItems((list) => list.filter((t) => t.id !== id));

  return (
    <ToastContext.Provider value={show}>
      <ToastPrimitive.Provider duration={5000} swipeDirection="right">
        {children}
        {items.map((t) => (
          <ToastPrimitive.Root
            key={t.id}
            onOpenChange={(open) => !open && drop(t.id)}
            className="flex items-center gap-3 rounded-md border border-border bg-popover px-4 py-3 text-sm text-popover-foreground shadow-md data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom-2 data-[swipe=move]:translate-x-(--radix-toast-swipe-move-x) motion-reduce:animate-none"
          >
            <CheckCircle2Icon aria-hidden className="size-4 shrink-0 text-foreground" />
            <ToastPrimitive.Title className="flex-1 font-medium">{t.message}</ToastPrimitive.Title>
            <ToastPrimitive.Close aria-label="Dismiss" className="-m-1 rounded-sm p-1 text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
              <XIcon aria-hidden className="size-4" />
            </ToastPrimitive.Close>
          </ToastPrimitive.Root>
        ))}
        <ToastPrimitive.Viewport className="fixed right-0 bottom-0 z-50 flex w-full max-w-sm flex-col gap-2 p-4 outline-none" />
      </ToastPrimitive.Provider>
    </ToastContext.Provider>
  );
}
