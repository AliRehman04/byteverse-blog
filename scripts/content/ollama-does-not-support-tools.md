**Ollama says a model "does not support tools" when an app sends a list of tools with a chat request and nothing in the model's packaging tells Ollama how to handle them. The server answers with HTTP 400 before it loads anything. Run `ollama show` on the model: if `tools` is missing under Capabilities, update Ollama, pick a model that lists it, or stop the app from sending tools.**

For this guide I traced the check through the code of Ollama 0.40.19, the release of 26 November 2026, and through older tags back to 0.2.6. I also read the public registry files of 44 popular model tags to see how each one is packaged. I did this without a local Ollama install, so nothing here comes from running a model myself.

One finding changes the usual advice. Since Ollama 0.30.0 a model can also get tool support from the chat template stored inside its GGUF file. That is why the smaller `deepseek-r1` tags, which failed this check on older versions, pass it today. Guides written before that change still list them as unsupported.

## What the message says and where it comes from

The Ollama server writes this text itself. On its own API, the answer to `/api/chat` is HTTP 400 with one line of JSON:

```json
{"error":"registry.ollama.ai/library/gemma3:4b does not support tools"}
```

The long name is not a link you need to open. `registry.ollama.ai` is the default registry, `library` is the folder for official models, and Ollama simply prints the full name of the model you asked for. A model from somewhere else keeps its own prefix, such as `hf.co/` for Hugging Face.

Two facts explain when you see it. The request has to carry a `tools` list, so a plain chat with the same model still works. And the check runs before the model is loaded, so memory, GPU and context size play no part in this error.

Every app passes on the same sentence in its own wrapper:

| Where you see it | What arrives |
|---|---|
| Ollama API, `/api/chat` | `{"error":"<model> does not support tools"}` with status 400 |
| OpenAI-compatible API, `/v1/chat/completions` | The same text in `error.message`, with `"type":"invalid_request_error"` |
| Anthropic-compatible API, `/v1/messages` | The same text in `error.message`, also `invalid_request_error` |
| Python library | `ollama._types.ResponseError: <model> does not support tools (status code: 400)` |
| JavaScript library | `ResponseError: <model> does not support tools` with `status_code: 400` |

The JavaScript form is the one an n8n log shows in n8n issue #10729. Releases before 0.5.2, which came out in December 2024, printed the name exactly as you typed it. Issue #5967 has `llama3.1:70b does not support tools`. It is the same check.

This is a common report. On 28 November 2026, a search of the Ollama repository on GitHub found 58 issues and pull requests that contain the phrase.

## Check what your model reports

Ask Ollama what it thinks the model can do:

```bash
ollama show deepseek-r1:32b
```

Near the end of the output is a Capabilities section. This one was posted by a user of Ollama 0.30.11 in issue #16969:

```txt
Capabilities
  tools
  thinking
  completion
```

If `tools` is in that list, the model passes the check. If it is missing, every request that carries tools gets the 400 answer, whatever the prompt says.

The API returns the same list in a `capabilities` field, which is easier to use in a script:

```bash
curl http://localhost:11434/api/show -d '{"model":"deepseek-r1:32b"}'
```

In PowerShell, this prints only the list:

```powershell
(Invoke-RestMethod http://localhost:11434/api/show -Method Post -ContentType 'application/json' -Body '{"model":"deepseek-r1:32b"}').capabilities
```

Two version notes apply. The Capabilities section exists from Ollama 0.6.4, released in April 2025, so an older install shows nothing here. And from 0.40.7 the Model section gains a `template source` row, plus `renderer` and `parser` rows when a model uses them. That row matters in the next section.

Apps that list your models usually call `/api/tags` instead, and it returns capabilities too. On 0.30.11 that list left out `tools` for `deepseek-r1` while `ollama show` included it, which is what issue #16969 reported. The issue was closed as completed in September 2026. In 0.40.19 both answers come from the same function.

## Where the tools capability comes from

Ollama does not test whether a model is good at calling tools. It looks for signs of tool handling in four places:

| Source | What Ollama looks for | Read since |
|---|---|---|
| Go template, the `TEMPLATE` of a Modelfile | The template uses the `.Tools` variable | July 2024, announced with 0.3.0 |
| Chat template stored inside the GGUF file | The template text contains `tools` or `tool_call` | 0.30.0, June 2026 |
| Built-in parser for a model family | The parser named in the model's config handles tool calls | 0.12.0, September 2025 |
| Declared capability | The model's config lists `tools`, for example through `CAPABILITY tools` | 0.12.0, with the Modelfile instruction from 0.35.1 |

