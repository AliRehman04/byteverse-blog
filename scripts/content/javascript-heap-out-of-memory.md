You ran a Node.js build, script, or server and hit this:

```
FATAL ERROR: Reached heap limit Allocation failed - JavaScript heap out of memory
```

This means the V8 engine inside Node.js ran out of memory. V8 manages a "heap" — a region of RAM where JavaScript objects live — and when that heap fills up, V8 crashes the process instead of corrupting data.

The fix depends on *why* the heap filled up. Sometimes the default limit is simply too small for a legitimate workload like a production build. Other times the code has a memory leak that no amount of extra RAM will solve. This guide covers every scenario, from quick one-line fixes to deep memory-leak debugging.

## Understanding the V8 Heap

Before you fix anything, it helps to understand what you are fixing.

Node.js uses the V8 JavaScript engine (the same engine inside Chrome). V8 divides memory into zones:

| Zone | Purpose | Managed by |
|---|---|---|
| **New Space** | Short-lived objects (most allocations start here) | Scavenger (minor GC) |
| **Old Space** | Objects that survive multiple GC cycles | Mark-Sweep-Compact (major GC) |
| **Large Object Space** | Objects > 512 KB (not moved by GC) | Mark-Sweep |
| **Code Space** | Compiled machine code (JIT) | V8 internal |
| **Map Space** | Hidden classes / shapes | V8 internal |

The "heap limit" in the error message refers to the combined size of these zones. When the garbage collector cannot free enough memory and the total exceeds the limit, V8 aborts.

### Default Heap Limits by Node.js Version

| Node.js Version | Default Heap Limit |
|---|---|
| 12 and earlier | ~1.5 GB |
| 14 – 16 | ~2 GB (4 GB on 64-bit with enough RAM) |
| 18+ | ~4 GB on 64-bit systems |

These defaults work for most applications. When a build or data-processing script exceeds them, the fastest fix is to raise the limit. When a long-running server exceeds them, the real fix is usually plugging a memory leak.

