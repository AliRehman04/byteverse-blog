import nextEnv from "@next/env";
import { neon } from "@neondatabase/serverless";

const { loadEnvConfig } = nextEnv;
loadEnvConfig(process.cwd());

const sql = neon(process.env.DATABASE_URL);

// ── PUBLISH SWITCH ──────────────────────────────────────────────────
// Post is seeded as a DRAFT. Flip to true and re-run when ready to go live.
const PUBLISH = true;

const post = {
  day: "2026-12-22",
  category: "coding",
  title: "npm ERESOLVE: How to Fix Unable to Resolve Dependency Tree",
  slug: "npm-eresolve-unable-to-resolve-dependency-tree",
  excerpt:
    "Fix npm ERESOLVE errors by reading the actual conflict in the error output, finding which two packages disagree on a peer dependency, and aligning versions instead of defaulting to --force or --legacy-peer-deps.",
  metaTitle: "npm ERESOLVE: Fix Unable to Resolve Dependency Tree",
  metaDescription:
    "Fix npm ERESOLVE errors by finding peer dependency conflicts, aligning package versions, and resolving npm install issues without risky workarounds.",
  keywords:
    "npm ERESOLVE unable to resolve dependency tree, npm ERESOLVE error, fix npm ERESOLVE, npm peer dependency conflict, npm install ERESOLVE, npm legacy-peer-deps, npm force vs legacy-peer-deps, fix peer dependencies npm, React peer dependency conflict, npm dependency resolution, npm ci ERESOLVE error",
  summary:
    "ERESOLVE means npm found two conflicting version requirements for the same package — usually your project's version and a plugin's peerDependencies range — and refused to guess which one to honor.|--legacy-peer-deps and --force get an install unblocked; neither makes the underlying package versions actually compatible, and npm's own docs recommend against relying on either.|A lockfile built locally with --legacy-peer-deps will make npm ci fail in CI unless the same setting is committed in a project-level .npmrc.",
  coverImage: null,
  content: `You run \`npm install\`, and instead of a package list, npm prints a wall of red text ending in \`ERESOLVE unable to resolve dependency tree\`. The install stops. Nothing gets written to \`node_modules\`. The error message suggests \`--force\` or \`--legacy-peer-deps\`, and it's tempting to paste one of those in and move on — but both flags tell npm to install a combination of packages it has already determined is broken.

This guide explains what ERESOLVE actually means, how to read the specific conflict in your error output, how to find and fix the real incompatibility, and when \`--legacy-peer-deps\` or \`--force\` are genuinely the right call instead of a shortcut that ships a silently broken \`node_modules\`.

## Quick Fix: What to Check First

Before changing any flags, run these three commands and read their output — they tell you more than the error message alone:

\`\`\`bash
npm --version
npm ls react react-dom          # swap in whatever package the error names
npm view <conflicting-package> peerDependencies
\`\`\`

If the conflict is between two versions of the same package (commonly \`react\` and a plugin that hasn't caught up), the fix is almost always to align versions — not to bypass the check. Keep reading if \`npm ls\` shows two different required versions, or if you don't yet know which package is causing the conflict.

## What Does npm ERESOLVE Mean?

Starting with npm 7 (the version shipped with Node.js 15 and later), npm resolves \`peerDependencies\` strictly by default. In npm 3 through 6, a peer dependency conflict only produced a warning, and installation continued anyway, with the conflicting resolution left for the developer to sort out at runtime. npm 7 changed this: it tries to build one dependency tree where every package's stated peer requirements are actually satisfied, and if it can't, it stops rather than install a tree it knows is inconsistent.

\`ERESOLVE\` is the error code for that specific failure: npm found two or more requirements for the same package that can't both be true at once, and it has no safe way to pick one over the other. "Unable to resolve dependency tree" is npm saying, in plain words, that no single version of the conflicting package satisfies every package that depends on it.

A realistic example:

\`\`\`
npm ERR! code ERESOLVE
npm ERR! ERESOLVE unable to resolve dependency tree
npm ERR!
npm ERR! While resolving: my-app@1.0.0
npm ERR! Found: react@18.2.0
npm ERR! node_modules/react
npm ERR!   react@"^18.2.0" from the root project
npm ERR!
npm ERR! Could not resolve dependency:
npm ERR! peer react@"^16.8.0 || ^17.0.0" from some-old-chart-lib@2.4.1
npm ERR! node_modules/some-old-chart-lib
npm ERR!   some-old-chart-lib@"^2.4.1" from the root project
npm ERR!
npm ERR! Fix the upstream dependency conflict, or retry
npm ERR! this command with --force or --legacy-peer-deps
npm ERR! to accept an incorrect (and potentially broken) dependency resolution.
\`\`\`

Your project asked for React 18. A charting library in your dependency list declares, in its own \`package.json\`, that it only works with React 16 or 17. npm cannot install a single \`react\` that is simultaneously \`^18.2.0\` and \`^16.8.0 || ^17.0.0\`, so it stops and reports both conflicting requirements rather than silently picking one.

## What Is a Peer Dependency, and Why Does It Cause This?

\`package.json\` has four dependency fields, and they mean different things to npm's resolver:

| Field | Purpose |
|---|---|
| \`dependencies\` | Packages the project needs at runtime; npm installs these automatically |
| \`devDependencies\` | Packages needed only for development or the build, not runtime |
| \`peerDependencies\` | A statement that this package expects a specific version range of another package to already be present — most often the framework it plugs into |
| \`optionalDependencies\` | Dependencies npm will try to install but won't fail the install over if they can't be |

A peer dependency is a compatibility declaration, not an installation request. A React chart library doesn't bundle its own copy of React — it declares \`"peerDependencies": { "react": "^16.8.0 || ^17.0.0" }\` to say "install me alongside one of these React versions." Since npm 7, npm auto-installs a package's peer dependencies into the tree when it can, and — critically — checks whether the version already present (or requested elsewhere) actually satisfies that range. When your root project requires React 18 and a plugin's peer range tops out at 17, that check fails, and you get \`ERESOLVE\`.

This is also where **direct** versus **transitive** dependencies matter. A direct dependency is one your own \`package.json\` lists. A transitive dependency is one pulled in because something *you* depend on, depends on it. The package with the outdated peer requirement is often several layers deep — you may never have installed it yourself, and the error's \`node_modules/<package>\` path is how you find out it's there at all.

## How to Read the ERESOLVE Error Message

Breaking down the example above line by line:

- **\`While resolving: my-app@1.0.0\`** — npm is building the tree for your project.
- **\`Found: react@18.2.0\`** — this is the version npm currently has settled on, and where it came from (\`from the root project\`).
- **\`Could not resolve dependency:\`** followed by **\`peer react@"^16.8.0 || ^17.0.0" from some-old-chart-lib@2.4.1\`** — this is the conflicting requirement: a *peer* requirement, from a specific package, for a version range that the found version doesn't satisfy.
- **\`node_modules/some-old-chart-lib\`** — where that package sits in the tree, useful when the conflict comes from something transitive rather than something in your own \`package.json\`.
- **The final suggestion** — npm telling you its two bypass options exist, not that either is advisable.

The two packages disagreeing, in this example, are \`react\` (what your project wants) and \`some-old-chart-lib\` (what it's bundled with wants from React). Every ERESOLVE error reduces to this same shape: one "Found" version, and one or more "Could not resolve" requirements that conflict with it.

## How to Find the Conflicting Packages

Three commands do almost all of the diagnostic work, and none of them change anything:

\`\`\`bash
node --version
npm --version
npm config list
\`\`\`

Confirms your environment — useful because npm's peer-resolution strictness, and some flag behavior, changed between major npm versions; knowing which one you're running avoids debugging the wrong thing.

\`\`\`bash
npm ls react
npm ls react react-dom
\`\`\`

[\`npm ls\`](https://docs.npmjs.com/cli/v10/commands/npm-ls) prints the installed dependency tree and flags invalid or conflicting entries. Passing a package name filters the tree to show every place that package appears and what required it — exactly what you need when the error names a package you didn't install directly.

\`\`\`bash
npm explain some-old-chart-lib
\`\`\`

[\`npm explain\`](https://docs.npmjs.com/cli/v10/commands/npm-explain) (added in npm 7) answers "why is this package in my tree at all," printing the chain of dependencies that pulled it in. This is the fastest way to find a transitive conflict's origin.

\`\`\`bash
npm view some-old-chart-lib peerDependencies
npm view some-old-chart-lib versions
\`\`\`

[\`npm view\`](https://docs.npmjs.com/cli/v10/commands/npm-view) reads the npm registry directly, without installing anything. \`peerDependencies\` shows what the currently-installed version expects; \`versions\` lists every published version, so you can check whether a newer release raised its supported range.

Run these in the order above. The exact packages named will depend entirely on your project — the goal is to end up with two concrete facts: which version is installed (or requested) for the conflicting package, and which specific package's peer range rejects it.

## How to Fix npm ERESOLVE Without Breaking Your Project

Work through these in order; each one is safer than the next, and most conflicts resolve at step one or two.

### Fix 1: Align incompatible package versions

If your project requires React 18 and \`npm view some-old-chart-lib peerDependencies\` shows it only accepts 16–17, check whether a compatible combination exists: either downgrade the chart library to the last version that genuinely supports your React version, or confirm from the registry that a newer release of the library raised its peer range to include 18.

### Fix 2: Upgrade the incompatible plugin

\`\`\`bash
npm view some-old-chart-lib peerDependencies --json
\`\`\`

If a newer major version lists \`react\` in a range that includes your installed version, upgrade just that package: \`npm install some-old-chart-lib@latest\`. Read its changelog first — a major version bump on the plugin can carry its own breaking changes unrelated to the peer fix.

### Fix 3: Install a version of the plugin that matches your framework version

Sometimes the latest release has dropped support for your framework version rather than added it (common after a library moves on from an older React release). In that case, \`npm view some-old-chart-lib versions\` lets you find the last version whose peer range still covers what you have, and install that specific version pin instead of \`latest\`.

### Fix 4: Remove or replace an incompatible dependency

If a package hasn't published a release in years and its peer range was never updated, check whether it's actually still needed, and whether an actively maintained alternative covers the same functionality. This is a real fix, not a workaround — it removes the source of the conflict rather than suppressing the check.

### Fix 5: Use \`overrides\` carefully

npm's [\`overrides\`](https://docs.npmjs.com/cli/v10/configuring-npm/package-json#overrides) field in \`package.json\` forces a specific version of a nested dependency, regardless of what the parent package requested:

\`\`\`json
{
  "overrides": {
    "some-old-chart-lib": {
      "react": "$react"
    }
  }
}
\`\`\`

This tells npm to let \`some-old-chart-lib\` resolve its internal \`react\` dependency to whatever version your root project already uses (the \`$react\` syntax references your own top-level dependency version). Overrides make npm stop reporting the conflict — they do not make the underlying code compatible. If the plugin genuinely relies on a React 16 API that was removed in 18, forcing the version number only hides the mismatch until it fails at runtime instead of install time.

### Fix 6: Resolve lockfile issues

\`package.json\`, \`package-lock.json\` and \`node_modules\` need to agree, and npm checks this differently depending on the command:

- \`npm install\` can update \`package-lock.json\` to reflect new resolutions.
- [\`npm ci\`](https://docs.npmjs.com/cli/v10/commands/npm-ci) requires an existing, matching \`package-lock.json\`; if it's out of sync with \`package.json\`, \`npm ci\` exits with an error instead of trying to fix it.

Don't reach for deleting \`package-lock.json\` as a first step — it discards a working, tested resolution and can reintroduce a conflict that the lockfile had already pinned around. Regenerate it only after you've actually changed a version to fix the real conflict, so the new lockfile reflects a resolution you understand.

## npm \`--legacy-peer-deps\` vs \`--force\`

Both flags make npm proceed anyway. They are not interchangeable, and neither is a fix for the underlying incompatibility.

| Option | What it does | Risk | Appropriate use |
|---|---|---|---|
| \`--legacy-peer-deps\` | Ignores \`peerDependencies\` entirely when building the tree, matching npm 3–6 behavior | Installs regardless of whether the peer requirement is actually satisfied; doesn't check compatibility, just stops checking | Short-term unblock while you work out the real fix, or for an old project whose dependency graph was always built this way and is known to work |
| \`--force\` | Removes multiple safety checks at once — conflicting peer dependencies, \`engines\` mismatches, and more, per [npm's own documentation](https://docs.npmjs.com/cli/v10/using-npm/config#force) | Can bypass checks unrelated to peer dependencies too (Node engine version, among others), producing an install npm would normally refuse for several different reasons | Narrow, deliberate cases where you've confirmed the broader mismatch is harmless — not a default troubleshooting step |

npm's own documentation is blunt about \`--force\`: "If you don't have a clear idea of what you want to do, it is strongly recommended that you do not use this option." \`--legacy-peer-deps\` is narrower but comes with the same caveat from npm directly: it "will not enforce the peerDependencies contract that meta-dependencies may rely on."

\`\`\`bash
npm install --legacy-peer-deps   # skip peer-dependency checking only
npm install --force              # skip peer-dependency checking and other protections
\`\`\`

Neither command proves your application still works — they only get past the install step. Treat a successful install with either flag as "unblocked," not "fixed," and verify the application still runs correctly afterward.

## How to Fix React Peer Dependency Conflicts

The React and React DOM pairing is the most common source of this error, because the two packages are meant to be upgraded together and many React plugins pin a peer range tightly to specific major versions.

\`\`\`
npm ERR! Found: react-dom@18.2.0
npm ERR! node_modules/react-dom
npm ERR!   react-dom@"^18.2.0" from the root project
npm ERR!
npm ERR! Could not resolve dependency:
npm ERR! peer react-dom@"^17.0.0" from some-ui-kit@3.1.0
\`\`\`

Check both ends: \`npm view react-dom versions\` to confirm your intended version actually exists and matches your \`react\` version (React and React DOM should always be the same major and, ideally, the same exact version), and \`npm view some-ui-kit peerDependencies\` to see what the UI kit actually supports — this comes up often after following a guide like [React 19 best practices](/blog/react-19-best-practices-2026-faster-apps), where a plugin hasn't published a release supporting the new major version yet. If the UI kit's latest release already lists React 18, upgrading it (Fix 2) resolves the conflict without touching anything else. If it doesn't, you're choosing between downgrading React, replacing the UI kit, or using \`overrides\` once you've confirmed the kit doesn't rely on removed React internals.

## Fix npm ERESOLVE in Next.js and Other JavaScript Projects

The same diagnostic steps apply regardless of framework — only the specific packages change:

- **Next.js upgrades:** a major Next.js version bump sometimes arrives before a UI or data library has published a release with a matching peer range. Check the library's own changelog or issue tracker for a compatibility note before assuming your install is simply broken.
- **ESLint plugin conflicts:** ESLint 9's flat config and major version bump broke peer ranges in plugins that hadn't updated yet; \`npm view <eslint-plugin> peerDependencies\` shows whether a plugin has caught up to your installed ESLint version.
- **TypeScript-related conflicts:** some type-checking or linting plugins pin a \`typescript\` peer range tightly; the same \`npm view\` check applies before you downgrade TypeScript to match an older plugin. If you're new to the language, [TypeScript for beginners](/blog/typescript-for-beginners-2026-complete-guide) covers the setup this error usually interrupts.
- **Monorepo conflicts:** in a workspace, the same package can be required at different versions by different workspace packages. \`npm ls <package>\` inside the specific workspace that's failing narrows down which package's requirement is the one in conflict, rather than treating the whole monorepo as one error.

## How to Fix ERESOLVE in npm ci and CI/CD

A workaround applied locally doesn't automatically carry over to CI, and this is one of the more common sources of "it works on my machine" npm failures.

\`npm ci\` is built for automated environments specifically because it enforces reproducibility: it requires an existing \`package-lock.json\` that matches \`package.json\` exactly, deletes \`node_modules\` before installing, and — per npm's own documentation — "will never write to \`package.json\` or any of the package-locks: installs are essentially frozen." It will not silently resolve a conflict the way \`npm install\` might.

If your \`package-lock.json\` was generated locally using \`--legacy-peer-deps\`, that lockfile reflects a tree built under relaxed peer checking — and npm's own install documentation is explicit that running plain \`npm ci\` against it without the same flag is likely to fail. The documented fix is to make the setting part of the project rather than a flag you remember to type:

\`\`\`bash
npm config set legacy-peer-deps=true --location=project
\`\`\`

This writes the setting into the project's own \`.npmrc\` file. Commit that file, and both local installs and \`npm ci\` in CI will apply the same resolution behavior consistently, instead of CI failing on a lockfile that was only ever installed locally with a flag.

## How to Verify That the Dependency Conflict Is Fixed

Getting past \`npm install\` is not the finish line. Run, in order:

\`\`\`bash
npm ls                 # confirm no invalid or conflicting entries remain
npm install             # confirm a clean install with no ERESOLVE
npm run build           # if your project has a build step
npm test                # if your project has a test suite
\`\`\`

Check specifically:

- \`npm ls\` reports no \`invalid\` or \`peer dep missing\` warnings for the package you just touched.
- \`package-lock.json\` only changed in the way you expect — review the diff rather than assuming it's fine.
- The build step completes, not just the install.
- Existing tests still pass.

A clean install does not, by itself, prove runtime compatibility — it confirms npm found one consistent set of versions, not that the specific functions your code calls still behave the same way in the resolved versions. Smoke-test the actual feature that depends on the package you changed before calling it done.

If \`npm install\` instead fails or hangs with no ERESOLVE message at all, you're likely looking at a different problem — memory exhaustion on a large dependency tree. [JavaScript heap out of memory](/blog/javascript-heap-out-of-memory) covers that failure mode separately.

## Common Mistakes to Avoid

- **Reaching for \`--force\` or \`--legacy-peer-deps\` as the first step**, before reading which two packages actually conflict.
- **Deleting \`package-lock.json\`** to make an error disappear — it removes a working resolution rather than fixing the one that's actually broken.
- **Applying \`--legacy-peer-deps\` locally but not in CI**, which works until the next \`npm ci\` run fails on a lockfile it can no longer reproduce.
- **Using \`overrides\` to force a version without checking the plugin's actual code** against the version you're forcing it to accept.
- **Upgrading the wrong package** — chasing the version named in "Found," when the one that actually needs to change is the one making the outdated "Could not resolve" request.
- **Assuming a successful install means the app still works** without running the build or test suite afterward.

## Frequently Asked Questions

### What does npm ERESOLVE mean?
It means npm, while building your dependency tree, found two conflicting version requirements for the same package that it cannot both satisfy — most often your project's own requirement and a plugin's \`peerDependencies\` range — and stopped rather than guess which one to honor.

### Why does npm say "unable to resolve dependency tree"?
Because at least one package's stated peer dependency range doesn't include the version npm would otherwise install, and npm (since version 7) checks that compatibility by default instead of only warning about it.

### How do I fix a peer dependency conflict?
Identify the two disagreeing packages from the error output, check the conflicting package's actual supported range with \`npm view <package> peerDependencies\`, and align versions — upgrade the outdated plugin, pin a version of it that matches your framework, or replace it if it's abandoned.

### Is \`--legacy-peer-deps\` safe?
It's a way to get unblocked, not a fix. It skips the peer-dependency check entirely, which means an installed combination may not actually work together; npm's own documentation recommends against relying on it as the default.

### Should I use \`--force\` or \`--legacy-peer-deps\`?
\`--legacy-peer-deps\` only skips peer-dependency checks. \`--force\` skips that plus several unrelated safety checks, including Node engine version requirements. Use the narrower option if you must use either, and only after you understand why the conflict exists.

### Why does npm install work on one computer but fail on another?
Usually a different npm or Node version with different default peer-resolution strictness, or a lockfile generated with a flag (like \`--legacy-peer-deps\`) on one machine that wasn't applied the same way on the other.

### How do I find which package is causing ERESOLVE?
Read the error's "Could not resolve dependency" line for the package name and required range, then run \`npm explain <that-package>\` to see the chain of dependencies that pulled it into your tree.

### Does deleting \`package-lock.json\` fix ERESOLVE?
It can make npm attempt a fresh resolution, but it doesn't address the actual incompatible version ranges, and it discards a lockfile that may have correctly pinned other parts of your tree. Fix the specific conflicting package first.

### Why does \`npm ci\` show ERESOLVE when \`npm install\` didn't?
Usually because the committed \`package-lock.json\` was generated locally with a flag like \`--legacy-peer-deps\`, and \`npm ci\` is being run without it. Commit a project-level \`.npmrc\` with the same setting so both commands behave consistently.

### How do I fix React and React DOM version conflicts?
Keep \`react\` and \`react-dom\` on matching major versions, and check any plugin's \`peerDependencies\` with \`npm view\` before upgrading either package — a plugin that hasn't published a release supporting your target React version is the usual cause.

### Can npm overrides solve peer dependency conflicts?
They can resolve the npm-level error by forcing a specific nested version, but only use them after confirming the plugin's code doesn't depend on APIs that were removed in the version you're forcing — otherwise you've traded an install-time error for a runtime one.

### How do I prevent ERESOLVE errors in future projects?
Keep related packages (a framework and its plugins) upgraded together rather than letting one lag for years, check a plugin's peer range before adding it to a project that's already on a newer major version of its host framework, and commit your \`.npmrc\` settings alongside your lockfile so CI reproduces the same resolution.

## Conclusion

ERESOLVE is npm doing exactly what it's supposed to do: refusing to install a dependency tree it already knows contains a contradiction. The fastest reliable path through it is the same every time — read which two packages disagree, check the outdated one's actual supported range with \`npm view\`, and align versions or replace the package. \`--legacy-peer-deps\` and \`--force\` get you past the install, but they don't make an incompatible combination compatible, and a project that relies on them without understanding why should expect the same conflict to resurface, likely in CI, at the worst possible time.
`,
};

