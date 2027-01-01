import { describe, expect, it } from "vitest";

import { shortSha, sourceUrl, trackerLabel, trackerUrl } from "./code-link-rules";

const mapping = (repository: string, prefix = "lib/", path = "lib/") => ({ prefix, repository, branch: "main", path }) as never;

describe("code link rules", () => {
  it("links a mapped frame to its line on each host", () => {
    expect(sourceUrl([mapping("https://github.com/acme/shop")], "lib/cart page.dart", 42)).toBe("https://github.com/acme/shop/blob/main/lib/cart%20page.dart#L42");
    expect(sourceUrl([mapping("https://gitlab.com/acme/shop")], "lib/a.dart", 3)).toBe("https://gitlab.com/acme/shop/-/blob/main/lib/a.dart#L3");
    expect(sourceUrl([mapping("https://bitbucket.org/acme/shop")], "lib/a.dart", 3)).toBe("https://bitbucket.org/acme/shop/src/main/lib/a.dart#lines-3");
    expect(sourceUrl([mapping("https://github.com/acme/shop", "package:shop/", "lib/")], "package:shop/a.dart", 0)).toBe("https://github.com/acme/shop/blob/main/lib/a.dart");
    expect(sourceUrl([mapping("https://github.com/acme/shop")], "dart:async/zone.dart", 9)).toBeUndefined();
  });

  it("prefills each tracker's new-issue page", () => {
    const gh = { kind: "github", url: "https://github.com/acme/shop", projectId: "", issueTypeId: "" } as never;
    expect(trackerUrl(gh, "CheckoutError", "See #8")).toBe("https://github.com/acme/shop/issues/new?title=CheckoutError&body=See+%238");
    expect(trackerUrl({ kind: "gitlab", url: "https://gitlab.com/acme/shop" } as never, "A", "B")).toBe("https://gitlab.com/acme/shop/-/issues/new?issue%5Btitle%5D=A&issue%5Bdescription%5D=B");
    expect(trackerUrl({ kind: "jira", url: "https://acme.atlassian.net", projectId: "10000", issueTypeId: "10001" } as never, "A", "B")).toBe(
      "https://acme.atlassian.net/secure/CreateIssueDetails!init.jspa?pid=10000&issuetype=10001&summary=A&description=B",
    );
    expect(trackerLabel(gh)).toBe("GitHub");
    expect(shortSha("3f9a1c0b7d2e")).toBe("3f9a1c0");
  });
});
