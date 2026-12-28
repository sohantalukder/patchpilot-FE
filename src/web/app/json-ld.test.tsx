import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { JsonLd } from "./json-ld";

describe("JsonLd", () => {
  afterEach(cleanup);

  it("writes parseable JSON that cannot close its script tag", () => {
    const { container } = render(<JsonLd data={{ name: "</script><b>x</b>" }} />);
    const script = container.querySelector('script[type="application/ld+json"]');
    expect(script?.innerHTML).not.toContain("</script>");
    expect(JSON.parse(script?.textContent ?? "")).toEqual({ name: "</script><b>x</b>" });
  });
});
