/** One flag of a CLI command, as the command's own help describes it. */
export type Flag = { name: string; about: string };

/** One CLI command: its anchor, its usage line, what it does and its flags. */
export type Command = { id: string; usage: string; about: string; flags: Flag[] };

const dir: Flag = { name: "--dir <path>", about: "The React Native project root. Defaults to the current folder." };
const variant: Flag = { name: "--variant <name>", about: "The build variant. Defaults to release on Android and Release on iOS." };
const platform: Flag = { name: "--platform <android|ios>", about: "Required. The platform." };

/** Every command in the current CLI build, from `internal/cli` in the PatchPilot source. */
export const commands: Command[] = [
  {
    id: "login",
    usage: "patchpilot login --api-url <url> [--token-stdin]",
    about:
      "Checks an organization API token against the customer API and saves it with the API address in your user config folder, in a file only you can read. Plain http is allowed only to loopback addresses.",
    flags: [
      { name: "--api-url <url>", about: "Required unless PATCHPILOT_API_URL is set. The customer API origin." },
      { name: "--token-stdin", about: "Read the token from standard input instead of prompting." },
    ],
  },
  { id: "logout", usage: "patchpilot logout", about: "Forgets the saved token.", flags: [] },
  {
    id: "init",
    usage: "patchpilot init --app <slug> [--dir <path>]",
    about:
      "Links the project to an app by writing patchpilot.json (app ID and slug, no secrets; commit it). Refuses Expo projects and React Native versions outside the supported line.",
    flags: [{ name: "--app <slug>", about: "Required. The app's slug, as shown in the console." }, dir],
  },
  {
    id: "doctor",
    usage: "patchpilot doctor [--dir <path>]",
    about:
      "Checks the saved credentials, that the token is accepted and has the apps:read and releases:write scopes, the project link and each platform's runtime fingerprint. Prints one line per check and exits non-zero if any fail.",
    flags: [dir],
  },
  { id: "status", usage: "patchpilot status [--dir <path>]", about: "Shows the linked app and its recent releases.", flags: [dir] },
  {
    id: "release-register",
    usage: "patchpilot release register --platform <android|ios> --version <v> --build <n> [--variant <name>] [--dir <path>]",
    about: "Registers a store build and its runtime. Registering the same runtime again is harmless.",
    flags: [
      platform,
      { name: "--version <v>", about: "Required. The store version, for example 1.4.0." },
      { name: "--build <n>", about: "Required. The store build number, for example 42." },
      variant,
      dir,
    ],
  },
  {
    id: "embed",
    usage: "patchpilot embed --platform <android|ios> --delivery-url <url> [--channel production] [--telemetry] [--variant <name>] [--dir <path>]",
    about:
      "Registers this build's runtime and writes patchpilot/<platform>/PatchPilot.embedded.json, the file the store build carries: app IDs, runtime, channel, delivery address, telemetry setting and the trust root. Run it before every store build.",
    flags: [
      platform,
      { name: "--delivery-url <url>", about: "Required. The delivery API devices call." },
      { name: "--channel <name>", about: "The channel this build follows. Defaults to production." },
      { name: "--telemetry", about: "Send update and session events. Off unless given; the app can still turn them off." },
      variant,
      dir,
    ],
  },
  {
    id: "bundle",
    usage: "patchpilot bundle --platform <android|ios> [--entry index.js] [--out <dir>] [--dir <path>]",
    about:
      "Builds an update's files with the project's own tools: React Native's bundle command in production mode, then the Hermes compiler from the project. Writes <out>/bundle/ (Hermes bytecode) and <out>/assets/.",
    flags: [
      platform,
      { name: "--entry <file>", about: "The app's JavaScript entry file. Defaults to index.js." },
      { name: "--out <dir>", about: "Output folder. Defaults to <dir>/build/patchpilot/<platform>." },
      dir,
    ],
  },
  {
    id: "keys",
    usage: "patchpilot keys generate --out <file>\npatchpilot keys show --key <file>",
    about:
      "generate makes a P‑256 signing key on this machine: the private key at <file> (mode 0600) and the public key at <file>.pub. show prints a key's ID. No command sends a private key anywhere.",
    flags: [
      { name: "--out <file>", about: "generate: where to write the new private key." },
      { name: "--key <file>", about: "show: a private or public key PEM file." },
    ],
  },
  {
    id: "root",
    usage:
      "patchpilot root create --version <n> --root-key <pub> --content-key <pub> --deployment-key <pub> [--channel <name>]... [--expires-in-days 365] [--*-threshold 1] --out <root.json> [--dir <path>]\npatchpilot root push <envelope.json> [--dir <path>]\npatchpilot root pull --out <envelope.json> [--dir <path>]",
    about:
      "create writes an unsigned root document listing your keys and roles. push uploads a signed root, which becomes the app's trust root. pull downloads the current one.",
    flags: [
      { name: "--version <n>", about: "create, required: 1 for the first root, then one more than the current root." },
      { name: "--root-key <pub>", about: "create, required, repeatable: public key of a root key." },
      { name: "--content-key <pub>", about: "create, required, repeatable: public key of a content key." },
      { name: "--deployment-key <pub>", about: "create, required, repeatable: public key of a deployment key." },
      { name: "--channel <name>", about: "create, repeatable: a channel deployment keys may sign for. Defaults to production and staging." },
      { name: "--expires-in-days <n>", about: "create: how long the root stays valid. Defaults to 365." },
      { name: "--root-threshold <n>", about: "create: root signatures required. Defaults to 1." },
      { name: "--content-threshold <n>", about: "create: content signatures required. Defaults to 1." },
      { name: "--deployment-threshold <n>", about: "create: deployment signatures required. Defaults to 1." },
      { name: "--out <file>", about: "create and pull, required: where to write the document." },
      dir,
    ],
  },
  {
    id: "sign",
    usage: "patchpilot sign --type <root|content> --key <file> --in <file> --out <file>",
    about: "Signs locally. Given an envelope instead of a payload, it adds a signature, which is how a root gets signatures from several keys.",
    flags: [
      { name: "--type <root|content>", about: "What is being signed." },
      { name: "--key <file>", about: "The private key PEM to sign with." },
      { name: "--in <file>", about: "An unsigned payload, or an envelope to add a signature to." },
      { name: "--out <file>", about: "Where to write the envelope. May equal --in to add a signature in place." },
    ],
  },
  {
    id: "update",
    usage:
      "patchpilot update create --platform <android|ios> --bundle <file> [--assets <dir>] [--key <content key>] [--variant <name>] [--dir <path>]\npatchpilot update sign <update id> --key <content key> [--dir <path>]",
    about:
      "create uploads the bundle and assets, drafts an update for the build's runtime, checks the server's draft against what it uploaded and, with --key, signs it. sign signs a draft later.",
    flags: [
      { name: "--platform <android|ios>", about: "create, required: the platform." },
      { name: "--bundle <file>", about: "create, required: the Hermes bytecode bundle." },
      { name: "--assets <dir>", about: "create: a folder of assets, uploaded with paths relative to it." },
      { name: "--key <file>", about: "The content key to sign with. Required for sign." },
      variant,
      dir,
    ],
  },
  {
    id: "deploy",
    usage:
      "patchpilot deploy create --update <id> --channel <name> --max-percent <p>\npatchpilot deploy create --track data --revision <n> [--schema <name@major>] --channel <name> --max-percent <p>\npatchpilot deploy list\npatchpilot deploy step <deployment id> (--percent <p> | --withdraw) [--key <deployment key>]\npatchpilot deploy sign <deployment id> --key <deployment key>\npatchpilot deploy pause|resume <deployment id>",
    about:
      "create requests a deployment (protected channels wait for approval in the console). list shows deployments. step prepares the next signed step and, with --key, signs and publishes it. sign signs and publishes a prepared step. pause and resume stop and restart offering the update. Each takes --dir.",
    flags: [
      { name: "--update <id>", about: "create: the signed update to deploy." },
      { name: "--track <code|data>", about: "create: code deploys an update, data deploys a data revision. Defaults to code." },
      { name: "--revision <n>", about: "create with --track data: the signed revision number to deploy." },
      { name: "--schema <name@major>", about: "create with --track data: the revision's schema, checked against the deployment." },
      { name: "--channel <name>", about: "create: the channel, for example production." },
      { name: "--max-percent <p>", about: "create: the largest rollout this deployment may reach." },
      { name: "--percent <p>", about: "step: the rollout of this step, 0.01 to 100 with at most two decimals." },
      { name: "--withdraw", about: "step: prepare a withdrawal instead of a rollout." },
      { name: "--key <file>", about: "step and sign: the deployment key to sign with. Required for sign." },
      dir,
    ],
  },
  {
    id: "data",
    usage:
      "patchpilot data schema create --file <schema.json>\npatchpilot data schema list\npatchpilot data pull --schema <name@major> --platform <android|ios> [--out data.json]\npatchpilot data push [--file data.json]\npatchpilot data sign <revision number> --key <content key> [--file data.json]\npatchpilot data resource add <file> [--type <content type>]",
    about:
      "Remote config, feature flags and resource files. schema create adds a schema major and schema list shows them. pull writes the schema's latest values, flags and resources to a file. push drafts a revision from that file. sign checks the revision against the file, signs it locally with the content key and submits it. resource add uploads a JSON, text, PNG, JPEG, WebP or SVG file and waits for its check. Each takes --dir.",
    flags: [
      { name: "--file <file>", about: "schema create, required: the schema file. push and sign: the data file. Defaults to data.json in --dir." },
      { name: "--schema <name@major>", about: "pull, required: the schema, for example main@2." },
      { name: "--platform <android|ios>", about: "pull, required: the platform." },
      { name: "--out <file>", about: "pull: where to write the data file. Defaults to data.json in --dir." },
      { name: "--key <file>", about: "sign, required: the content key to sign with." },
      { name: "--type <content type>", about: "resource add: the content type. Defaults to one read from the file extension." },
      dir,
    ],
  },
  {
    id: "store",
    usage:
      "patchpilot store upload --platform android --file app.aab --track <internal|alpha|beta|custom> [--status completed|draft] [--version 1.2.0] [--notes notes.txt]\npatchpilot store upload --platform ios --file app.ipa --version 1.2.0 --build 45 [--testflight-group <name>]\npatchpilot store promote --platform android --to production --version-code <n> [--rollout <percent>] [--priority 0-5] [--notes notes.txt]\npatchpilot store submit --platform ios --version 1.2.0 --build 45 [--phased]\npatchpilot store rollout --platform android [--track production] (--percent <n> | --pause | --resume | --complete)\npatchpilot store rollout --platform ios --version 1.2.0 (--pause | --resume | --complete)\npatchpilot store status [--platform android|ios]",
    about:
      "Store builds on Google Play and App Store Connect, with your own store key. The .aab or .ipa and the key go straight to Google or Apple; PatchPilot only records what changed. Uploads go to Play testing tracks or TestFlight; production goes through promote or submit. A production step asks PatchPilot first: when it needs a second member's approval, the command prints the request ID, its digest and expiry and exits with code 3. After someone approves it in the console, run the same command with --request <id>. The token needs store:read, and store:write to report changes. Saving a key in PatchPilot happens in the console, so store connect and store disconnect only say where. Each takes --dir.",
    flags: [
      { name: "--platform <android|ios>", about: "Required. The store: android is Google Play, ios is App Store Connect." },
      { name: "--key <file>", about: "The Play service account JSON or the App Store Connect .p8. Defaults to PATCHPILOT_PLAY_KEY_FILE or PATCHPILOT_ASC_KEY_FILE. Read only to call the store; never saved, printed or sent to PatchPilot." },
      { name: "--key-id <id>, --issuer-id <id>", about: "iOS: the App Store Connect key ID and issuer ID. Default to PATCHPILOT_ASC_KEY_ID and PATCHPILOT_ASC_ISSUER_ID." },
      { name: "--file <file>", about: "upload, required: the .aab or .ipa." },
      { name: "--track <track>", about: "upload, Android, required: a testing track. rollout: the track, production by default." },
      { name: "--version <name>, --build <n>", about: "iOS upload and submit, required: the version and build number. Android upload: the version name to record." },
      { name: "--testflight-group <name>", about: "iOS upload: add the processed build to this TestFlight group." },
      { name: "--to <track>, --version-code <n>", about: "promote, required: the target track and the version code to put on it." },
      { name: "--rollout <percent>", about: "promote: the share of users, above 0 up to 100 (the default, everyone)." },
      { name: "--priority <0-5>", about: "promote: Play's in-app update priority. Play only takes it while the release is new." },
      { name: "--phased", about: "submit: start Apple's 7-day phased release once the version is approved." },
      { name: "--percent <n> | --pause | --resume | --complete", about: "rollout: the new share (Android; 100 completes), or pause, resume or complete the rollout or phased release." },
      { name: "--request <id>", about: "promote, submit, rollout: run a production request a second member approved." },
      { name: "--dir <path>", about: "The project root, where patchpilot.json is. Defaults to the current folder." },
    ],
  },
  {
    id: "ui",
    usage: "patchpilot ui validate <screen.json>... [--catalog <n>]",
    about:
      "Checks signed UI screens offline against ui-v1: the grammar, the limits and the catalog version. Bindings and image paths are checked when a revision is drafted and again on the device. See Remote config and flags.",
    flags: [{ name: "--catalog <n>", about: "The newest catalog your store builds render. Defaults to 1." }],
  },
  {
    id: "symbols",
    usage:
      "patchpilot symbols upload --platform <android|ios> --bundle <file> --map <file> [--app-version <v>]\npatchpilot symbols upload --r8 <mapping.txt> --app-build <versionCode> [--app-version <v>]\npatchpilot symbols upload --native <file> [--native <file>...] [--dart-obfuscation-map <map.json>]\npatchpilot symbols upload --dsym <path> [--dsym <path>...]\npatchpilot symbols check --platform <android|ios> --bundle <file>",
    about:
      "Files that make monitored stack traces readable: a store build's JavaScript source map, an R8 mapping, unstripped .so files or Flutter's split debug info (with its obfuscation map), and dSYMs. Native files are turned into line tables on your machine; the binaries never leave it. Uploads need symbols:write. check exits 0 when a ready map exists for the bundle and 3 when not, and needs apps:read. Each takes --dir. See Readable stack traces.",
    flags: [
      { name: "--platform <android|ios>, --bundle <file>, --map <file>", about: "A source map for the shipped bundle, keyed by the bundle's SHA-256." },
      { name: "--r8 <file>, --app-build <versionCode>", about: "An R8 mapping for one Android build." },
      { name: "--native <file>", about: "An unstripped .so or an app.android-*.symbols file with a GNU build ID. Repeat for more." },
      { name: "--dart-obfuscation-map <file>", about: "The map from Flutter's --save-obfuscation-map, uploaded for each --native file's build ID." },
      { name: "--dsym <path>", about: "A .dSYM bundle or an unstripped Mach-O file. Repeat for more." },
      { name: "--app-version <v>", about: "The version name to record with the file." },
      dir,
    ],
  },
  {
    id: "monitor",
    usage:
      "patchpilot monitor embed --platform <android|ios> --ingest-url <url> [--channel production] [--allow-screenshot] [--allow-video] [--allow-taps] [--out <file>]\npatchpilot monitor packages --platform <android|ios> --app-version <v> --app-build <b> --lockfile <file>...\npatchpilot monitor commits --platform <android|ios> --app-version <v> --app-build <b> [--since <ref>]\npatchpilot monitor size --platform <android|ios> --app-version <v> --app-build <b> --file <app.apk|app.aab|App.ipa>",
    about:
      "App monitoring. embed writes PatchPilotMonitor.embedded.json for a build; it holds no secret. packages uploads the packages of one build from its lockfiles, commits uploads its commits from git since the previous tag (author emails are never sent), and size analyses the archive on your machine and uploads only a size summary. packages, commits and size need symbols:write. Each takes --dir. See Set up monitoring.",
    flags: [
      { name: "--ingest-url <url>", about: "embed, required: the ingest address, https (or http to loopback for local testing)." },
      { name: "--channel <name>", about: "embed: the channel this build reports. Defaults to production." },
      { name: "--allow-screenshot, --allow-video, --allow-taps", about: "embed: let this build capture screenshots, frames and replay, or taps, when the console and consent also allow it." },
      { name: "--out <file>", about: "embed: where to write the file. Defaults to patchpilot/<platform>/PatchPilotMonitor.embedded.json." },
      { name: "--app-version <v>, --app-build <b>", about: "packages, commits, size, required: the build, as the app reports it." },
      { name: "--lockfile <file>", about: "packages, required: pubspec.lock, package-lock.json, yarn.lock or Podfile.lock. Repeat for more." },
      { name: "--since <ref>", about: "commits: the commit or tag to start after, instead of the previous tag." },
      { name: "--file <file>", about: "size, required: the .apk, .aab or .ipa." },
      dir,
    ],
  },
  {
    id: "mcp",
    usage: "patchpilot mcp [--console-url <url>]",
    about:
      "Runs an MCP server on standard input and output for AI agents such as Claude Code and Codex, with the saved token. It offers read tools and two drafts (validate an update, request a deployment) and only those the token's scopes allow. It has no tool that signs, publishes or approves. See AI agents and MCP.",
    flags: [{ name: "--console-url <url>", about: "The console origin, so results can link to it. Defaults to PATCHPILOT_CONSOLE_URL." }],
  },
  {
    id: "version",
    usage: "patchpilot version",
    about: "Prints the CLI version, the fingerprint schema and the supported React Native line.",
    flags: [],
  },
];
