---
name: keenable-mcp-monitors
description: Manages recurring web searches (Live Monitors) with the Keenable MCP tools and reads new deliveries. Use when someone wants to watch a topic over time, change a monitor or check what it found.
---

# Watch a topic (MCP)

Live Monitors belong to the signed-in organization. The Monitors tools (`create_monitor`,
`list_monitors`, `get_monitor`, `update_monitor`, `trigger_monitor`, `delete_monitor`,
`restore_monitor`, `get_deliveries`) appear only with an API key or a Keenable sign-in,
with Monitors on for the organization. Setup, keys and the query privacy rule are in the
keenable-mcp skill.

The numbered steps below are the Keenable docs' own, for the MCP route. They also name
the CLI and REST where a step needs another route. All routes:
https://docs.keenable.ai/monitors-setup.md

## Tools missing or rejected

When the Monitors tools are not in your tool list, or a call fails on authentication,
tell the user what is missing; don't edit their MCP config without asking. The fixes, in
[the keenable-mcp setup rules](../keenable-mcp/rules/setup.md):

- No key or sign-in: the user adds an `X-API-Key` header to the server config, or
  connects through `https://api.keenable.ai/mcp-oauth` and signs in.
- A `tools` parameter in the URL that names only some tools: the other ones are not
  listed, and calling them returns `unknown_tool`. The list may be narrow on purpose, so
  keep it: name the tool the task needs and ask whether the user wants to add just that
  name to `tools`, then restart the client.
- A key is set and the tools are still missing: call `get_billing` first. If it fails,
  report that error: the server is not reachable or the key is rejected (the stdio
  wrapper lists only the three base tools when it cannot reach the server). If it
  returns `account: null`, no key reached the server. If it returns an `account`, the
  tool list may be from before the connection worked: ask the user to reload the server
  or restart the client. Only when the tools are still missing after that, with no
  `tools` parameter limiting them, is Monitors likely off for the organization.

Never ask for the key in chat.

<!-- monitors-setup:start keenable-external-docs@c865e4e route=mcp -->

A Live Monitor watches the web for one topic, written in plain words, and delivers each new page about it.

Work in this order: get access, resolve the monitor, pick delivery, create or update once, subscribe if you use Events, prove a delivery arrived.

Building Monitors into the user's application? Use its SDK (0.6.0 or newer) with the application's own key: https://docs.keenable.ai/sdks.md#monitors

## Talk to the user

**Every message to the user is in the user's language:** the progress lines, the final message and every list of results. The phrases below are English examples. Translate them.

Send one short line at each step, so the user never waits in silence:

1. At once: "Setting up a Keenable Live Monitor on [topic]."
2. Before the create: "Creating it…" or "Reusing your existing one…"
3. Right after: "Your Keenable monitor is live. First results usually arrive within about a minute."
4. The first results, in the format below. Say in a few words that this first batch is what is already out there, and new pages will follow as they appear.

- No monitor ids, schedules, routes, polling details or prices unless the user asks. Asked about price: link https://docs.keenable.ai/pricing.md.
- Results always look the same, unless the user asked for another format:

```text
New on [topic]:
- [Title](url): one short hook, 12 words at most
- [Title](url): ...
```

- A run with no results: say nothing.
- A delivery with a `reason` and no results: one plain sentence, such as "This run was skipped: your Keenable credits ran out." Say "paused" only when the monitor's `status` is `paused`.

## Rules

**Your user should touch nothing.** At most they approve one sign-in in a browser.

**Never stop at a missing feature.** If your tools lack a field, a route or a delivery way, take the next way that works and finish with a working result. Tell the user only what still does not work, in one line.

