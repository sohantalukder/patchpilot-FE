export default function HomePage() {
  return (
    <main id="main" className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center px-4 py-16 sm:px-6">
      <p className="font-heading text-sm font-semibold uppercase tracking-wider text-muted-foreground">PatchPilot</p>
      <h1 className="mt-3 font-heading text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
        Signed over-the-air updates for bare React Native apps.
      </h1>
      <p className="mt-6 max-w-prose text-lg leading-8 text-muted-foreground">
        Updates are signed by you, rolled out in stages, and fall back to the version from the app store when something goes wrong.
        PatchPilot is in development and not available yet.
      </p>
    </main>
  );
}
