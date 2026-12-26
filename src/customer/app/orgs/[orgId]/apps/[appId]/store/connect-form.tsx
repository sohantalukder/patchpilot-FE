"use client";

import { Platform } from "@patchpilot/api/customer";
import { rpcCode } from "@patchpilot/api/errors";
import { buttonClass } from "@patchpilot/ui/buttons";
import { TextField } from "@patchpilot/ui/text-field";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef, useState, type FormEvent } from "react";

import { actionErrorMessage } from "../../../../../action-error";
import { api } from "../../../../../api";
import { useEndSessionOnUnauthenticated } from "../../../../../session";
import { orgKeys } from "../../../queries";
import { keyFileError } from "./key-file";

type Props = { orgId: string; appId: string; platform: Platform; onDone: () => void; onCancel?: () => void };

/**
 * Saves a store key. It is write-only: the file's bytes live only in this form until the API takes them, then the
 * form closes and the page shows the hint the API sends back. Nothing is cached or rendered from the key.
 */
export function ConnectForm({ orgId, appId, platform, onDone, onCancel }: Props) {
  const ios = platform === Platform.IOS;
  const client = useQueryClient();
  const fileInput = useRef<HTMLInputElement>(null);
  const [fileProblem, setFileProblem] = useState<string>();
  const [keyId, setKeyId] = useState("");
  const [issuerId, setIssuerId] = useState("");
  const [idProblems, setIdProblems] = useState<{ keyId?: string; issuerId?: string }>({});
  const connect = useMutation({
    mutationFn: (key: Uint8Array) =>
      api.store.connectStore({
        organizationId: orgId,
        appId,
        platform,
        key: ios ? { case: "appStore", value: { keyId: keyId.trim(), issuerId: issuerId.trim(), p8: key } } : { case: "play", value: { serviceAccountJson: key } },
      }),
    gcTime: 0,
  });
  useEndSessionOnUnauthenticated(connect.error);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const file = fileInput.current?.files?.[0];
    const bytes = file ? new Uint8Array(await file.arrayBuffer()) : undefined;
    const problem = keyFileError(platform, file?.name, bytes);
    const ids = ios ? { keyId: keyId.trim() ? undefined : "Enter the key ID.", issuerId: issuerId.trim() ? undefined : "Enter the issuer ID." } : {};
    setFileProblem(problem);
    setIdProblems(ids);
    if (problem || ids.keyId || ids.issuerId || !bytes) return;
    try {
      await connect.mutateAsync(bytes);
      connect.reset();
      if (fileInput.current) fileInput.current.value = "";
      void client.invalidateQueries({ queryKey: orgKeys.storeConnections(orgId, appId) });
      onDone();
    } catch {
      // The error shows below the form.
    } finally {
      bytes.fill(0);
    }
  }

  const off = rpcCode(connect.error) === "failed_precondition";
  return (
    <form onSubmit={submit} noValidate aria-label={`Connect ${ios ? "App Store Connect" : "Google Play"}`} className="space-y-4">
      <TextField
        ref={fileInput}
        label={ios ? "API key (.p8)" : "Service account key (.json)"}
        name={ios ? "asc-key" : "play-key"}
        type="file"
        accept={ios ? ".p8" : ".json,application/json"}
        hint={ios ? "A team key from App Store Connect, Users and Access, Integrations." : "The JSON key of a service account invited to this app in Play Console."}
        error={fileProblem}
        onChange={() => setFileProblem(undefined)}
        className="w-full max-w-md"
      />
      {ios ? (
        <div className="grid max-w-md gap-4 sm:grid-cols-2">
          <TextField label="Key ID" name="asc-key-id" autoComplete="off" spellCheck={false} value={keyId} onChange={(e) => setKeyId(e.target.value)} error={idProblems.keyId} />
          <TextField label="Issuer ID" name="asc-issuer-id" autoComplete="off" spellCheck={false} value={issuerId} onChange={(e) => setIssuerId(e.target.value)} error={idProblems.issuerId} />
        </div>
      ) : null}
      <p className="max-w-prose text-xs text-muted-foreground">
        PatchPilot seals the key and never shows it again; you&apos;ll see only {ios ? "the key ID and issuer" : "the service account email"}.
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={connect.isPending} className={buttonClass.primary}>
          {connect.isPending ? "Saving key…" : "Save key"}
        </button>
        {onCancel ? (
          <button type="button" disabled={connect.isPending} onClick={onCancel} className={buttonClass.secondary}>
            Cancel
          </button>
        ) : null}
      </div>
      {connect.isError ? (
        <p role="alert" className="text-sm text-destructive">
          {off
            ? "Saving store keys is off on this server. Use the CLI with your own key."
            : actionErrorMessage(connect.error, { permission_denied: "Only owners and admins save store keys." })}
        </p>
      ) : null}
    </form>
  );
}