- Never sign up or approve a sign-in for the user.
- Never print a key or a webhook secret into the chat. Write secrets straight to a file or secret store.
- On the key route, never write the key value into a config file or a command line. Set the `X-API-Key` header with the client's reference to `KEENABLE_API_KEY`: Claude Code `--header 'X-API-Key: ${KEENABLE_API_KEY}'` in single quotes, Codex `env_http_headers = { "X-API-Key" = "KEENABLE_API_KEY" }`, Cursor and VS Code `${env:KEENABLE_API_KEY}`. The `npx @keenable/mcp` stdio bridge sends no client headers: pass `KEENABLE_API_KEY` to its process through the client's `env` reference instead.
- Ask before you install software or edit the user's MCP config.
- Write to the user in their language, in short lines. No ids, keys, routes or other internals unless they ask.
- Stay on the route that passed the check below. A sign-in over MCP does not sign in your shell, and the other way round.
- An agent with its own AgentMail identity, or a wallet the user set up for x402, has its own route: https://docs.keenable.ai/auth.md

## Get signed-in access

Search and fetch work without it. Live Monitors and your own rate limits need a signed-in organization.

**Check by running the operation the user asked for.** A listed tool or a set variable proves nothing. For Monitors, the check is a read:

| Route | Check |
|---|---|
| MCP | `get_monitor` for a monitor the user named, else `list_monitors {"status": "active"}` |

| The check returns | It means | Do this |
|---|---|---|
| The monitor, or a list | This route can read | Check it also has what you need next: create, read deliveries. Take a missing operation from another route only if that route reads the same monitor id, so both are one organization, and no `tools` list left that operation out on purpose; else ask. An empty list proves no organization |
| `401`, or CLI exit code 3 with `type: authentication_error` | No valid credential on this route | Steps 2 to 4. If `KEENABLE_API_KEY` or `--api-key` is set, the CLI keeps sending that key: say it was rejected. MCP sign-in (step 2) and device login over REST (step 3) still work |
| `403` `monitors_not_enabled`, also as CLI exit code 3 | Monitors is off for this organization | Stop and tell the user. Another sign-in does not fix it |
| MCP answers search, but lists no Monitors tools | Keyless, a sign-in with no organization, a connector that hides them, or Monitors off. `get_billing` shows an account only when signed in to an organization | Use another route that works. Else, with no account shown and no approval yet in this session: step 2, once. Still no tools: tell the user; another sign-in does not fix it |

1. **Run the check on every route you already have.** Stop at the first that works. A `tools` list that leaves an operation out on purpose holds on every route: ask before you do it another way.
2. **MCP sign-in (OAuth). One approval, no key.**
   - Use your host's own Connect action for Keenable if it has one.
   - Otherwise add the MCP server `https://api.keenable.ai/mcp-oauth`.
   - The user approves once in the browser. Run the check again.
   - Tools missing after the approval: refresh the tool list or reconnect. Never ask for a second approval. If your host cannot sign in over MCP in this session, start at step 3 instead.
3. **Device login. One approval, no key typed.**
   - With the CLI: `keenable login --non-interactive`.
     - It prints one JSON line. Show the user `browser_url` and `verification_code`.
     - Then run the `next_step` array as an argument list. Keep it private.
   - Without the CLI: `POST https://api.keenable.ai/v1/auth/agent/code`, show the link and code, then poll `POST https://api.keenable.ai/v1/auth/agent/token`.
     - The token answer holds the key. Write it straight to a file. Never echo it.
   - Run the check again. Steps: https://docs.keenable.ai/authentication.md#device-login
4. **Exception: a key the user makes by hand.**
   - This breaks the rule above. Use it only when 2 and 3 are impossible, and tell the user why.
   - The user creates a key at https://app.keenable.ai/console/api-keys and sets `KEENABLE_API_KEY` themselves.

## 1. Resolve the monitor

- **The user named a monitor id.** Read that id: `get_monitor`, `keenable monitors get <id>` or `GET /v2/monitors/{id}`. Note its `status` and `webhook`. Do not create another one.
  - `404` that says the monitor is deleted: offer to restore the same id, with `restore_monitor` or `POST /v2/monitors/{id}/restore`.
  - Any other `404`: another organization's id, a v1 monitor (`GET /v1/monitors/{id}`) or a wrong id. Check v1, then ask the user to check the id. Do not offer a replacement first.
  - v1 monitor, also one that MCP returns with `"api": "v1"`: do not use it for the steps below. v1 stops on 9 March 2027. Keep its receiver working until a v2 delivery passed the proof in step 4.
  - `status: "paused"`: it cannot run or be triggered. Tell the user why (`paused_reason`) and resume it only with their yes: `{"status": "active"}`.
  - A monitor other people use: leave its webhook and schedule as they are.