// ── helpers ─────────────────────────────────────────────────────────
function readingTime(content) {
  const words = content.trim().split(/\s+/).length;
  return `${Math.max(1, Math.ceil(words / 220))} min read`;
}

// ── seed logic ──────────────────────────────────────────────────────
async function seed() {
  const categoryRows = await sql`SELECT id, slug FROM categories`;
  const categoryIds = new Map(categoryRows.map((r) => [r.slug, r.id]));

  const categoryId = categoryIds.get(post.category);
  if (!categoryId) {
    console.log(`Category not found: ${post.category}`);
    return;
  }

  const rt = readingTime(post.content);
  const words = post.content.trim().split(/\s+/).length;
  const publishDate = new Date(`${post.day}T09:00:00.000Z`);

  const [saved] = await sql`
    INSERT INTO posts (
      title, slug, excerpt, content, cover_image, category_id, author, published, featured,
      meta_title, meta_description, keywords, summary, reading_time, created_at, updated_at
    ) VALUES (
      ${post.title}, ${post.slug}, ${post.excerpt}, ${post.content}, ${post.coverImage}, ${categoryId},
      ${"Ali Rehman"}, ${PUBLISH}, false, ${post.metaTitle}, ${post.metaDescription}, ${post.keywords},
      ${post.summary}, ${rt}, ${publishDate}, ${publishDate}
    )
    ON CONFLICT (slug) DO UPDATE SET
      title = excluded.title,
      excerpt = excluded.excerpt,
      content = excluded.content,
      cover_image = excluded.cover_image,
      category_id = excluded.category_id,
      meta_title = excluded.meta_title,
      meta_description = excluded.meta_description,
      keywords = excluded.keywords,
      summary = excluded.summary,
      reading_time = excluded.reading_time,
      published = excluded.published,
      created_at = excluded.created_at,
      updated_at = excluded.updated_at
    RETURNING id
  `;

  console.log(`${PUBLISH ? "PUBLISHED" : "DRAFT"}: ${post.slug} (id ${saved.id}, ${rt}, ${words} words)`);
}

await seed();
