"use client"

import { Dialog as DialogPrimitive } from "radix-ui"

/** Radix dialog parts (focus trap, Escape, portal, labelled content) for overlays such as the command palette. */
export const Dialog = DialogPrimitive.Root
export const DialogTrigger = DialogPrimitive.Trigger
export const DialogPortal = DialogPrimitive.Portal
export const DialogOverlay = DialogPrimitive.Overlay
export const DialogContent = DialogPrimitive.Content
export const DialogTitle = DialogPrimitive.Title
export const DialogDescription = DialogPrimitive.Description
