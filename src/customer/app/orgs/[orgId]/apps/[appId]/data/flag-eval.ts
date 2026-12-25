/** A flag as the data protocol writes it (data-protocol-v1.md, Flags). */
export type Condition = { field: string; op: string; name?: string; value?: string; values?: string[] };
export type Rule = { conditions: Condition[]; variant?: string; split?: { variant: string; basisPoints: number }[] };
export type Flag = { key: string; variants: Record<string, unknown>; default: string; seed: string; rules: Rule[] };

/** What a device knows about itself when it evaluates a flag. Attributes never leave the device. */
export type FlagContext = {
  appId: string;
  platform: string;
  channel: string;
  appVersion: string;
  installationId: string;
  attributes: Record<string, string>;
};

/** The served variant, the index of the rule that decided (none: the default) and, for a split, the bucket. */
export type Evaluation = { variant: string; rule?: number; bucket?: number };

const versionPattern = /^(0|[1-9][0-9]{0,8})(\.(0|[1-9][0-9]{0,8})){0,2}$/;

function version(text: string): number[] | undefined {
  if (!versionPattern.test(text)) return undefined;
  const parts = text.split(".").map(Number);
  while (parts.length < 3) parts.push(0);
  return parts;
}

function compareVersions(a: number[], b: number[]): number {
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i]! - b[i]!;
  return 0;
}

function matches(c: Condition, ctx: FlagContext): boolean {
  if (c.field === "appVersion") {
    const have = version(ctx.appVersion);
    const want = version(c.value ?? "");
    if (!have || !want) return false;
    const order = compareVersions(have, want);
    return c.op === "gte" ? order >= 0 : c.op === "lt" && order < 0;
  }
  let have: string | undefined;
  if (c.field === "platform") have = ctx.platform;
  else if (c.field === "channel") have = ctx.channel;
  else if (c.field === "attribute" && c.name !== undefined && Object.hasOwn(ctx.attributes, c.name)) have = ctx.attributes[c.name];
  if (have === undefined) return false;
  return c.op === "eq" ? have === c.value : c.op === "in" && (c.values ?? []).includes(have);
}

function lp(text: string): Uint8Array {
  const bytes = new TextEncoder().encode(text);
  const out = new Uint8Array(4 + bytes.length);
  new DataView(out.buffer).setUint32(0, bytes.length);
  out.set(bytes, 4);
  return out;
}

/** The split bucket, 0 to 9999: uint64_be(SHA-256(lp(appId) || lp("flag:" + key) || lp(seed) || lp(installationId))[0:8]) mod 10000. */
export async function flagBucket(appId: string, key: string, seed: string, installationId: string): Promise<number> {
  const parts = [lp(appId), lp(`flag:${key}`), lp(seed), lp(installationId)];
  const input = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    input.set(p, at);
    at += p.length;
  }
  const digest = await crypto.subtle.digest("SHA-256", input);
  return Number(new DataView(digest).getBigUint64(0) % 10000n);
}

/** Serves a variant the way a device does: the first rule whose conditions all match decides, else the default. */
export async function evaluate(flag: Flag, ctx: FlagContext): Promise<Evaluation> {
  for (const [i, rule] of flag.rules.entries()) {
    if (!rule.conditions.every((c) => matches(c, ctx))) continue;
    if (rule.variant !== undefined) return { variant: rule.variant, rule: i };
    const bucket = await flagBucket(ctx.appId, flag.key, flag.seed, ctx.installationId);
    let total = 0;
    for (const s of rule.split ?? []) {
      total += s.basisPoints;
      if (total > bucket) return { variant: s.variant, rule: i, bucket };
    }
  }
  return { variant: flag.default };
}
