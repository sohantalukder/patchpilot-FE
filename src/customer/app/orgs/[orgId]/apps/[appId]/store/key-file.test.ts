import { Platform } from "@patchpilot/api/customer";
import { describe, expect, it } from "vitest";

import { keyFileError } from "./key-file";

const bytes = (s: string) => new TextEncoder().encode(s);

describe("keyFileError", () => {
  it("asks for a file", () => {
    expect(keyFileError(Platform.ANDROID, undefined, undefined)).toBe("Choose the service account's JSON key file.");
    expect(keyFileError(Platform.IOS, undefined, undefined)).toBe("Choose the .p8 file.");
  });

  it("accepts a service account JSON and refuses other JSON without quoting it", () => {
    expect(keyFileError(Platform.ANDROID, "k.json", bytes('{"type":"service_account","private_key":"x"}'))).toBeUndefined();
    const err = keyFileError(Platform.ANDROID, "k.json", bytes('{"type":"authorized_user","secret":"hunter2"}'));
    expect(err).toMatch(/isn't a service account key/);
    expect(err).not.toContain("hunter2");
    expect(keyFileError(Platform.ANDROID, "k.json", bytes("not json"))).toMatch(/isn't a service account key/);
  });

  it("accepts a PKCS#8 .p8 and refuses oversized files", () => {
    expect(keyFileError(Platform.IOS, "AuthKey.p8", bytes("-----BEGIN PRIVATE KEY-----\nabc\n-----END PRIVATE KEY-----\n"))).toBeUndefined();
    expect(keyFileError(Platform.IOS, "AuthKey.p8", bytes("hello"))).toMatch(/isn't a .p8 key/);
    expect(keyFileError(Platform.IOS, "big.p8", new Uint8Array(9000))).toMatch(/under 8 KB/);
  });
});