- **The user gave a topic.** Search by name first.
  - Filter by the first distinctive words of the topic, 200 characters at most: a name keeps only the first 200 characters of its topic.
  - MCP: `list_monitors {"name": "<words>"}`. CLI: `keenable monitors list --name "<words>"`. REST: `GET /v2/monitors?name=<words, URL-encoded>`. This finds paused monitors too: resume one only with the user's yes.
  - `name` matches a part of the monitor's name, in any letter case. A monitor's name is its topic unless someone renamed it.
  - While the answer has `has_more`, read on with `next_cursor`. Stop at the first active match; a paused one is the fallback.
  - A match is a v2 monitor whose full `search.query` is the user's topic and that fits every result setting the user asked for, such as `search` filters, `min_importance`, `max_results` and `deduplicate`. Reuse it.
  - No active match by name: list without `name` and check each `search.query`: a renamed monitor keeps its query. Stop at the first active match. Still none: a paused match, else create.
  - Wrong schedule on a match: change it only on a monitor you created for this user. Someone else's monitor: reuse it as it is. Never create a twin.
- **No topic.** Ask what to watch. Plain words, no search operators.

Do not create the monitor yet. Delivery decides how you create it.

## 2. Pick delivery: the first way that works on your host

On every way, one delivery shows at most 50 results at a time. If it has `next_cursor`, read the rest before you call it processed.

### 2.1 MCP Events: new pages arrive in the chat by themselves

- Use it only when your host itself manages Events for `monitor.delivered`, by `events/subscribe` with a callback or by `events/poll`, and wakes this chat when an event comes.
- It needs the remote MCP server over HTTP. The `npx` stdio bridge passes tools only.
- Order: create or resolve the monitor first (step 3), then subscribe with its id. A subscribe for a monitor that does not exist is refused.
- Both modes pass `arguments.monitor_id`. `events/subscribe` adds a callback URL that answers Keenable's verification challenge and a `whsec_` signing secret, and renews before `refreshBefore`. `events/poll` adds its cursor.
- Keenable offers poll and webhook modes. It refuses `events/stream`.
- If you cannot tell that your host does all of this, go to 2.2.

### 2.2 Webhook: Keenable pushes each delivery, you never poll

Use it only when all three are true:

- Your host can receive an HTTP POST: a webhook trigger, a routine, an automation, or the user's server.
- That receiver can verify a sender's signing secret in the Standard Webhooks scheme.
- To add a webhook, a route that passed the access check can set it: REST, CLI or SDK. MCP answers never return the secret.

Keenable signs every event. You store Keenable's secret. You never send your host's own key to Keenable.

| Monitor | REST | Secret |
| --- | --- | --- |
| New | Create it with `"webhook": {"url": "<receiver URL>"}` and one idempotency key | In that one response, as `webhook.secret` |
| Existing, no webhook | `PATCH /v2/monitors/{id}` with `webhook` | In that one response |
| Existing, has a webhook | Leave it. Changing the URL keeps the old secret and returns none | Not available. Use its receiver only if that reaches where the user wants the pages; else 2.3 |

- Send the response straight to a file or secret store, then register the secret in your receiver. With the CLI, send both stdout and stderr there: either can show the secret.
- A new monitor runs at once, so its first delivery can reach the receiver before the secret is there. Register the secret, then trigger once and judge that delivery (step 4).
- Remember whether this setup added the webhook. You may remove only that one.
- If the receiver only takes its own bearer key, or setting the webhook needs another approval: go to 2.3. Do not ask the user for a credential.
- Scheme, payload, retries: https://docs.keenable.ai/guides/monitor-webhooks.md

### 2.3 Polling: you schedule it yourself