Only one prompt source is active for a model. A built-in renderer or parser always wins. Otherwise, when a model has both a Go template and a template inside the GGUF file, Ollama keeps the Go template by default. It switches to the embedded one when that offers more capabilities, such as tool handling the Go template lacks, or handles tool results more completely.

The `template source` row tells you which one won: `go_template`, `gguf_chat_template`, `renderer_parser`, `renderer`, `parser` or `harmony`. After any successful load, the server log also has a line containing `template selection` that lists what each source offers. The [guide to the llama runner error](/blog/ollama-llama-runner-process-has-terminated) shows where that log is on each system.

One setting can undo the second row. If the server runs with `OLLAMA_GO_TEMPLATE=1`, Ollama uses Go templates whenever a model has one and ignores the embedded template. A model that depends on its GGUF template then loses `tools` again.

![Diagram of the four places where Ollama looks for tool support: the Go template, the chat template inside the GGUF file, a built-in parser and a declared capability, followed by the check that returns HTTP 400 when none of them matches](https://www.byteverse.fyi/blog/ollama-tools/ollama-tools-capability-sources.png "Where Ollama 0.40.19 looks for tool support, based on its source code and checked on 28 November 2026. Diagram by ByteVerse.")

## Models people ask about, checked on 28 November 2026

Search suggestions for this error name the same models again and again, so I checked how they are packaged. For 44 tags I read the manifest, the Go template and the template inside the GGUF file from the public Ollama registry, then applied the rules above.

| Model tags checked | What could grant tools | Tools on 0.40.19 |
|---|---|---|
| `llama3:latest`, `llama3:8b`, `llama2` | Nothing: neither template handles tools | No |
| `gemma3` in 270m, 1b, 4b, 12b, 27b and 12b-it-qat, `gemma3n:e4b`, `gemma2:9b` | Nothing | No |
| `phi4`, `phi3:mini`, `qwen:latest` | Nothing | No |
| `llava`, `dolphin3`, `tinyllama`, `codellama`, `deepseek-coder:6.7b` | Nothing | No |
| `deepseek-r1` in 1.5b, 7b, 8b, 14b, 32b and 70b | Only the template inside the GGUF file | Yes, since 0.30.0 |
| `deepseek-r1:671b` | Go template and GGUF template | Yes |
| `llama3.1:8b`, `llama3.2:3b`, `qwen2.5:7b`, `qwen2.5-coder:7b`, `qwen3:8b`, `phi4-mini` | Go template and GGUF template | Yes |
| `mistral`, `mistral-nemo`, `hermes3:8b`, `gpt-oss:20b` | Go template | Yes |
| `gemma4`, `qwen3.5`, `qwen3-coder`, `functiongemma` | Built-in parser | Yes |

The last column is my reading of the source code applied to the registry files. It is not output from a running server. All 44 results match the capability badges that ollama.com showed for the same tags on the same day, and the `deepseek-r1:32b` result matches the user output quoted above.

The table also shows the short way out for the three names searched most. For `llama3`, the next releases `llama3.1` and `llama3.2` list tools. For `gemma3`, no size I checked does, while `gemma4` and `functiongemma` do. For `phi4`, the smaller `phi4-mini` does.

A "Yes" only means Ollama accepts the request. It says nothing about how well the model picks and fills in tools, which is covered further down.

## Fix 1: update Ollama for deepseek-r1 and imported GGUF files

Start with `ollama -v`. Ollama 0.24 and older did not read the template inside the GGUF file. The Go template of the smaller `deepseek-r1` tags has no tool handling, so those versions answer with this error for every one of them.

From 0.30.0, Ollama also reads the template inside the GGUF file, and for these tags that template contains tool-call handling. After the update, run `ollama show` again and look for `tools`. If it is still missing, pull the model again so you have the current files.

The same change helps GGUF files you bring in yourself, including ones pulled from Hugging Face with an `hf.co/` name. In January 2026, the advice in issue #13768 was to write a Go template by hand for such models. On a current version, a file whose own chat template handles tools can pass the check without that work.

An Ollama collaborator wrote in January 2025 that "Tool calling is a function of the model template, not the ollama binary." That was accurate then. Since 0.30.0 the binary decides which of two templates counts, so the version you run matters as well.

## Fix 2: switch to a model that lists tools

When neither template has tool handling, no setting adds it. `gemma3`, `llama3`, `llama2` and `phi4` are in that group in every tag I checked, so trying a bigger size of the same model changes nothing.

Ollama lists models with the capability at `ollama.com/search?c=tools`. Pull one that fits your memory, confirm it with `ollama show`, then set that exact name in your app. Check the tag you will really run, because capability is decided per tag.

An old download can also be the cause. Issue #5967, from July 2024, involved an early `llama3.1:70b` download from before the library copy had a tool template, and the collaborator's answer was to pull the tag again. In September 2025, `qwen3-coder` failed the same way on Ollama 0.12.0 until a collaborator closed issue #12344 a day later with "Models are updated." If a model that should support tools fails, run `ollama pull` on it once.

## Fix 3: repair a model you built yourself

A model made with `ollama create` can lose tools even though its base has them. What matters is which lines your Modelfile contains.

A Modelfile that starts from a library model and only adds parameters keeps the base model's template, so tools stay:

```txt
FROM qwen3
PARAMETER num_ctx 32768
```

Trouble starts when the Modelfile replaces the template. Ollama's template documentation says tool support "can be added to a model by adding a `{{ .Tools }}` node to the template". A `TEMPLATE` you wrote without that variable has no tool handling, and neither does a bare GGUF file whose own chat template lacks it.

Print what your model really uses with `ollama show --modelfile` followed by its name. Then choose the repair that fits:

**Delete your `TEMPLATE` line** if you only wanted to change parameters or the system prompt. Start from the base model with `FROM` and let it supply the template.

**Name the family's parser** when Ollama ships one. For `qwen3-coder`, a collaborator's answer in issue #12344 was a Modelfile with `FROM qwen3-coder`, `RENDERER qwen3-coder` and `PARSER qwen3-coder`. These two instructions are missing from the Modelfile reference, and issue #15810, still open, reports them being dropped for one imported model.

**Take the template published with the model** when you need a Go template. A made-up template that merely mentions `.Tools` removes the error, but the model then receives tools in a format it never learned.

**Declare the capability** as a last resort. The Modelfile reference says the `CAPABILITY` instruction adds "a capability to a GGUF or MLX model". It makes the check pass, and it does nothing to make the tool definitions reach the model in a form it understands.

## Fix 4: change what the app sends

Sometimes the model is the one you want and tools are not needed. Then the request has to stop carrying them. Where you change that depends on the app:

| App | Why its requests carry tools | What to change |
|---|---|---|
| n8n AI Agent | n8n's documentation says you must connect at least one tool to the node | Choose a model that lists tools in the Ollama Chat Model node, or use the Basic LLM Chain node for prompts that need no tools |
| Open WebUI | Native mode is the default, and every chat request carries the built-in tools | Pick another model, switch off Builtin Tools for that model in Workspace, Models, or set Function Calling to Legacy, which Open WebUI calls unsupported |
| OpenCode | A coding agent works through tools, and OpenCode reads tool support from Ollama | Select a model that lists tools; Ollama's page for OpenCode requires a 64k context |
| OpenClaw | It reads capabilities from `/api/show` and talks to Ollama's own API | Change the model, or set `compat.supportsTools: false` on that model's entry |
| Zed | Models you list by hand carry a `supports_tools` flag | Set the flag to `false` for that model, or select another one |
| Your own code | You pass a `tools` argument | Leave it out for this model, or catch the 400 and retry without it |

For n8n, the answer from the n8n team in issue #10729 still holds: "not all Models support using tools so you would need to find one that supports the tools you are using". If your agent also keeps a conversation history, the [n8n AI Agent memory guide](/blog/n8n-ai-agent-memory-guide) covers that part of the node.

Coding agents such as OpenCode and Claude Code cannot do their job without tools, because reading files and running commands are tool calls. For them the only real fix is a different model.

## When the error is gone but tools still do not run

Passing the check is the first step. Two other problems produce no error at all, and both look like a model that ignores its tools or prints a tool call as plain text.

**The context is too small.** Ollama's documentation gives 4k as the default context for GPUs with less than 24 GiB of memory, and says agents and coding tools "should be set to at least 64000 tokens". Tool definitions are long. In issue #15857 a collaborator wrote: "Failing tool use for local models is generally caused by a context buffer that is too small."

Check the CONTEXT column of `ollama ps` while the model is loaded; the [ollama ps guide](/blog/ollama-ps-explained) explains each column. Raise the value with the slider in the Ollama app's settings, or start the server with `OLLAMA_CONTEXT_LENGTH=64000`. A larger context needs more memory, and a model that no longer fits fails in a different way.

Some apps set their own value. Zed's documentation says it sends 4096 tokens by default for Ollama models unless you configure more.

**The model is weak at tools.** Issue #19779 describes `qwen2.5-coder:7b` listing `tools` and still answering with the call as text. The reply from a collaborator was: "qwen2.5-coder does support tools, it's just not good at it. Using a different model is recommended."

## Related messages from the same check

The same code produces a small family of 400 answers. Match yours against these:

| Message ends with | When Ollama sends it |
|---|---|
| `does not support tools` | A chat request carried a `tools` list and the model does not list the capability |
| `does not support thinking` | The request asked for thinking output from a model that has none. The OpenAI Responses route and the Anthropic route drop the setting instead of failing |
| `does not support chat` | A chat request went to a model that cannot generate text, usually an embedding model such as `nomic-embed-text` |
| `does not support generate` | The same situation on `/api/generate` |
| `does not support insert` | A generate request included a `suffix` and the model's template has no `.Suffix` variable |

Different texts have different causes. A 404 with "not found, try pulling it first" means the model name is not on the machine, and download failures are covered in the [pull model manifest error guide](/blog/ollama-pull-model-manifest-error). When the app cannot reach the server in the first place, the guide to [could not connect to Ollama](/blog/could-not-connect-to-ollama-app-is-it-running) applies.

## Which Ollama version changed what

| Version | Released | Change that affects this error |
|---|---|---|
| 0.3.0 | July 2024 | Tool calling announced; a model needs a Go template that uses `.Tools` |
| 0.5.2 | December 2024 | The message starts with the full registry name |
| 0.6.4 | April 2025 | `ollama show` and `/api/show` report capabilities |
| 0.12.0 | September 2025 | Built-in parsers can grant tools |
| 0.30.0 | June 2026 | The chat template inside a GGUF file can grant tools |
| 0.40.7 | October 2026 | `ollama show` adds the `template source` row |
| 0.40.19 | November 2026 | Newest release when this guide was checked |

## Frequently Asked Questions

### What does the Ollama does not support tools error mean?

Your app sent a list of tools with a chat request, and Ollama found no tool handling in the way that model is packaged. The server refuses the request with status 400 before loading the model. Plain chat with the same model keeps working, because the check only runs when tools are attached.

### Why does the error start with registry.ollama.ai?

That is the full name of the model, not a site you have to visit. Ollama stores official models under its default registry in a folder called library, and since version 0.5.2 the message prints that complete name. Nothing is wrong with your network or your download.

### Which Ollama models support tools?

On 28 November 2026 the tags I checked that list tools included llama3.1, llama3.2, qwen2.5, qwen3, mistral, phi4 mini, gemma4 and, from Ollama 0.30.0, the DeepSeek R1 tags. Llama3, llama2, gemma3 and phi4 did not. The Ollama model search has a tools filter, and ollama show confirms it on your machine.

### Does gemma3 support tools in Ollama?

No. None of the gemma3 tags I checked, from 270m to 27b, has tool handling in either of its templates, so every size returns the same error. Gemma4 and functiongemma do list tools. If you like gemma3 for writing, keep it for chat and give the agent a model that lists tools.

### Does DeepSeek R1 support tools in Ollama?

On Ollama 0.30.0 and later, yes for the check. The tool handling sits in the chat template inside the model file, which older versions did not read, so they returned the error. Update Ollama and run ollama show to confirm. Passing the check does not promise reliable tool calls from the small sizes.

### Why does n8n say the Ollama model does not support tools?

The AI Agent node always attaches at least one tool, so every request it sends to Ollama carries a tools list. If the model selected in the Ollama Chat Model node does not list the tools capability, Ollama answers with status 400 and n8n shows that text. Choose a model that lists tools.

### Can I add tool support to a model myself?

Sometimes. A model built from a library model keeps its tools if you leave the template alone. For an imported file you can supply the template or parser its authors intended. Declaring the capability by hand only silences the check. A model that was never trained to call tools will not learn it from a template.

### Does updating Ollama fix this error?

It does when the tool handling is inside the model file, as with the DeepSeek R1 tags and many imported GGUF files, because version 0.30.0 started reading that template. It does not help models such as gemma3 or llama3, where neither template has any tool handling.

### Why do tools still fail after the error is gone?

Usually the context is too small. Tool definitions take a lot of room, the default context on most consumer GPUs is 4k, and the Ollama documentation asks for at least 64000 tokens for agents. The other cause is a model that lists tools and is simply weak at using them.

## Verification Notes

Everything about the check itself, meaning the four capability sources, the template choice and the error formats, was read in the 0.40.19 tag of the Ollama repository, which was the latest release on 28 November 2026. To date each change I compared the same files across release tags from 0.2.6 to 0.40.19. Months come from the GitHub release pages, except 0.30.0, whose final build is dated June 2026.

For the model table I read the manifest, the config, the Go template and the GGUF metadata header of 44 tags from the public Ollama registry on 28 November 2026, without downloading the weights. I applied the rules from the source code to those files in a script. The capability badges on ollama.com agreed for all 44 tags.

No model was run for this article and it has no screenshots, because Ollama is not installed on my PC. The commands are taken from the documentation and were not executed. The sample output and the quoted replies come from the GitHub issues linked below. The statements about n8n, Open WebUI, OpenCode, OpenClaw and Zed come from their own documentation as published on the same day.

## Sources and Further Reading

**Ollama documentation:** [Tool calling](https://docs.ollama.com/capabilities/tool-calling), [Template](https://docs.ollama.com/template), [Modelfile reference](https://docs.ollama.com/modelfile), [Context length](https://docs.ollama.com/context-length), [API errors](https://docs.ollama.com/api/errors), [OpenAI compatibility](https://docs.ollama.com/api/openai-compatibility), [OpenCode integration](https://docs.ollama.com/integrations/opencode) and the [tools model search](https://ollama.com/search?c=tools).

**Ollama 0.40.19 source:** [capability rules](https://github.com/ollama/ollama/blob/v0.40.19/server/images.go), [chat handler and error status](https://github.com/ollama/ollama/blob/v0.40.19/server/routes.go), [built-in parsers](https://github.com/ollama/ollama/blob/v0.40.19/model/parsers/parsers.go), [OpenAI error format](https://github.com/ollama/ollama/blob/v0.40.19/openai/openai.go), [Anthropic error format](https://github.com/ollama/ollama/blob/v0.40.19/anthropic/anthropic.go), [show command](https://github.com/ollama/ollama/blob/v0.40.19/cmd/cmd.go) and [environment settings](https://github.com/ollama/ollama/blob/v0.40.19/envconfig/config.go).

**Ollama releases:** [0.3.0 with tool support](https://github.com/ollama/ollama/releases/tag/v0.3.0), [0.6.4](https://github.com/ollama/ollama/releases/tag/v0.6.4), [0.30.0](https://github.com/ollama/ollama/releases/tag/v0.30.0), [0.40.7](https://github.com/ollama/ollama/releases/tag/v0.40.7) and the [tool support announcement](https://ollama.com/blog/tool-support).

**Client libraries:** [Python ResponseError](https://github.com/ollama/ollama-python/blob/main/ollama/_types.py) and [JavaScript ResponseError](https://github.com/ollama/ollama-js/blob/main/src/utils.ts).

**App documentation:** [n8n AI Agent node](https://docs.n8n.io/integrations/builtin/cluster-nodes/root-nodes/n8n-nodes-langchain.agent/), [n8n Basic LLM Chain](https://docs.n8n.io/integrations/builtin/cluster-nodes/root-nodes/n8n-nodes-langchain.chainllm/), [Open WebUI tools](https://docs.openwebui.com/features/extensibility/plugin/tools/), [OpenCode models](https://opencode.ai/docs/models/), [OpenClaw model discovery](https://docs.openclaw.ai/providers/ollama/model-discovery), [OpenClaw troubleshooting](https://docs.openclaw.ai/providers/ollama/troubleshooting) and [Zed local models](https://github.com/zed-industries/zed/blob/main/docs/src/ai/use-a-local-model.md).

**GitHub issues quoted above:** [#16969](https://github.com/ollama/ollama/issues/16969), [#13768](https://github.com/ollama/ollama/issues/13768), [#8517](https://github.com/ollama/ollama/issues/8517), [#5967](https://github.com/ollama/ollama/issues/5967), [#12344](https://github.com/ollama/ollama/issues/12344), [#15810](https://github.com/ollama/ollama/issues/15810), [#15857](https://github.com/ollama/ollama/issues/15857), [#19779](https://github.com/ollama/ollama/issues/19779) and [n8n #10729](https://github.com/n8n-io/n8n/issues/10729).