![Diagram showing the V8 heap memory zones and how garbage collection works in Node.js](https://www.byteverse.fyi/blog/javascript-heap-out-of-memory/v8-heap-zones-diagram.webp "V8 divides the heap into zones. New objects start in New Space; survivors get promoted to Old Space. When Old Space fills up, Node.js crashes. Diagram by ByteVerse.")

## Quick Fix: Increase the Heap Limit

If you are running a build (Next.js, webpack, Angular, Vite, Gatsby, etc.) and the default limit is not enough, raise it with the `--max-old-space-size` flag. The value is in megabytes.

### Option 1: Set `NODE_OPTIONS` (Recommended)

This works for every tool that runs on Node.js, even when you do not invoke `node` directly:

```bash
# Linux / macOS
export NODE_OPTIONS="--max-old-space-size=8192"
npm run build

# Windows (PowerShell)
$env:NODE_OPTIONS="--max-old-space-size=8192"
npm run build

# Windows (Command Prompt)
set NODE_OPTIONS=--max-old-space-size=8192
npm run build
```

### Option 2: Pass the Flag Directly

When you call `node` yourself:

```bash
node --max-old-space-size=8192 script.js
```

### Option 3: Add It to `package.json` Scripts

For repeatable builds, bake it into the script:

```json
{
  "scripts": {
    "build": "NODE_OPTIONS='--max-old-space-size=8192' next build",
    "build:win": "set NODE_OPTIONS=--max-old-space-size=8192 && next build"
  }
}
```

For cross-platform compatibility, use the `cross-env` package:

```json
{
  "scripts": {
    "build": "cross-env NODE_OPTIONS=--max-old-space-size=8192 next build"
  }
}
```

### How Much Memory to Allocate

Do not blindly set 16 GB. Use this table as a starting point:

| System RAM | Recommended `--max-old-space-size` |
|---|---|
| 4 GB | 2048 (2 GB) |
| 8 GB | 4096 – 6144 (4 – 6 GB) |
| 16 GB | 8192 (8 GB) |
| 32 GB+ | 12288 – 16384 (12 – 16 GB) |

Leave at least 2 GB for the operating system and other processes. In Docker containers, set it to roughly 75% of the container's memory limit.

## Framework-Specific Fixes

### Next.js

Next.js builds are memory-intensive because they server-render every page and run webpack or Turbopack. If `next build` crashes:

**1. Set `NODE_OPTIONS` before the build:**

```bash
NODE_OPTIONS='--max-old-space-size=8192' next build
```

**2. Reduce the build's memory footprint:**

```javascript
// next.config.js
module.exports = {
  // Disable source maps in production to save memory
  productionBrowserSourceMaps: false,

  // Reduce parallel compilation threads
  experimental: {
    workerThreads: false,
    cpus: 1
  }
};
```

**3. Use standalone output mode** to reduce the output size:

```javascript
// next.config.js
module.exports = {
  output: 'standalone'
};
```

**4. Check for large page counts.** If you have hundreds of static pages, consider using Incremental Static Regeneration (ISR) instead of static generation at build time.

### webpack

webpack's default configuration can be memory-heavy. If `webpack` or a webpack-based build crashes:

```javascript
// webpack.config.js
module.exports = {
  // Switch to a faster, less memory-hungry source map
  devtool: 'source-map', // avoid 'eval-source-map' for production

  optimization: {
    // Reduce memory during minimization
    minimizer: [
      new TerserPlugin({
        parallel: false // less memory, slower build
      })
    ]
  }
};
```

### Angular

Angular CLI wraps webpack. For `ng build` crashes:

```bash
# Increase memory
node --max-old-space-size=8192 ./node_modules/@angular/cli/bin/ng build --configuration=production

# Or via NODE_OPTIONS
NODE_OPTIONS=--max-old-space-size=8192 ng build
```

You can also reduce the budget thresholds in `angular.json` and disable source maps:

```json
{
  "projects": {
    "my-app": {
      "architect": {
        "build": {
          "configurations": {
            "production": {
              "sourceMap": false
            }
          }
        }
      }
    }
  }
}
```

### Vite

Vite uses esbuild for development and Rollup for production. The Rollup build can run out of memory on very large projects:

```bash
NODE_OPTIONS=--max-old-space-size=8192 vite build
```

If the problem persists, check for circular dependencies using `npx madge --circular src/`.

## Docker and CI/CD Fixes

### Docker

Docker containers often have strict memory limits. The V8 heap limit and the container memory limit are independent, so you need to configure both.

**Problem:** The container has 2 GB of RAM but V8 tries to use 4 GB (its default on 64-bit), and the Linux OOM killer terminates the process.

**Fix:** Set both the container limit and `NODE_OPTIONS`:

```dockerfile
# Dockerfile
FROM node:22-alpine

# Tell V8 to use 75% of available container memory
ENV NODE_OPTIONS="--max-old-space-size=1536"

WORKDIR /app
COPY . .
RUN npm ci
RUN npm run build

EXPOSE 3000
CMD ["node", "server.js"]
```

```yaml
# docker-compose.yml
services:
  app:
    build: .
    deploy:
      resources:
        limits:
          memory: 2G
    environment:
      - NODE_OPTIONS=--max-old-space-size=1536
```

**Important:** If you see `Killed` instead of the V8 error message, the Linux OOM killer is terminating your container before V8 can print the error. Check `docker inspect` or `dmesg` to confirm.

### GitHub Actions

```yaml
# .github/workflows/build.yml
jobs:
  build:
    runs-on: ubuntu-latest
    env:
      NODE_OPTIONS: --max-old-space-size=8192
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: npm ci
      - run: npm run build
```

### GitLab CI

```yaml
# .gitlab-ci.yml
build:
  image: node:22
  variables:
    NODE_OPTIONS: "--max-old-space-size=8192"
  script:
    - npm ci
    - npm run build
```

### Vercel / Netlify / Cloudflare Pages

Cloud build platforms allocate fixed memory. If builds fail with this error:

- **Vercel:** Use the Pro plan (functions get more memory) or add `NODE_OPTIONS=--max-old-space-size=8192` in the project's Environment Variables settings.
- **Netlify:** Set `NODE_OPTIONS=--max-old-space-size=8192` in the Environment Variables section of your site settings.
- **Cloudflare Pages:** Set `NODE_OPTIONS=--max-old-space-size=8192` in Settings → Environment Variables.

If the platform caps memory and your build still fails, consider building locally and deploying the output directory.

## Finding and Fixing Memory Leaks

If raising the heap limit only delays the crash — the process still grows until it dies — you have a memory leak. A memory leak means your code keeps references to objects that it no longer needs, preventing the garbage collector from freeing them.

### Common Causes of Memory Leaks

**1. Event listeners that are never removed:**

```javascript
// LEAK: Every request adds a listener, none are removed
app.get('/stream', (req, res) => {
  const handler = (data) => res.write(data);
  emitter.on('data', handler);
  // Missing: emitter.off('data', handler) when res closes
});

// FIX: Remove the listener when the response ends
app.get('/stream', (req, res) => {
  const handler = (data) => res.write(data);
  emitter.on('data', handler);
  res.on('close', () => emitter.off('data', handler));
});
```

**2. Closures that capture large scopes:**

```javascript
// LEAK: The closure captures the entire `bigData` array
function processData() {
  const bigData = loadMillionRows();
  return function getCount() {
    return bigData.length; // bigData is never freed
  };
}

// FIX: Capture only what you need
function processData() {
  const bigData = loadMillionRows();
  const count = bigData.length;
  return function getCount() {
    return count; // bigData can be garbage collected
  };
}
```

**3. Growing caches without eviction:**

```javascript
// LEAK: The cache grows forever
const cache = new Map();
function getData(key) {
  if (!cache.has(key)) {
    cache.set(key, expensiveCompute(key));
  }
  return cache.get(key);
}

// FIX: Use an LRU cache or WeakRef
import { LRUCache } from 'lru-cache';
const cache = new LRUCache({ max: 1000 });
```

**4. Global variables that accumulate data:**

```javascript
// LEAK: Logs array grows with every request
const logs = [];
app.use((req, res, next) => {
  logs.push({ url: req.url, time: Date.now() });
  next();
});

// FIX: Use a fixed-size buffer or external logging
const logs = [];
const MAX_LOGS = 10000;
app.use((req, res, next) => {
  if (logs.length >= MAX_LOGS) logs.shift();
  logs.push({ url: req.url, time: Date.now() });
  next();
});
```

**5. Unreferenced timers and intervals:**

```javascript
// LEAK: setInterval keeps references alive even if nothing reads them
function startPolling() {
  setInterval(() => {
    const data = fetchData(); // data is allocated every 5s
    globalResults.push(data); // array grows forever
  }, 5000);
}

// FIX: Clear intervals and bound data structures
function startPolling() {
  const intervalId = setInterval(() => {
    const data = fetchData();
    globalResults.push(data);
    if (globalResults.length > 100) globalResults.shift();
  }, 5000);
  return () => clearInterval(intervalId);
}
```

### Debugging with Chrome DevTools

The most powerful way to find memory leaks is the Chrome DevTools memory profiler, which works with any Node.js process:

**Step 1:** Start your Node.js app with the `--inspect` flag:

```bash
node --inspect server.js
```

**Step 2:** Open `chrome://inspect` in Chrome. Click "inspect" on your Node.js process.

**Step 3:** Go to the **Memory** tab. Take a **Heap Snapshot**:

1. Click "Take snapshot" (baseline).
2. Run the operation you suspect leaks memory (make 100 requests, etc.).
3. Take another snapshot.
4. Select Snapshot 2 and use the "Comparison" view to see what objects were allocated between the two snapshots.

Look for objects whose **Retained Size** is growing. The **Retainers** panel shows what is keeping them alive.

### Debugging with `--heap-prof`

For production environments where you cannot attach DevTools, Node.js can write heap profiles to disk:

```bash
node --heap-prof server.js
```

This creates `.heapprofile` files you can load into Chrome DevTools (Memory tab → Load) or analyze with `node --prof-process`.

### Debugging with `process.memoryUsage()`

For a quick check, log memory usage at regular intervals:

```javascript
setInterval(() => {
  const mem = process.memoryUsage();
  console.log({
    rss: `${(mem.rss / 1024 / 1024).toFixed(1)} MB`,
    heapTotal: `${(mem.heapTotal / 1024 / 1024).toFixed(1)} MB`,
    heapUsed: `${(mem.heapUsed / 1024 / 1024).toFixed(1)} MB`,
    external: `${(mem.external / 1024 / 1024).toFixed(1)} MB`
  });
}, 10000);
```

If `heapUsed` keeps climbing without ever dropping back (even after a full GC cycle), you have a leak.

**Force a garbage collection and then check:**

```bash
node --expose-gc script.js
```

```javascript
global.gc(); // Force GC
console.log(process.memoryUsage().heapUsed); // Should drop if no leak
```

![Developer debugging a JavaScript memory leak using Chrome DevTools heap snapshot comparison view](https://www.byteverse.fyi/blog/javascript-heap-out-of-memory/photo-debugging-memory.jpg "Taking heap snapshots before and after the suspected operation reveals which objects are leaking.")

## Common Scenarios and Fixes

### `npm install` Crashes

Large dependency trees can exhaust memory during installation:

```bash
# Increase Node.js memory for npm
NODE_OPTIONS=--max-old-space-size=8192 npm install

# Or use npm's legacy bundling to reduce peak memory
npm install --legacy-bundling
```

If the problem is `node-gyp` compiling native modules, the issue is usually the C++ compiler running out of memory, not Node.js. Limit parallel compilation:

```bash
npm install --jobs=1
```

### TypeScript `tsc` Crashes

The TypeScript compiler loads your entire project into memory. For large codebases:

```bash
NODE_OPTIONS=--max-old-space-size=8192 tsc
```

You can also reduce memory usage by using **project references** to split a monorepo into smaller compilation units, or by running `tsc` in `--incremental` mode so it only recompiles changed files.

### Jest / Vitest Test Suites

Test runners that run many test files in the same process can accumulate memory:

```bash
# Jest: run with more memory
NODE_OPTIONS=--max-old-space-size=8192 jest

# Jest: run tests sequentially to reduce peak memory
jest --runInBand

# Jest: limit workers
jest --maxWorkers=2
```

For Vitest:

```bash
NODE_OPTIONS=--max-old-space-size=8192 vitest run
```

### Reading Large Files

Loading an entire large file into memory at once is a common cause:

```javascript
// BAD: Loads entire file into memory
const data = fs.readFileSync('huge-file.json', 'utf-8');
const parsed = JSON.parse(data);

// BETTER: Use streams for line-by-line processing
import { createReadStream } from 'fs';
import { createInterface } from 'readline';

const rl = createInterface({
  input: createReadStream('huge-file.csv'),
  crlfDelay: Infinity
});

for await (const line of rl) {
  processLine(line);
}
```

For JSON files too large to parse at once, use a streaming JSON parser:

```bash
npm install stream-json
```

```javascript
import { parser } from 'stream-json';
import { streamArray } from 'stream-json/streamers/StreamArray.js';
import { createReadStream } from 'fs';

const pipeline = createReadStream('huge-data.json')
  .pipe(parser())
  .pipe(streamArray());

pipeline.on('data', ({ value }) => {
  processItem(value);
});
```

### Serverless Functions (AWS Lambda / Vercel / Cloudflare Workers)

Serverless functions have hard memory limits. If you hit the limit:

1. **Reduce bundle size** — tree-shake unused code, avoid importing entire libraries when you need one function.
2. **Process data in chunks** — stream instead of loading everything into memory.
3. **Increase the function's memory** in the platform settings.
4. **Move heavy processing** to a background job or a dedicated server.

## Error Message Variants

Different Node.js versions and V8 versions produce different error messages for the same underlying problem. Here are all the variants:

```
FATAL ERROR: Reached heap limit Allocation failed - JavaScript heap out of memory
```

```
FATAL ERROR: CALL_AND_RETRY_LAST Allocation failed - JavaScript heap out of memory
```

```
FATAL ERROR: Ineffective mark-compacts near heap limit Allocation failed - JavaScript heap out of memory
```

```
FATAL ERROR: MarkCompactCollector: young object promotion failed - JavaScript heap out of memory
```

All of these mean the same thing: V8 could not allocate memory and the garbage collector could not free enough space. The fixes in this guide apply to all of them.

The "Ineffective mark-compacts" variant specifically means V8 tried multiple garbage collection passes and each one freed less than a threshold (usually 2% of the heap). This is the clearest signal of a memory leak — the GC is working as hard as it can, but objects keep piling up.

## Monitoring Memory in Production

For long-running servers, do not wait for a crash. Monitor memory usage proactively:

### Using Node.js Built-in Diagnostics

```javascript
// Log a warning when heap usage exceeds 80%
const heapStats = require('v8').getHeapStatistics();
const heapLimit = heapStats.heap_size_limit;

setInterval(() => {
  const { heapUsed } = process.memoryUsage();
  const usage = heapUsed / heapLimit;
  if (usage > 0.8) {
    console.warn(`Memory warning: heap at ${(usage * 100).toFixed(1)}%`);
  }
}, 30000);
```

### Using `--diagnostic-dir` and `--heapsnapshot-signal`

In Node.js 18+, you can tell Node to write a heap snapshot when it receives a signal:

```bash
node --heapsnapshot-signal=SIGUSR2 --diagnostic-dir=/tmp/diagnostics server.js
```

When memory looks high, send the signal:

```bash
kill -USR2 <pid>
```

This writes a `.heapsnapshot` file you can analyze in Chrome DevTools without restarting the server.

### Using Third-Party APM Tools

Application Performance Monitoring tools like Datadog, New Relic, Sentry, or the open-source Prometheus + Grafana stack can track Node.js memory usage over time and alert you before a crash.

## Prevention Checklist

Use this checklist to avoid heap out of memory errors in future projects:

- [ ] Set `NODE_OPTIONS` in your CI/CD pipeline with an appropriate memory limit
- [ ] Use streams instead of `readFileSync` for files larger than 100 MB
- [ ] Add a `maxSize` or eviction policy to every in-memory cache
- [ ] Remove event listeners when their owner is destroyed (use `AbortSignal` in modern Node.js)
- [ ] Avoid storing request/response data in module-scoped variables
- [ ] Use `WeakMap` or `WeakRef` for caches keyed by objects
- [ ] Run `node --heapsnapshot-signal=SIGUSR2` in production to get snapshots on demand
- [ ] Set up memory monitoring alerts at 80% of your expected heap limit
- [ ] In Docker, set `--max-old-space-size` to 75% of the container's memory limit
- [ ] Profile memory before every major release with Chrome DevTools

## Related Errors

If you landed here but your error is slightly different, here are related guides:

- **`ReferenceError: require is not defined in ES module scope`** — This is a module system error, not a memory error. See our [complete guide to fixing require is not defined](/blog/require-is-not-defined-in-es-module-scope).
- **`ERR_WORKER_OUT_OF_MEMORY`** — A Worker thread hit its memory limit. Pass `resourceLimits: { maxOldGenerationSizeMb: 4096 }` when creating the worker.
- **`RangeError: Maximum call stack size exceeded`** — This is a stack overflow (too-deep recursion), not a heap problem. The fix is to convert the recursion to iteration or increase the stack size with `--stack-size`.
- **Linux `Killed` message** — The OOM killer terminated your process because it exceeded the system or container memory limit. This happens *before* V8 can print its own error. Check `dmesg | grep -i oom` to confirm.

## Frequently Asked Questions

**Is `--max-old-space-size` safe to use in production?**

Yes. It simply tells V8 how much heap memory it is allowed to use. It does not reserve that memory up front — V8 only uses what it needs. Setting it to 8 GB on a machine with 16 GB is safe and common.

**Why does my Next.js build use more memory than my React (CRA) build?**

Next.js does more work at build time: it server-renders every page, generates optimized images, and compiles both server and client bundles. A large Next.js site with hundreds of pages can easily need 6–8 GB during the build.

**Can I set `--max-old-space-size` to unlimited?**

No. V8 requires a finite limit to manage garbage collection scheduling. Setting it higher than your physical RAM will cause the OS to swap, which makes the process extremely slow before it eventually crashes.

**Does `--max-old-space-size` apply to child processes?**

No. Each Node.js process has its own heap limit. If you use `child_process.fork()`, the child starts with the default limit unless you pass `--max-old-space-size` through `execArgv` or `NODE_OPTIONS` in the child's environment.

**How can I see the current heap limit?**

```javascript
const v8 = require('v8');
const stats = v8.getHeapStatistics();
console.log(`Heap limit: ${(stats.heap_size_limit / 1024 / 1024).toFixed(0)} MB`);
```