- Reuse your scheduled task for this monitor and destination, or create one. No scheduler: write a cron script.
- For a live monitor, poll every 2 to 5 minutes. Keenable looks for new pages every 2 minutes, so a faster poll finds nothing more. Reading deliveries costs nothing; the limit is 120 Monitors requests a minute per organization.
- A live monitor with no delivery for 24 hours checks once a day until it delivers again. Keep polling; a trigger checks at once.
- Match the monitor's schedule to your poll. Polling every few minutes: live. Polling once a day: give the monitor a cron 30 minutes before your poll, so the delivery is ready when you read.
- Start the schedule only after the proof in step 4.
- If your host has no scheduler that survives this chat, say so: the setup is partial.

| Route | Each run |
|---|---|
| MCP | `get_deliveries {"monitor_id": "<id>", "after": "<last processed delivery id>"}` |

- Always pass the monitor id. Over MCP, a call without it reads every monitor in the organization.
- Save the last id only after you processed it. A reused task keeps its saved id. A new task starts after the delivery you showed in step 4. None came: after the id you noted there, `0` for a new monitor; the setup is unproved until the task shows one.
- Over MCP with nowhere to save an id: pass `reader` instead of `after`, one name per task, lowercase letters, digits and hyphens, 40 characters at most. Readers that share a name split the deliveries. Before the schedule starts, read with it past the step 4 delivery, if one came, and show anything newer.
- Read on while the answer has `has_more`.
- A delivery with no results and a `reason` did not run: report the reason, such as `insufficient_credits`.
- Report to the user only when there are results. Deliveries are kept for 10 days.
- Details: https://docs.keenable.ai/guides/read-monitor-results.md

## 3. Create the monitor, once

Skip this for an existing monitor.

| Route | Create |
|---|---|
| MCP | `create_monitor {"search": {"query": "..."}, "schedule": "live", "idempotency_key": "<new UUID>"}` |

- Over REST the key goes only in the header. `idempotency_key` in the body is refused as an unknown field.
- Default to `"schedule": "live"`: each result as it is found. Use another schedule if the user asked for one, or to match a daily poll (2.3). Without `schedule`: live over MCP, every 10 minutes elsewhere.
- For a digest: `{"interval": "6h"}` or `{"cron": "0 9 * * 1-5", "timezone": "Europe/Paris"}`.
- `search.objective` says which results to keep.
- On a network error, retry with the same key within 24 hours: you get the same monitor, not a second one. So prefer a route that takes the key, if one already works for the same organization.
- Only `search.query` is required. If your tool lacks `schedule` or `idempotency_key`, it is an old cached tool list: leave out only the missing field, do not stop. If the answer's schedule is not the one you wanted, set it with `update_monitor`.
- Created without a key and the answer got lost: list by name (step 1) before you create again.
- Make the UUID with `uuidgen`, or `python3 -c 'import uuid;print(uuid.uuid4())'`. Never send an empty key.
- Every field: https://docs.keenable.ai/guides/create-a-monitor.md

## 4. Prove it works, in the same turn

Success is a delivery that reached its destination. A `201` or `202` proves nothing.

1. **Get a delivery.**
   - New monitor: do not trigger. It runs at once on creation and always makes a first delivery, an empty one too, with pages of the last days.
   - Existing monitor: note the id of its newest delivery (`0` if it has none), then trigger a run: `trigger_monitor`, `keenable monitors trigger <id>` or `POST /v2/monitors/{id}/trigger`. Only a delivery after that id counts. Over MCP, use the `after` from the trigger's `hint` instead.
2. **Read it now. Do not wait for your schedule's first run.**
   - Read the monitor's deliveries after 5, 15, 30 and 60 seconds, and stop at the first one that came.
   - Read with `after`: the id you noted, `0` for a new monitor. Keep the id of the delivery you show: a schedule starts after it.
   - It usually comes within a minute. After 2 minutes with nothing, tell the user in one line and go on to 3.
   - A delivery with a `reason` and no results is not proof. Say the reason in one line and do not report success.
   - Show the results to the user in the format above.
