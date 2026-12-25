import { configure } from "@testing-library/react";

// findBy*/waitFor give up after 1 s by default. Under parallel turbo load a screen's mount, two fake RPCs and one
// ByRole query (hundreds of ms on a Radix-heavy DOM) took up to 1.9 s, so the deadline, not the screen, failed tests.
configure({ asyncUtilTimeout: 5000 });
