You ran your Node.js script and got this:

```
ReferenceError: require is not defined in ES module scope, you can use import instead
```

This error means Node.js is treating your file as an **ES module (ESM)**, where `require()` does not exist. ES modules use `import` and `export` instead of the older CommonJS `require()` and `module.exports`.

The fix depends on *why* Node thinks your file is ESM and *whether* you want it to be. This guide covers every scenario, from the simplest one-line change to complex projects that mix both module systems.

## Why This Error Happens

Node.js supports two module systems:

| Feature | CommonJS (CJS) | ES Modules (ESM) |
|---|---|---|
| Import syntax | `require()` | `import ... from` |
| Export syntax | `module.exports` / `exports` | `export` / `export default` |
| Loading | Synchronous | Asynchronous (can be sync in Node 22+) |
| File extension | `.cjs` or `.js` (default) | `.mjs` or `.js` (when `"type": "module"`) |
| Top-level await | Not supported | Supported |
| `__dirname` / `__filename` | Available | Not available (use `import.meta`) |

Node decides which system to use based on these rules, checked in order:

1. **File extension**: `.mjs` files are always ESM. `.cjs` files are always CommonJS.
2. **package.json `"type"` field**: If the nearest `package.json` has `"type": "module"`, all `.js` files in its scope become ESM.
3. **Default**: Without a `"type"` field, `.js` files are CommonJS.

The error fires when Node loads a file as ESM (because of rule 1 or 2) but the code inside calls `require()`, which only exists in CommonJS scope.

## Quick Diagnosis: Which Fix Do You Need?

Before you change anything, answer these two questions:

**Question 1: Why is Node treating your file as ESM?**

Open the nearest `package.json` (walk up from your file until you find one). Look for the `"type"` field:

```json
{
  "name": "my-project",
  "type": "module"
}
```

- If `"type": "module"` is there, that is the cause. Go to Question 2.
- If the `"type"` field is missing or set to `"commonjs"`, check if your file ends in `.mjs`. If it does, that is the cause.
- If neither applies, check if a *parent directory* has its own `package.json` with `"type": "module"`.

**Question 2: Do you want your project to use ESM or CommonJS?**

