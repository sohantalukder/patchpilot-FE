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
      "generate makes a P-256 signing key on this machine: the private key at <file> (mode 0600) and the public key at <file>.pub. show prints a key's ID. No command sends a private key anywhere.",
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
    id: "version",
    usage: "patchpilot version",
    about: "Prints the CLI version, the fingerprint schema and the supported React Native line.",
    flags: [],
  },
];
