import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { parseDocument, DomUtils } from "htmlparser2";
import sharp from "sharp";
import ts from "typescript";

// Source files, registry data, vendor pages, GitHub issues and competitor pages are saved outside the repository and read as text.
const sourceDir = new URL("../../.byteverse-ollama-tools-check/", import.meta.url);
const straight = (text) => text.replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\s+/g, " ");
const read = (file) => readFileSync(new URL(file, sourceDir), "utf8");
const source = (name) => read(`ollama-0.40.19/${name}`);
const doc = (name) => straight(read(`docs/${name}`));
const issue = (name) => straight(read(`issues/${name}.txt`));
const saved = (pattern) => readdirSync(sourceDir).filter((name) => pattern.test(name)).sort().map((name) => JSON.parse(read(name)));
const mode = process.argv[2];
assert(process.argv.length <= 3 && (!mode || ["--preview", "--live"].includes(mode)));
const content = readFileSync(new URL("content/ollama-does-not-support-tools.md", import.meta.url), "utf8").replace(/\r\n?/g, "\n").trim();
const flat = content.replace(/\s+/g, " ");
const blocks = [...content.matchAll(/^```([^\n]+)\n([\s\S]*?)\n```/gm)].map((match) => ({ language: match[1], code: match[2] }));
const prose = content.split("\n## Sources and Further Reading")[0].replace(/\[([^\]]+)\]\([^\n)]+\)/g, (_, label) => label);
const wordCount = (prose.match(/[\p{L}\p{N}]+(?:['.-][\p{L}\p{N}]+)*/gu) ?? []).length;
const metrics = {
  proseWords: wordCount,
  contentSha256: createHash("sha256").update(content).digest("hex"),
  readingTime: `${Math.ceil(wordCount / 220)} min read`,
  codeBlocks: blocks.length,
  tables: (content.match(/^\|---/gm) ?? []).length,
};
const ledger = JSON.parse(readFileSync(new URL("../docs/ollama-tools-keywords-2026-11-28.json", import.meta.url), "utf8"));
const sha = (file) => createHash("sha256").update(readFileSync(new URL(file, sourceDir))).digest("hex");
const rows = (table) => table.split("\n").filter((line) => line.startsWith("|")).slice(2).map((line) => line.slice(1, -1).split(" | ").map((cell) => cell.trim()));
const tables = content.split(/\n\n/).filter((part) => part.startsWith("|"));

test("draft structure matches the blog convention", () => {
  assert(!/^# /m.test(content));
  assert(content.match(/^## .+$/gm).every((heading) => !heading.endsWith("?")));
  assert(!/^#{2,3}\s+How\s+to\s/im.test(content), "No heading may look like a HowTo step list");
  assert.equal((content.split("\n## Frequently Asked Questions")[0].match(/^### /gm) ?? []).length, 0, "H3 headings are reserved for FAQ questions");
  const faqSection = content.split("\n## Frequently Asked Questions")[1].split("\n## ")[0];
  assert.equal(faqSection.match(/^### /gm)?.length, ledger.faq.length);
  for (const answer of faqSection.split(/^### .+$/m).slice(1)) assert(!/[#*_`>\\-]/.test(answer), "FAQ answers must survive the schema character filter");
  assert.deepEqual(blocks.map((block) => block.language), ["json", "bash", "txt", "bash", "powershell", "txt"]);
  assert(!/[\u2012-\u2015\u2212\u2018\u2019\u201c\u201d]/.test(content), "No typographic dashes or curly quotes");
  assert(!/[^\x00-\x7f]/.test(content), "Plain ASCII only");
  for (const paragraph of content.split("\n## Sources and Further Reading")[0].split("\n\n")) {
    if (/^[|`#!]/.test(paragraph.trim())) continue;
    assert(paragraph.trim().split(/\s+/).length <= 75, `Paragraph too long: ${paragraph.slice(0, 60)}`);
  }
  assert(!/<[^>\n]+>/.test(content.replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]+`/g, "")), "Angle brackets only inside code, or the sanitizer removes them");
  assert.equal(metrics.tables, 6);
  assert.equal(tables.length, 6);
  assert.deepEqual(tables.map((table) => rows(table).length), [5, 4, 9, 6, 5, 7]);
  assert.deepEqual(rows(tables[3]).map((row) => row[0]), ["n8n AI Agent", "Open WebUI", "OpenCode", "OpenClaw", "Zed", "Your own code"]);
  assert.deepEqual(rows(tables[5]).map((row) => row[0]), ["0.3.0", "0.5.2", "0.6.4", "0.12.0", "0.30.0", "0.40.7", "0.40.19"]);
});

test("saved sources are the files recorded in the ledger", () => {
  assert(Object.keys(ledger.validation.sourceSha256).length >= 60);
  for (const [file, hash] of Object.entries(ledger.validation.sourceSha256)) assert.equal(sha(file), hash, file);
});

test("the check, the message and its status match the Ollama 0.40.19 source", () => {
  const images = source("server__images.go");
  for (const needle of [
    'errCapabilities         = errors.New("does not support")',
    'errCapabilityTools      = errors.New("tools")',
    'err = fmt.Errorf("%w %w", errCapabilities, errors.Join(errs...))',
    'return strings.Contains(chatTemplate, "tools") || strings.Contains(chatTemplate, "tool_call")',
    'if slices.Contains(v, "tools") {',
    'if slices.Contains(v, "suffix") {',
    "if builtinParser.HasToolSupport() {",
    "for _, c := range m.Config.Capabilities {",
    "func shouldPreferChatTemplate(",
    "if hasMoreCapabilities(chatTemplateCaps, goTemplateCaps) {",
    'slog.Info("template selection",',
    "Name:           n.String(),",
  ]) assert(images.includes(needle), needle);
  // The order that decides which prompt source is reported: renderer and parser first, then harmony, the Go template and the GGUF template.
  assert(/case m\.Config\.Renderer != "" && m\.Config\.Parser != "":\s+return "renderer_parser"[\s\S]+case usesHarmony:\s+return "harmony"\s+case shouldUseGoTemplate\(m\):\s+return "go_template"\s+case m\.HasChatTemplate:\s+return "gguf_chat_template"/.test(images));
  const routes = source("server__routes.go");
  for (const needle of [
    "if len(req.Tools) > 0 {\n\t\tcaps = append(caps, model.CapabilityTools)",
    'return nil, nil, nil, fmt.Errorf("%s %w", m.Name, err)',
    "case errors.Is(err, errCapabilities), errors.Is(err, errRequired), errors.Is(err, manifest.ErrNoCompatibleManifest):\n\t\treturn http.StatusBadRequest, err.Error()",
    'c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("%q does not support thinking", req.Model)})',
    'c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("%q does not support chat", req.Model)})',
    'c.JSON(http.StatusBadRequest, gin.H{"error": fmt.Sprintf("%q does not support generate", req.Model)})',
    "if req.Suffix != \"\" {\n\t\tcaps = append(caps, model.CapabilityInsert)",
    'return http.StatusNotFound, fmt.Sprintf("model %q not found, try pulling it first", name)',
    "return m != nil && (m.Config.Renderer != \"\" || m.Config.Parser != \"\" || shouldUseHarmony(m) || shouldUseGoTemplate(m))",
    "resp.TemplateSource = m.templateSource()",
  ]) assert(routes.includes(needle), needle);
  // The capability check sits before the scheduler call that loads the model.
  const schedule = routes.slice(routes.indexOf("func (s *Server) scheduleRunnerForModel("));
  assert(schedule.indexOf("m.CheckCapabilities(caps...)") > 0 && schedule.indexOf("m.CheckCapabilities(caps...)") < schedule.indexOf("s.sched.getRunner("));
  assert(source("server__sched.go").includes("logTemplateSelection(req.model)"));
  assert(source("server__model_list.go").includes("summary.Capabilities = m.publicCapabilities()"));
  const config = source("envconfig__config.go");
  assert(config.includes('GoTemplate = BoolWithDefault("OLLAMA_GO_TEMPLATE")') && config.includes('"Enable Modelfile TEMPLATE based rendering when available"'));
  assert(source("openai__openai.go").includes('case http.StatusBadRequest:\n\t\tetype = "invalid_request_error"'));
  assert(source("anthropic__anthropic.go").includes('case http.StatusBadRequest:\n\t\tetype = "invalid_request_error"'));
  const relaxed = (file, name) => { const text = source(file); const start = text.indexOf(`func ${name}(`); return text.slice(start, text.indexOf("\nfunc ", start + 10)).includes('c.Set("relax_thinking", true)'); };
  assert(relaxed("middleware__openai.go", "ResponsesMiddleware") && relaxed("middleware__anthropic.go", "AnthropicMessagesMiddleware") && !relaxed("middleware__openai.go", "ChatMiddleware"));
  const cmd = source("cmd__cmd.go");
  assert(cmd.includes('rows = append(rows, []string{"", "template source", resp.TemplateSource})') && cmd.includes('tableRender("Capabilities"') && cmd.includes('showCmd.Flags().Bool("modelfile", false, "Show Modelfile of a model")'));
  const parser = source("parser__parser.go");
  assert(parser.includes('case "from", "license", "template", "system", "adapter", "draft", "renderer", "parser", "parameter", "message", "requires", "capability":'));
  assert(source("server__create.go").includes("if !model.Capability(capability).IsValid() {") && source("types__model__capability.go").includes('CapabilityTools      = Capability("tools")'));
  assert(doc("ollama-python-_types.py.txt").includes("return f'{self.error} (status code: {self.status_code})'"));
  assert(doc("ollama-js-utils.ts.txt").includes("public status_code: number,") && doc("ollama-js-utils.ts.txt").includes("this.name = 'ResponseError'"));
  assert.deepEqual(rows(tables[4]).map((row) => row[0]), ["`does not support tools`", "`does not support thinking`", "`does not support chat`", "`does not support generate`", "`does not support insert`"]);
  for (const claim of ["The server answers with HTTP 400 before it loads anything.", "the check runs before the model is loaded", "`go_template`, `gguf_chat_template`, `renderer_parser`, `renderer`, `parser` or `harmony`", "In 0.40.19 both answers come from the same function.", "If the server runs with `OLLAMA_GO_TEMPLATE=1`", "The OpenAI Responses route and the Anthropic route drop the setting instead of failing"]) assert(flat.includes(claim), claim);
});

test("version history comes from the release tags and release pages", () => {
  const features = new Map(saved(/^features-by-tag-\d+\.json$/).flatMap((file) => file.rows).map((row) => [row.tag, row]));
  const changed = (key, before, after) => assert(features.get(before)[key] === "n" && features.get(after)[key] === "Y", `${key} first appears in ${after}`);
  assert(features.get("v0.2.6").errText === "Y" && features.get("v0.2.6").capTools === "Y" && features.get("v0.2.6").goTools === "Y");
  changed("showCaps", "v0.6.3", "v0.6.4");
  changed("apiCaps", "v0.6.3", "v0.6.4");
  changed("parserCaps", "v0.11.11", "v0.12.0");
  changed("configCaps", "v0.11.11", "v0.12.0");
  changed("mfRenderer", "v0.11.11", "v0.12.0");
  changed("ggufChatTpl", "v0.24.0", "v0.30.0");
  changed("preferChat", "v0.24.0", "v0.30.0");
  changed("goTplEnv", "v0.24.0", "v0.30.0");
  changed("selectionLog", "v0.30.0", "v0.30.2");
  changed("mfCapability", "v0.35.0", "v0.35.1");
  const pins = new Map(JSON.parse(read("version-pins.json")).rows.map((row) => [row.tag, row]));
  assert.deepEqual([pins.get("v0.5.1").scheduleRunnerNameArgument, pins.get("v0.5.2").scheduleRunnerNameArgument], [["req.Model"], ["name.String()"]]);
  assert(!pins.get("v0.40.6").showTemplateSourceRow && pins.get("v0.40.7").showTemplateSourceRow && pins.get("v0.40.7").apiTemplateSource);
  const published = (tag) => /PUBLISHED: (\S+)/.exec(read(`docs/release-${tag}.txt`))[1];
  assert(published("v0.3.0").startsWith("2024-07") && published("v0.5.2").startsWith("2024-12") && published("v0.6.4").startsWith("2025-04") && published("v0.12.0").startsWith("2025-09") && published("v0.40.7").startsWith("2026-10"));
  const dates = JSON.parse(read("issues/v0.30.0-dates.json"));
  assert(dates.final.startsWith("2026-06-01") && dates.releasePublishedAt.startsWith("2026-05-13"));
  assert(doc("release-v0.40.7.txt").includes("`ollama show` now reports which renderer and parser a model uses and where its chat template comes from"));
  assert(doc("release-v0.6.4.txt").includes("`/api/show` will now include model capabilities"));
  assert(doc("d10-ollama-blog-tool-support.txt").includes("July 25, 2024") && doc("release-v0.3.0.txt").includes("## Tool support"));
  const versions = rows(tables[5]);
  assert.deepEqual(versions.map((row) => row[1]), ["July 2024", "December 2024", "April 2025", "September 2025", "June 2026", "October 2026", "November 2026"]);
  for (const claim of ["Releases before 0.5.2, which came out in December 2024, printed the name exactly as you typed it.", "The Capabilities section exists from Ollama 0.6.4, released in April 2025", "from 0.40.7 the Model section gains a `template source` row", "0.12.0, with the Modelfile instruction from 0.35.1", "except 0.30.0, whose final build is dated June 2026"]) assert(flat.includes(claim), claim);
});

test("the model table matches the registry files and the ollama.com badges", () => {
  const derived = JSON.parse(read("registry/derived-capabilities.json")).rows;
  assert.equal(derived.length, 44);
  assert(derived.every((row) => row.agreesWithBadge === true), "Every derived result agrees with the ollama.com badge");
  const groups = [
    { refs: ["llama3:latest", "llama3:8b", "llama2:latest"], tools: false, names: ["`llama3:latest`", "`llama3:8b`", "`llama2`"] },
    { refs: ["gemma3:270m", "gemma3:1b", "gemma3:4b", "gemma3:12b", "gemma3:27b", "gemma3:12b-it-qat", "gemma3:latest", "gemma3n:e4b", "gemma2:9b"], tools: false, names: ["`gemma3`", "270m, 1b, 4b, 12b, 27b and 12b-it-qat", "`gemma3n:e4b`", "`gemma2:9b`"] },
    { refs: ["phi4:latest", "phi3:mini", "qwen:latest"], tools: false, names: ["`phi4`", "`phi3:mini`", "`qwen:latest`"] },
    { refs: ["llava:latest", "dolphin3:latest", "tinyllama:latest", "codellama:latest", "deepseek-coder:6.7b"], tools: false, names: ["`llava`", "`dolphin3`", "`tinyllama`", "`codellama`", "`deepseek-coder:6.7b`"] },
    { refs: ["deepseek-r1:1.5b", "deepseek-r1:7b", "deepseek-r1:8b", "deepseek-r1:14b", "deepseek-r1:32b", "deepseek-r1:70b", "deepseek-r1:latest"], tools: true, onlyGguf: true, names: ["`deepseek-r1`", "1.5b, 7b, 8b, 14b, 32b and 70b"] },
    { refs: ["deepseek-r1:671b"], tools: true, both: true, names: ["`deepseek-r1:671b`"] },
    { refs: ["llama3.1:8b", "llama3.2:3b", "qwen2.5:7b", "qwen2.5-coder:7b", "qwen3:8b", "qwen3:latest", "phi4-mini:latest"], tools: true, both: true, names: ["`llama3.1:8b`", "`llama3.2:3b`", "`qwen2.5:7b`", "`qwen2.5-coder:7b`", "`qwen3:8b`", "`phi4-mini`"] },
    { refs: ["mistral:latest", "mistral-nemo:latest", "hermes3:8b", "gpt-oss:20b"], tools: true, goOnly: true, names: ["`mistral`", "`mistral-nemo`", "`hermes3:8b`", "`gpt-oss:20b`"] },
    { refs: ["gemma4:latest", "qwen3.5:latest", "qwen3-coder:latest", "functiongemma:latest"], tools: true, parser: true, names: ["`gemma4`", "`qwen3.5`", "`qwen3-coder`", "`functiongemma`"] },
  ];
  const byRef = new Map(derived.map((row) => [row.ref, row]));
  const table = rows(tables[2]);
  assert.deepEqual(groups.flatMap((group) => group.refs).sort(), [...byRef.keys()].filter((ref) => ref !== "nomic-embed-text:latest").sort(), "Every checked chat tag is in the table");
  groups.forEach((group, index) => {
    const [cell, origin, verdict] = table[index];
    for (const name of group.names) assert(cell.includes(name), `${name} in row ${index + 1}`);
    assert.equal(verdict.startsWith("Yes"), group.tools);
    for (const ref of group.refs) {
      const row = byRef.get(ref);
      assert.equal(row.toolsDerived0_40_19, group.tools, ref);
      if (!group.tools) assert(row.goTemplate !== "tools" && row.ggufChatTemplate !== "tools" && !row.parser, `${ref} has no tool handling`);
      if (group.onlyGguf) assert(row.goTemplate === "no tools" && row.ggufChatTemplate === "tools" && row.templateSource === "gguf_chat_template" && row.toolsDerivedBefore0_30 === false, ref);
      if (group.both) assert(row.goTemplate === "tools" && row.ggufChatTemplate === "tools", ref);
      if (group.goOnly) assert(row.goTemplate === "tools" && row.ggufChatTemplate !== "tools", ref);
      if (group.parser) assert(row.parser && row.templateSource === "renderer_parser", ref);
    }
    if (group.onlyGguf) assert(origin === "Only the template inside the GGUF file" && verdict === "Yes, since 0.30.0");
  });
  const embedding = byRef.get("nomic-embed-text:latest");
  assert(embedding.embedding && !embedding.toolsDerived0_40_19 && embedding.ollamaComBadges.includes("embedding"));
  assert.equal(ledger.registryCheck.tags, 44);
  assert.equal(ledger.registryCheck.agreesWithOllamaComBadges, 44);
  for (const claim of ["For 44 tags I read the manifest, the Go template and the template inside the GGUF file", "It is not output from a running server.", "All 44 results match the capability badges that ollama.com showed for the same tags on the same day"]) assert(flat.includes(claim), claim);
});

test("documentation statements match the saved pages", () => {
  assert(source("docs__template.mdx").includes("Tools support can be added to a model by adding a `{{ .Tools }}` node to the template."));
  assert(flat.includes('tool support "can be added to a model by adding a `{{ .Tools }}` node to the template"'));
  const modelfile = source("docs__modelfile.mdx");
  assert(modelfile.includes("Adds a capability to a GGUF or MLX model without removing inherited or inferred capabilities.") && !/RENDERER|PARSER/.test(modelfile));
  assert(flat.includes('adds "a capability to a GGUF or MLX model"') && flat.includes("These two instructions are missing from the Modelfile reference"));
  const context = source("docs__context-length.mdx");
  for (const needle of ["< 24 GiB VRAM: 4k context", "should be set to at least 64000 tokens", "OLLAMA_CONTEXT_LENGTH=64000 ollama serve", "Change the slider in the Ollama app under settings"]) assert(context.includes(needle), needle);
  assert(flat.includes('says agents and coding tools "should be set to at least 64000 tokens"'));
  assert(source("docs__integrations__opencode.mdx").includes("OpenCode requires a context length of 64k or higher."));
  assert(source("docs__api__errors.mdx").includes("`400`: Bad Request"));
  assert(doc("d04-n8n-ai-agent.txt").includes("You must connect at least one tool sub-node to an AI Agent node."));
  assert(doc("d21-n8n-basic-llm-chain.txt").includes("Use the Basic LLM Chain node to set the prompt that the model will use"));
  const webui = doc("d13-openwebui-tools-a.txt");
  for (const needle of ["Native (Agentic) Mode is the default.", "Legacy Mode is unsupported", "In Native Mode, every request sent from the chat interface carries the definitions of all enabled built-in tools", "The Builtin Tools capability can be toggled on or off for each model in the Workspace > Models editor", "set the model's Function Calling to Legacy , which sends no built-in tools"]) assert(webui.includes(needle), needle);
  assert(doc("d07-opencode-models.txt").includes("reads context, vision, and tool-use capabilities from Ollama"));
  assert(doc("d17-openclaw-ollama-discovery.txt").includes("Best-effort /api/show reads contextWindow , num_ctx Modelfile parameters, and capabilities (vision/tools/thinking)"));
  assert(doc("d16-openclaw-ollama-troubleshooting.txt").includes("compat.supportsTools: false"));
  const zed = doc("d18-zed-use-a-local-model-raw.md");
  assert(zed.includes('"supports_tools": true') && zed.includes("By default, Zed uses `4096` tokens."));
});

test("quoted replies and report details match the saved GitHub issues", () => {
  const capabilities = issue("ollama__ollama-16969");
  assert(read("issues/ollama__ollama-16969.txt").replace(/\r/g, "").includes(blocks[2].code), "Capabilities output from issue 16969");
  assert(capabilities.includes("Ollama version: 0.30.11") && capabilities.includes("STATE: closed / completed") && capabilities.includes("CLOSED: 2026-09-10"));
  assert(capabilities.includes("`GET /api/tags` reports only:"));
  assert(issue("ollama__ollama-8517").includes("Tool calling is a function of the model template, not the ollama binary.") && /COMMENT rick-github \(COLLABORATOR\) 2025-01-27/.test(issue("ollama__ollama-8517")));
  const hf = issue("ollama__ollama-13768");
  assert(hf.includes("CREATED: 2026-01-18") && hf.includes("translate the Jinja template") && hf.includes("to a [Go template]"));
  const llama = issue("ollama__ollama-5967");
  assert(llama.includes("CREATED: 2024-07-26") && llama.includes("ollama._types.ResponseError: llama3.1:70b does not support tools") && llama.includes("The initial release of the llama3.1 models didn't have a template that supported tools, if you re-pull it you should get the update."));
  const coder = issue("ollama__ollama-12344");
  assert(coder.includes("TITLE: ollama 0.12.0 - qwen3-coder does not support tools") && coder.includes("CREATED: 2025-09-19") && coder.includes("2025-09-20T11:55:39Z Models are updated.") && coder.includes("echo RENDERER qwen3-coder >> Modelfile") && coder.includes("echo PARSER qwen3-coder >> Modelfile"));
  const dropped = issue("ollama__ollama-15810");
  assert(dropped.includes("STATE: open") && dropped.includes("RENDERER qwen3.5") && dropped.includes("it throws an error saying it does not support tools"));
  assert(issue("ollama__ollama-15857").includes("Failing tool use for local models is generally caused by a context buffer that is too small."));
  const weak = issue("ollama__ollama-19779");
  assert(weak.includes("qwen2.5-coder does support tools, it's just not good at it. Using a different model is recommended.") && weak.includes("`qwen2.5-coder:7b`") && weak.includes("plain text JSON"));
  const n8n = issue("n8n-io__n8n-10729");
  assert(n8n.includes("not all Models support using tools so you would need to find one that supports the tools you are using") && n8n.includes("COMMENT Joffcom (MEMBER)") && n8n.includes("status_code: 400") && n8n.includes("ResponseError: llama3.1-8B-Meta:latest does not support tools"));
  for (const quote of ['"Tool calling is a function of the model template, not the ollama binary."', '"Models are updated."', '"Failing tool use for local models is generally caused by a context buffer that is too small."', '"qwen2.5-coder does support tools, it\'s just not good at it. Using a different model is recommended."', '"not all Models support using tools so you would need to find one that supports the tools you are using"']) assert(flat.includes(quote), quote);
  const search = saved(/^gh-search-issues-\d+\.json$/).pop();
  assert.equal(search.results.find((result) => result.phrase === "does not support tools").total, 58);
  assert(search.checkedAt.startsWith("2026-11-28") && flat.includes("found 58 issues and pull requests that contain the phrase"));
});

const require = createRequire(import.meta.url);
function loadLocal(path, overrides = {}) {
  const text = readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
  const compiled = ts.transpileModule(text, {
    fileName: path, reportDiagnostics: true,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
  });
  assert.equal(compiled.diagnostics?.length ?? 0, 0);
  const record = { exports: {} };
  const allowed = new Set(["react", "react/jsx-runtime", "lucide-react", "react-markdown", "remark-gfm", "rehype-raw", "rehype-sanitize", "rehype-slug"]);
  new Function("require", "module", "exports", compiled.outputText)((name) => {
    if (Object.hasOwn(overrides, name)) return overrides[name];
    assert(allowed.has(name), `Unexpected renderer dependency ${name}`);
    return require(name);
  }, record, record.exports);
  return record.exports;
}
const siteConfig = { url: ledger.website, name: "ByteVerse" };
const imageSeo = loadLocal("src/lib/image-seo.ts", { "@/lib/config": { siteConfig } });
const { MarkdownRenderer } = loadLocal("src/components/markdown-renderer.tsx", {
  "@/lib/image-seo": imageSeo,
  "@/lib/config": { siteConfig },
  "@/components/copy-button": loadLocal("src/components/copy-button.tsx"),
  "@/components/code-playground": { CodePlayground() { throw new Error("This guide must not show a browser Run button"); } },
});
const rendered = renderToStaticMarkup(createElement(MarkdownRenderer, { content, currentSlug: ledger.slug }));
const document = parseDocument(rendered);
const all = (root, predicate) => DomUtils.findAll(predicate, root.children ?? []);
const one = (root, predicate) => { const matches = all(root, predicate); assert.equal(matches.length, 1); return matches[0]; };

test("metadata, slug and measured article figures are consistent without invented SEO metrics", () => {
  assert.equal(ledger.slug, "ollama-does-not-support-tools");
  assert.match(ledger.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  assert(!/20\d\d/.test(ledger.slug), "Fix guides use a slug without a year");
  assert.equal(ledger.targeting.author, "Ali Rehman");
  assert(ledger.targeting.title.length <= 60);
  assert(`${ledger.targeting.metaTitle} | ByteVerse`.length <= 60);
  assert(ledger.targeting.metaDescription.length >= 120 && ledger.targeting.metaDescription.length <= 160);
  assert(ledger.targeting.excerpt.length <= 300);
  assert.equal(ledger.targeting.summary.split("|").length, 3);
  for (const [key, value] of Object.entries(metrics)) assert.equal(ledger.validation[key], value, key);
  assert.equal(ledger.targeting.readingTime, metrics.readingTime);
  for (const value of Object.values(ledger.metrics)) assert.equal(value, null);
  assert(!/\ufffd|\0|\bTODO\b|\bTBD\b/.test(content));
  assert(content.startsWith('**Ollama says a model "does not support tools"'), "The primary keyword opens the article");
  assert(ledger.targeting.title.toLowerCase().startsWith(ledger.research.keywordMap.primary));
  assert(ledger.targeting.metaTitle.toLowerCase().startsWith(ledger.research.keywordMap.primary));
  assert(ledger.targeting.keywords.startsWith(ledger.research.keywordMap.primary));
});

test("the real renderer preserves the tables, code blocks and the intended links", () => {
  assert.equal(all(document, (node) => node.name === "pre").length, metrics.codeBlocks);
  assert.equal(all(document, (node) => node.name === "table").length, metrics.tables);
  assert.equal(all(document, (node) => ["h1", "script", "iframe"].includes(node.name)).length, 0);
  const ids = all(document, (node) => /^h[23]$/.test(node.name)).map((node) => node.attribs.id);
  assert.equal(new Set(ids).size, ids.length);
  const links = all(document, (node) => node.name === "a");
  const internal = [...new Set(links.filter((node) => node.attribs.href?.startsWith("/")).map((node) => node.attribs.href))].sort();
  assert.deepEqual(internal, [...ledger.internalLinks].sort());
  const external = links.filter((node) => node.attribs.href?.startsWith("https://"));
  assert.deepEqual([...new Set(external.map((node) => node.attribs.href))].sort(), ledger.sources.map((item) => item.url).sort());
  assert(external.every((node) => node.attribs.rel.includes("noopener") && node.attribs.target === "_blank"));
  const code = all(document, (node) => node.name === "pre").map((node) => DomUtils.textContent(node));
  assert(code[0].includes('{"error":"registry.ollama.ai/library/gemma3:4b does not support tools"}') && code[4].includes("Invoke-RestMethod http://localhost:11434/api/show") && code[5].includes("PARAMETER num_ctx 32768"));
  const text = DomUtils.textContent(document);
  for (const literal of ['{"error":"<model> does not support tools"}', "ollama._types.ResponseError: <model> does not support tools (status code: 400)", "{{ .Tools }}", "compat.supportsTools: false"]) assert(text.includes(literal), `${literal} survives the sanitizer`);
  // The guide is written with tables and lead-in paragraphs; no list is expected in the output.
  assert.equal(all(document, (node) => ["ul", "ol", "li"].includes(node.name)).length, 0);
});

const pageSource = readFileSync(new URL("../src/app/blog/[slug]/page.tsx", import.meta.url), "utf8");
// The site-wide FAQPage schema only carries the first few visible questions.
const faqSchemaLimit = Number(pageSource.match(/mainEntity: faqs\.slice\(0, (\d+)\)/)?.[1]);

test("every visible FAQ matches the existing schema extractor exactly", () => {
  const start = pageSource.indexOf("  const faqRegex =");
  const end = pageSource.indexOf("  // Auto-extract HowTo", start);
  assert(start > 0 && end > start);
  assert.equal(faqSchemaLimit, ledger.validation.faqSchemaLimit, "FAQPage schema cap changed in page.tsx");
  const compiled = ts.transpileModule(pageSource.slice(start, end), { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  const faqs = new Function("post", `${compiled}; return faqs;`)({ content });
  const details = all(document, (node) => node.name === "details");
  const collapse = (text) => text.replace(/\s+/g, " ").trim();
  assert.equal(details.length, ledger.faq.length);
  assert.deepEqual(faqs.map((faq) => faq.question), ledger.faq);
  assert.deepEqual(details.map((node) => DomUtils.textContent(one(node, (child) => child.name === "summary"))), ledger.faq);
  assert.deepEqual(faqs.map((faq) => collapse(faq.answer)), details.map((node) => collapse(DomUtils.textContent(one(node, (child) => child.name === "p")))));
});

test("illustrations are original 1200x675 PNG files with an honest caption", async () => {
  const image = one(document, (node) => node.name === "img");
  assert.equal(image.attribs.src, ledger.images.inline);
  assert.equal(image.attribs.width, "1200");
  assert.equal(image.attribs.height, "675");
  assert(image.attribs.alt.length > 60 && !/screenshot/i.test(image.attribs.alt));
  assert.match(DomUtils.textContent(one(document, (node) => node.name === "figcaption")), /based on its source code and checked on 28 November 2026\. Diagram by ByteVerse\./);
  for (const path of [ledger.images.coverFile, ledger.images.inlineFile]) {
    const file = readFileSync(new URL(`../${path}`, import.meta.url));
    const info = await sharp(file).metadata();
    assert.deepEqual([info.width, info.height, info.format], [1200, 675, "png"]);
    assert(file.length < 200 * 1024, "Illustrations stay small");
    assert.match(path, /^public\/blog\/ollama-tools\/ollama-[a-z-]+\.png$/);
  }
  assert(content.includes("I did this without a local Ollama install, so nothing here comes from running a model myself.") && content.includes("No model was run for this article and it has no screenshots, because Ollama is not installed on my PC."));
});

if (mode === "--preview") {
  const response = await fetch(`${ledger.website}/blog/ollama-pull-model-manifest-error`, { signal: AbortSignal.timeout(60000) });
  assert.equal(response.status, 200);
  const liveDocument = parseDocument(await response.text());
  const styles = all(liveDocument, (node) => node.name === "link" && node.attribs.rel === "stylesheet")
    .map((node) => new URL(node.attribs.href, ledger.website).href);
  assert(styles.length > 0);
  const bodyClass = one(liveDocument, (node) => node.name === "body").attribs.class ?? "";
  const element = createElement;
  const page = element("html", { lang: "en" },
    element("head", null,
      element("meta", { charSet: "utf-8" }),
      element("meta", { name: "viewport", content: "width=device-width, initial-scale=1" }),
      element("meta", { name: "robots", content: "noindex,nofollow" }),
      element("meta", { name: "description", content: ledger.targeting.metaDescription }),
      element("base", { href: `${ledger.website}/` }),
      element("title", null, `${ledger.targeting.metaTitle} | ByteVerse Draft`),
      ...styles.map((href) => element("link", { key: href, rel: "stylesheet", href })),
      element("style", null, "html{scroll-behavior:auto}main{width:100%;min-width:0}h1{overflow-wrap:anywhere;letter-spacing:0}.preview-cover{width:100%;height:auto;aspect-ratio:16/9;object-fit:contain}"),
    ),
    element("body", { className: bodyClass },
      element("header", { className: "border-b border-border" },
        element("nav", { className: "mx-auto max-w-4xl px-4 py-4 flex items-center justify-between gap-4", "aria-label": "Preview navigation" },
          element("a", { href: ledger.website, className: "font-bold text-xl" }, "ByteVerse"),
          element("span", { className: "text-sm text-muted-foreground" }, "Local draft"),
        ),
      ),
      element("main", { className: "mx-auto max-w-3xl px-4 sm:px-6 py-8" },
        element("article", null,
          element("p", { className: "text-sm text-primary mb-4" }, "Tech Guides"),
          element("h1", { className: "text-3xl sm:text-4xl font-extrabold leading-tight mb-6" }, ledger.targeting.title),
          element("p", { className: "text-lg text-muted-foreground leading-relaxed mb-6" }, ledger.targeting.excerpt),
          element("p", { className: "text-sm text-muted-foreground mb-8" }, `${ledger.targeting.author} | November 28, 2026 | ${ledger.targeting.readingTime}`),
          element("figure", { className: "mb-10" },
            element("img", { src: ledger.images.cover, alt: "Mock-up of a chat request with tools and the Ollama reply: HTTP 400, does not support tools", width: 1200, height: 675, className: "preview-cover rounded-lg" }),
            element("figcaption", { className: "text-sm text-muted-foreground mt-3" }, "Illustration: ByteVerse"),
          ),
          element("div", { dangerouslySetInnerHTML: { __html: rendered } }),
        ),
      ),
    ),
  );
  const directory = new URL("../../.byteverse-ollama-tools-preview/", import.meta.url);
  mkdirSync(directory, { recursive: true });
  const output = new URL("index.html", directory);
  writeFileSync(output, `<!DOCTYPE html>${renderToStaticMarkup(page)}`, "utf8");
  const { chromium } = await import("@playwright/test");
  const browser = await chromium.launch({ channel: "msedge", headless: true, ignoreDefaultArgs: ["--hide-scrollbars"] });
  const results = [];
  try {
    for (const [width, theme] of [[320, "light"], [375, "light"], [375, "dark"], [768, "light"], [1440, "light"]]) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: theme, reducedMotion: "reduce", serviceWorkers: "block" });
      try {
        await context.route("**/*", (route) => {
          const requestUrl = new URL(route.request().url());
          const local = requestUrl.protocol === "file:";
          const asset = requestUrl.origin === ledger.website && /\.(css|woff2?|jpg|png|webp)$/.test(requestUrl.pathname);
          return local || asset ? route.continue() : route.abort("blockedbyclient");
        });
        const preview = await context.newPage();
        const pageErrors = [];
        preview.on("pageerror", (error) => pageErrors.push(error.message));
        await preview.goto(output.href, { waitUntil: "load" });
        await preview.evaluate((dark) => document.documentElement.classList.toggle("dark", dark), theme === "dark");
        const geometry = await preview.evaluate(async () => {
          await document.fonts.ready;
          const images = [...document.querySelectorAll("img")];
          await Promise.all(images.map((image) => image.decode()));
          const bounds = ["main", "article", "h1", ".blog-content", ".blog-content pre"].map((selector) => {
            const rect = document.querySelector(selector).getBoundingClientRect();
            return { selector, left: rect.left, right: rect.right, width: rect.width, height: rect.height };
          });
          const scrollers = [...document.querySelectorAll("table")].map((table) => {
            const parent = table.parentElement;
            parent.scrollLeft = parent.scrollWidth;
            const result = { width: parent.clientWidth, content: parent.scrollWidth, scroll: parent.scrollLeft };
            parent.scrollLeft = 0;
            return result;
          });
          return { overflow: document.documentElement.scrollWidth - innerWidth, bounds, images: images.length, scrollers };
        });
        assert(geometry.overflow <= 1, `${width}: horizontal page overflow`);
        assert.equal(geometry.images, 2);
        for (const bound of geometry.bounds) assert(bound.width > 0 && bound.height > 0 && bound.left >= -1 && bound.right <= width + 1, `${width}: ${bound.selector} is hidden or overflows`);
        assert.equal(geometry.scrollers.length, metrics.tables);
        for (const scroll of geometry.scrollers) if (scroll.content > scroll.width + 1) assert(scroll.scroll > 0, "An overflowing table must scroll");
        const question = preview.locator("details").first().locator("summary");
        await question.focus();
        await preview.keyboard.press("Enter");
        assert.equal(await preview.locator("details").first().evaluate((node) => node.open), true);
        await preview.evaluate(() => window.scrollTo(0, 0));
        await preview.screenshot({ path: fileURLToPath(new URL(`preview-${width}-${theme}.png`, directory)) });
        if (width === 375 && theme === "light") {
          await preview.locator(".blog-content table").nth(2).scrollIntoViewIfNeeded();
          await preview.screenshot({ path: fileURLToPath(new URL("preview-375-table.png", directory)) });
          await preview.locator(".blog-content img").scrollIntoViewIfNeeded();
          await preview.screenshot({ path: fileURLToPath(new URL("preview-375-diagram.png", directory)) });
          await preview.locator(".blog-content pre").first().scrollIntoViewIfNeeded();
          await preview.screenshot({ path: fileURLToPath(new URL("preview-375-code.png", directory)) });
        }
        if (width === 1440) {
          await preview.locator(".blog-content table").nth(2).scrollIntoViewIfNeeded();
          await preview.screenshot({ path: fileURLToPath(new URL("preview-1440-table.png", directory)) });
        }
        assert.deepEqual(pageErrors, []);
        results.push({ width, theme, overflow: geometry.overflow, images: geometry.images, tables: geometry.scrollers.length, faqKeyboard: "pass" });
      } finally { await context.close(); }
    }
  } finally { await browser.close(); }
  console.log(JSON.stringify({ preview: output.href, results, scope: "Static noindex article preview using existing renderer and public CSS. No production scripts or database writes." }));
}

if (mode === "--live") {
  assert(ledger.publication.publishedAt, "Record an approved publication before live verification");
  const articleUrl = `${ledger.website}/blog/${ledger.slug}`;
  test("live article metadata, schema and body match the approved draft", async () => {
    const response = await fetch(articleUrl, { signal: AbortSignal.timeout(60000) });
    assert.equal(response.status, 200);
    const live = parseDocument(await response.text());
    const meta = (attribute, value) => all(live, (node) => node.name === "meta" && node.attribs[attribute] === value)[0]?.attribs.content;
    assert.equal(DomUtils.textContent(one(live, (node) => node.name === "h1")), ledger.targeting.title);
    assert.equal(DomUtils.textContent(one(live, (node) => node.name === "title")), `${ledger.targeting.metaTitle} | ByteVerse`);
    assert.equal(meta("name", "description"), ledger.targeting.metaDescription);
    assert.equal(all(live, (node) => node.name === "link" && node.attribs.rel === "canonical")[0]?.attribs.href, articleUrl);
    assert.equal(meta("property", "article:published_time"), ledger.publication.publishedAt);
    assert.equal(meta("name", "robots")?.includes("noindex") ?? false, false);
    assert.equal(meta("property", "og:image"), ledger.images.cover);
    const schemas = all(live, (node) => node.name === "script" && node.attribs.type === "application/ld+json").flatMap((node) => {
      const schema = JSON.parse(DomUtils.textContent(node));
      return schema["@graph"] ?? [schema];
    });
    assert.deepEqual(schemas.find((schema) => schema["@type"] === "FAQPage")?.mainEntity.map((entity) => entity.name), ledger.faq.slice(0, faqSchemaLimit));
    const article = schemas.find((schema) => schema["@type"] === "BlogPosting");
    assert.equal(article?.author?.name, ledger.targeting.author);
    assert.equal(article?.datePublished, ledger.publication.publishedAt);
    assert.equal(all(live, (node) => node.name === "table").length, metrics.tables);
    assert.equal(all(live, (node) => node.name === "details").length, ledger.faq.length);
    for (const href of ledger.internalLinks) assert(all(live, (node) => node.name === "a" && node.attribs.href === href).length > 0);
    const body = DomUtils.textContent(all(live, (node) => node.attribs?.class?.split(" ").includes("blog-content"))[0]);
    for (const sentence of ["The long name is not a link you need to open.", "Only the template inside the GGUF file", "{{ .Tools }}"]) assert(body.includes(sentence), sentence);
  });
}