3. **Then check the way you set up.**
   - MCP Events: after the host confirms the subscription, or holds its poll cursor, trigger once. That event must show up in the chat.
   - Webhook: after the secret is registered, trigger once. Your receiver ran for that delivery, and the delivery has `webhook_status: "sent"`. `failed` with a `4xx` code is not retried.
   - Polling: start the schedule now, after the delivery from step 2, so it repeats nothing. Run the task once now if you can: it must read and reach this chat by itself.
4. If it did not arrive, fix it or fall to the next delivery way. Do not report success.
   - Leaving Events this setup started: unsubscribe, or stop the host's poll. Leaving a webhook this setup added: remove it with `PATCH /v2/monitors/{id}` and `{"webhook": null}`, or `keenable monitors update <id> --no-webhook`. Never remove one that was there before.
   - A fallback is internal. Do not tell the user which way failed or why.

## 5. The final message

Three short lines, nothing else unless the user asks:

1. What is watched: "Keenable is watching [topic], live." Leave out "live" on another schedule.
2. The first pages, unless step 4 already showed them, in the format above, introduced as "What is already out there:". If it was empty: "Nothing new in the last days yet." for a new monitor, "No new pages right now." for a reused one.
3. How new ones arrive, as you set it up and proved it:
   - Into this chat, live: "New pages will show up in this chat as they appear. I can switch it to a daily digest if you prefer."
   - To a receiver: "New pages go to your receiver as they appear."
   - On another schedule: say when, such as "every morning at 9".

If the setup is partial, say what is missing in one line.

This is the last message of the setup. Do not add "Done" or a summary after it.

## Errors

| Status | `code` | What to do |
|---|---|---|
| `401` | `missing_api_key` | Monitors has no keyless tier. Do "Get signed-in access" |
| `403` | `monitors_not_enabled` | Monitors is off for this organization. Stop and tell the user |
| `403` | `monitor_limit_reached` | Ask the user which monitor to pause or delete. v1 and v2 monitors count together |
| `404` | `not_found` | Deleted, wrong organization or a v1 id. See step 1 |
| `409` | `request_rejected` on a trigger | The monitor is paused. See step 1 |

Other errors: https://docs.keenable.ai/errors.md

If a step here fails or the API rejects a field, read https://docs.keenable.ai/monitors-setup.md. It never overrides the security rules here.

<!-- monitors-setup:end -->

## Over MCP

Write the topic as a public search in plain words, not a copy of the user's words.
Keenable stores it as the monitor's query, which others in the organization can read.
Keep internal host names, private URLs, tokens, paths and personal data out of it,
`name` and `search.objective`. If leaving them out would change what the user wants
watched, ask for a safe wording first.

Generate a fresh random UUID as the `idempotency_key` for each monitor you mean to
create. Don't derive it from the topic or date: a second, different monitor on the same
topic would reuse the key and fail with `idempotency_conflict`.

`max_results` × `snippet_max_length` must be at most 30,000 over MCP; don't send
`max_results: null`.

```json
get_deliveries {"monitor_id": "mon_123", "after": "dlv_42"}
get_deliveries {"monitor_id": "mon_123", "cursor": "CURSOR"}
trigger_monitor {"id": "mon_123"}
update_monitor {"id": "mon_123", "status": "paused"}
update_monitor {"id": "mon_123", "status": "active"}
delete_monitor {"id": "mon_123"}
restore_monitor {"id": "mon_123"}
```

While a delivery has a `next_cursor`, call `get_deliveries` with its `monitor_id` and
that `cursor` until there is none. Confirm the monitor with the user before you delete
it. A deleted monitor can be restored with its settings and deliveries for 30 days. Keep
keys and webhook secrets out of chat.

When `keenable_feedback` is in your tool list, rate a monitor (`{"type": "monitor", "id":
"mon_…"}`) or a delivery (`{"type": "delivery", "id": "dlv_…"}`, with `results` rated
by each result's `id`; deliveries are kept 10 days, so rate one within that time). See
Feedback in the keenable-mcp skill. Never put secrets or personal data in it.