- **You want ESM** (modern syntax, `import`/`export`): Go to [Fix 1](#fix-1-replace-require-with-import).
- **You want CommonJS** (keep `require()`): Go to [Fix 2](#fix-2-remove-type-module-from-packagejson) or [Fix 3](#fix-3-rename-the-file-to-cjs).
- **You need both** (some files ESM, some CommonJS): Go to [Fix 4](#fix-4-use-createrequire-for-hybrid-projects).

![Decision flowchart showing how to diagnose and fix the require is not defined in ES module scope error](https://www.byteverse.fyi/blog/require-is-not-defined-in-es-module-scope/esm-cjs-decision-flowchart.webp "Start by checking why Node.js treats the file as ESM, then follow the matching fix branch. Diagram by ByteVerse.")

## Fix 1: Replace `require()` with `import`

This is the recommended fix for new projects. Replace every `require()` call with the equivalent `import` statement.

**Before (CommonJS):**

```javascript
const express = require('express');
const { readFileSync } = require('fs');
const config = require('./config.json');
```

**After (ESM):**

```javascript
import express from 'express';
import { readFileSync } from 'fs';
import config from './config.json' with { type: 'json' };
```

Also update your exports:

**Before:**

```javascript
module.exports = { myFunction };
// or
exports.myFunction = myFunction;
```

**After:**

```javascript
export { myFunction };
// or
export default myFunction;
```

### JSON imports need an import attribute

In ESM, importing a `.json` file requires the `with { type: 'json' }` attribute (Node.js 20.10+):

```javascript
import data from './data.json' with { type: 'json' };
```

Older Node.js versions used the `assert` keyword instead:

```javascript
import data from './data.json' assert { type: 'json' };
```

If your Node version does not support either, use `createRequire` (see Fix 4) or read the file manually:

```javascript
import { readFileSync } from 'fs';
const data = JSON.parse(readFileSync(new URL('./data.json', import.meta.url), 'utf-8'));
```

### Dynamic imports for conditional loading

If you load modules conditionally, replace `require()` with dynamic `import()`:

**Before:**

```javascript
let sharp;
if (needsImageProcessing) {
  sharp = require('sharp');
}
```

**After:**

```javascript
let sharp;
if (needsImageProcessing) {
  sharp = (await import('sharp')).default;
}
```

Note that dynamic `import()` returns a promise, so you need `await`.

## Fix 2: Remove `"type": "module"` from package.json

If you want to keep using `require()`, remove or change the `"type"` field:

**Option A — Remove the field entirely:**

```json
{
  "name": "my-project",
  "version": "1.0.0"
}
```

Without `"type"`, Node treats `.js` files as CommonJS (the default).

**Option B — Set it to `"commonjs"` explicitly:**

```json
{
  "name": "my-project",
  "type": "commonjs"
}
```

This is useful when a parent `package.json` has `"type": "module"` and you want a subdirectory to use CommonJS. Create a `package.json` in that directory with `"type": "commonjs"`.

### When you cannot change package.json

If a framework or tool added `"type": "module"` and removing it breaks things, use Fix 3 or Fix 4 instead.

## Fix 3: Rename the File to `.cjs`

Node always treats `.cjs` files as CommonJS and `.mjs` files as ESM, regardless of `package.json`:

```
my-project/
├── package.json         ← "type": "module"
├── src/
│   ├── app.js           ← ESM (because of package.json)
│   └── legacy-script.cjs  ← CommonJS (because of .cjs extension)
```

Rename your file from `.js` to `.cjs`:

```bash
mv legacy-script.js legacy-script.cjs
```

This is a good fix when most of your project is ESM but one or two scripts need `require()`.

**Important**: Other files that import the renamed file need to use the new extension:

```javascript
// In an ESM file, importing a CJS file:
import legacy from './legacy-script.cjs';
```

## Fix 4: Use `createRequire()` for Hybrid Projects

When you are in an ESM file but need to `require()` a specific package (such as a CommonJS-only dependency or a JSON file), Node provides `createRequire()`:

```javascript
import { createRequire } from 'module';
const require = createRequire(import.meta.url);

// Now you can use require() in this ESM file
const somePackage = require('some-cjs-package');
const config = require('./config.json');
```

This creates a `require` function scoped to the file's location. It is a bridge, not a workaround — it is documented and stable in the Node.js API.

**When to use this:**

- You are migrating a large project to ESM file by file
- A dependency only ships CommonJS builds
- You need to load JSON without import attributes (useful for older Node versions)
- You need `require.resolve()` to find a module's path

## Fix 5: Upgrade to Node.js 22+ and Use `require()` on ESM

Starting with Node.js 22.12.0 (released December 2024), CommonJS code can `require()` ES modules directly — no flag needed. As of Node.js 25.4.0, this feature is marked stable.

This means if you have a CommonJS project that needs to load an ESM-only package, upgrading Node may resolve the error without any code changes.

**Limitations:**

- The ESM module cannot use top-level `await`. If it does, Node throws `ERR_REQUIRE_ASYNC_MODULE` instead.
- This does not make `require()` available inside ESM files. If your file is ESM and calls `require()`, you still get the original error.
- It only helps when a CJS file tries to `require()` an ESM package (the `ERR_REQUIRE_ESM` error), not when an ESM file calls `require()` itself.

Check your Node version:

```bash
node --version
```

## Related Errors and Their Fixes

The `require is not defined` error is part of a family of ESM/CJS compatibility errors. Here is every related error and its specific fix.

![Software developer debugging Node.js module errors across dual monitors at a desk](https://www.byteverse.fyi/blog/require-is-not-defined-in-es-module-scope/photo-debugging.jpg "Debugging ESM and CommonJS compatibility errors in a Node.js project. Photo: Lisa Fotios / Pexels.")

### `__dirname is not defined in ES module scope`

**Full error:**

```
ReferenceError: __dirname is not defined in ES module scope
```

The variables `__dirname` and `__filename` are CommonJS globals. They do not exist in ES modules.

**Fix for Node.js 20.11+ or 21.2+:**

```javascript
const __dirname = import.meta.dirname;
const __filename = import.meta.filename;
```

**Fix for older Node.js versions:**

```javascript
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
```

### `exports is not defined in ES module scope`

**Full error:**

```
ReferenceError: exports is not defined in ES module scope
```

Replace CommonJS exports with ESM exports:

```javascript
// Before (CommonJS)
exports.myFunction = function() { ... };
module.exports = { myFunction };

// After (ESM)
export function myFunction() { ... }
export default myFunction;
```

### `module is not defined in ES module scope`

**Full error:**

```
ReferenceError: module is not defined in ES module scope
```

Same cause, same fix as `exports`. Replace `module.exports` with `export default`:

```javascript
// Before
module.exports = class MyClass { ... };

// After
export default class MyClass { ... }
```

### `ERR_REQUIRE_ESM`

**Full error:**

```
Error [ERR_REQUIRE_ESM]: require() of ES Module /path/to/module not supported.
Instead change the require of index.js in /path/to/file to a dynamic import() which is available in all CommonJS modules.
```

This is the reverse problem: your file is CommonJS, but the package you are importing only ships as ESM.

**Fixes (pick one):**

1. **Use dynamic `import()`:**

```javascript
// In a CommonJS file
async function main() {
  const { default: chalk } = await import('chalk');
  console.log(chalk.green('Hello'));
}
main();
```

2. **Pin an older version** that still shipped CommonJS builds. Many packages went ESM-only at a specific major version:

| Package | Last CJS Version | First ESM-Only Version |
|---|---|---|
| node-fetch | 2.x | 3.x |
| chalk | 4.x | 5.x |
| got | 11.x | 12.x |
| ora | 5.x | 6.x |
| execa | 5.x | 6.x |
| p-limit | 3.x | 4.x |
| globby | 11.x | 12.x |

3. **Upgrade Node.js to 22.12+**, where `require()` of ESM is natively supported (see Fix 5).

4. **Convert your project to ESM** by adding `"type": "module"` and switching to `import` syntax.

### `SyntaxError: Cannot use import statement outside a module`

**Full error:**

```
SyntaxError: Cannot use import statement outside a module
```

This is the opposite of the original error. Your file uses `import` syntax, but Node is treating it as CommonJS.

**Fixes:**

1. Add `"type": "module"` to your `package.json`.
2. Rename the file to `.mjs`.
3. If using TypeScript, check that `tsconfig.json` has `"module": "ESNext"` or `"module": "NodeNext"` and your build tool outputs the right format.

## Framework-Specific Fixes

### Next.js

Next.js uses ESM internally. If you see the error in `next.config.js`:

```javascript
// Rename to next.config.mjs and use import:
import withBundleAnalyzer from '@next/bundle-analyzer';

const config = {
  // ...
};

export default config;
```

Or keep it as `.js` and ensure your `package.json` has `"type": "module"`.

### Express

Express works with both module systems. If your project is ESM:

```javascript
// app.js (with "type": "module" in package.json)
import express from 'express';
import { join } from 'path';

const app = express();

// __dirname replacement
const __dirname = import.meta.dirname; // Node 20.11+

app.use(express.static(join(__dirname, 'public')));
```

### TypeScript

TypeScript has its own module resolution. The error usually appears at runtime, not compile time. Check these `tsconfig.json` settings:

```json
{
  "compilerOptions": {
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "target": "ES2022",
    "outDir": "./dist"
  }
}
```

With `"module": "NodeNext"`, TypeScript respects the `package.json` `"type"` field and enforces correct import syntax at compile time.

### Vite

Vite requires ESM. If a dependency uses `require()` internally and breaks in the browser:

```javascript
// vite.config.js
import { defineConfig } from 'vite';

export default defineConfig({
  optimizeDeps: {
    include: ['problematic-cjs-package'],
  },
});
```

Vite's dependency optimizer pre-bundles CommonJS dependencies into ESM.

## The Complete ESM Cheat Sheet

Here is a quick reference for converting CommonJS patterns to ESM:

![CommonJS vs ES Modules syntax comparison chart showing require vs import, module.exports vs export, and __dirname vs import.meta.dirname](https://www.byteverse.fyi/blog/require-is-not-defined-in-es-module-scope/commonjs-vs-esm-comparison.webp "Side-by-side reference for converting CommonJS patterns to ES Modules. Diagram by ByteVerse.")

| CommonJS | ESM Equivalent |
|---|---|
| `require('module')` | `import module from 'module'` |
| `require('./file.json')` | `import data from './file.json' with { type: 'json' }` |
| `const { a, b } = require('x')` | `import { a, b } from 'x'` |
| `module.exports = x` | `export default x` |
| `exports.name = x` | `export const name = x` |
| `require.resolve('x')` | `import.meta.resolve('x')` |
| `__dirname` | `import.meta.dirname` (Node 20.11+) |
| `__filename` | `import.meta.filename` (Node 20.11+) |
| `require('./module')` (conditional) | `await import('./module')` |

## How to Verify the Fix

After applying any fix above, confirm it works:

**Step 1: Check your module type**

```bash
node -e "console.log(typeof require)"
```

In a CommonJS context, this prints `function`. In ESM, it prints `undefined`.

**Step 2: Run the problem file directly**

```bash
node your-file.js
```

If the error is gone, the fix worked.

**Step 3: Check the full application**

```bash
npm start
# or
npm run dev
```

Run the full application to catch any remaining module errors in other files.

**Step 4: Run your tests**

```bash
npm test
```

Module system changes can break test runners. If tests fail, check if your test framework configuration needs updating (Jest, Vitest, Mocha, etc.).

## Frequently Asked Questions

### Can I use both `require()` and `import` in the same file?

Not directly. A file is either ESM or CommonJS. However, you can use `createRequire()` in an ESM file to get a `require` function (Fix 4), or use dynamic `import()` in a CommonJS file.

### Does this error happen in the browser?

No. `require()` is a Node.js function. Browsers do not have it. If you see this error in browser code, your build tool (Webpack, Vite, esbuild) is not transforming your imports correctly. Check your bundler configuration.

### I added `"type": "module"` and now other files broke. What do I do?

Adding `"type": "module"` changes *all* `.js` files in that package scope to ESM. You have three options:

1. Convert all files to use `import`/`export`.
2. Rename files that must stay CommonJS to `.cjs`.
3. Remove `"type": "module"` and rename only the ESM files to `.mjs`.

### Why did a package I depend on cause this error?

Some packages migrated to ESM-only in a major version update. When you update them, your CommonJS code can no longer `require()` them. See the [ERR_REQUIRE_ESM](#err_require_esm) section for the fix.

### How do I check which module system a file is using?

```bash
node --input-type=module -e "import('./your-file.js').then(m => console.log('ESM', m)).catch(() => console.log('Not ESM'))"
```

Or check the nearest `package.json` for the `"type"` field and the file extension (`.mjs` = ESM, `.cjs` = CJS).

### Does TypeScript handle this automatically?

TypeScript compiles to JavaScript, and the output format depends on `tsconfig.json`. If `"module"` is set to `"CommonJS"`, the compiled output uses `require()`. If set to `"ESNext"` or `"NodeNext"`, it outputs `import` statements. The error happens at **runtime** with the compiled JavaScript, not at compile time.

### What about Deno and Bun?

Deno uses ESM by default and does not support `require()` at all (without the `--unstable-cjs` flag). Bun supports both `require()` and `import` in the same file, so this error is rare in Bun projects.

### Is `require()` deprecated in Node.js?

No. Node.js has no plans to deprecate `require()` or CommonJS. Both module systems are supported and will continue to work. ESM is the standard going forward, but CommonJS is not going away.

## Summary

The `ReferenceError: require is not defined in ES module scope` error means Node.js loaded your file as an ES module where `require()` does not exist. The fix depends on your situation:

- **Going ESM**: Replace `require()` with `import` (Fix 1)
- **Staying CommonJS**: Remove `"type": "module"` (Fix 2) or rename to `.cjs` (Fix 3)
- **Need both**: Use `createRequire()` (Fix 4)
- **CJS requiring ESM package**: Upgrade to Node.js 22+ (Fix 5) or use dynamic `import()`

The same underlying cause — ESM and CommonJS have different globals — produces the related `__dirname is not defined`, `exports is not defined`, `ERR_REQUIRE_ESM`, and `Cannot use import statement outside a module` errors. The fixes above cover all of them.
