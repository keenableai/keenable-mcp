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

## 1. Reuse an active monitor

Before you create one, read every page of the list. Compare only active monitors with
the request, on every setting that decides what the user gets: the topic
(`search.query`), `search.objective`, `search.exclude_domains`, `search.moderation`,
`min_importance`, `max_results`, `snippet_max_length`, `deduplicate`, the schedule and
the delivery: the webhook URL and its `webhook.events`. When the list answer leaves a
setting out, read it with `get_monitor`. Webhook header values are never returned: if
reuse depends on a header, ask the user to confirm the receiver's setup, without sharing
the value. Reuse one only when all of them fit. When a monitor is close but differs,
tell the user how, and ask whether to use it as it is or to create a separate one; don't
change it, since it belongs to the whole organization.

```json
list_monitors {"status": "active"}
list_monitors {"status": "active", "cursor": "CURSOR"}
```

While the answer has a `next_cursor`, pass it as `cursor`. Conclude there is no match
only after the last page. A matching paused monitor sends nothing: ask the user before
you resume it, since it belongs to the whole organization.

## 2. Create a monitor

Write the topic as a public search in plain words, not a copy of the user's words.
Keenable stores it as the monitor's query, which others in the organization can read.
Keep internal host names, private URLs, tokens, paths and personal data out of it,
`name` and `search.objective`. If leaving them out would change what the user wants
watched, ask for a safe wording first.

Generate a fresh random UUID as the `idempotency_key` for each monitor you mean to
create, and keep it for retries of that exact request. Don't derive it from the topic or
date: a second, different monitor on the same topic would reuse the key and fail with
`idempotency_conflict`. A create that failed on a network or server error may still
have created the monitor: retry with the same key and the same arguments within 24
hours, and the API returns that monitor instead of a second one. Without the key, list the monitors to check before you
create again.

```json
create_monitor {"search": {"query": "new model releases by xAI"}, "schedule": "live", "idempotency_key": "UUID"}
create_monitor {"search": {"query": "EU AI Act enforcement"}, "schedule": {"interval": "1d"}, "idempotency_key": "UUID"}
create_monitor {"search": {"query": "rate decisions"}, "schedule": {"cron": "0 9 * * *", "timezone": "Europe/London"}, "idempotency_key": "UUID"}
```

`"schedule": "live"` delivers each result as it is found, `{"interval": "1d"}` makes a
daily digest, and `cron` with `timezone` delivers at a set time. With no schedule, a
delivery comes every ten minutes. Over MCP, `max_results` × `snippet_max_length` must be
at most 30,000; don't send `max_results: null`. Save the returned monitor `id`. A
delivery with results costs credits (`get_billing` shows the price); tell the user before
you create a monitor that delivers often.

## 3. Read deliveries

```json
get_deliveries {"monitor_id": "mon_123"}
get_deliveries {"monitor_id": "mon_123", "peek": true}
get_deliveries {"monitor_id": "mon_123", "cursor": "CURSOR"}
```

Without `after`, the server remembers this reader's place and returns only deliveries
it has not given yet, oldest first. `peek: true` looks without moving the place. `after`
(a delivery id such as `dlv_42`) reads on from a given delivery and leaves the place
where it is. Omit `monitor_id` to read across all monitors; each delivery then carries
its `monitor_id`. When several agents or scheduled tasks share the account, give each one
its own `reader` name. Deliveries are kept for ten days. Process each one:

1. **Check `reason` first.** A delivery with no results and a `reason` did not run its
   search. For `insufficient_credits`, tell the user that the account is out of credits
   and nothing was delivered; for any other reason, report it. Only a delivery with no
   results and no `reason` means the search found nothing new.
2. **Read the whole delivery.** Show titles and links. While the delivery has a
   `next_cursor`, call `get_deliveries` with its `monitor_id` and that `cursor` until
   there is none.
3. **Keep reading.** When the answer says there are more deliveries, read on at once:
   the backlog expires after ten days, so don't wait for the next scheduled read. A
   normal read (no `after`, no `peek`) moves the reader's place, so call it again
   unchanged. A `peek` or `after` read does not move it: repeating it returns the same
   page. To preview more without marking anything read, call again with `after` set to
   the last delivery id you got.

## 4. Future updates

A remote MCP server cannot push messages into a chat, so updates are pulled. For updates
later, use the host's scheduler to call `get_deliveries` without `after` (the server
remembers the place, so each run gets each delivery once), or a webhook URL the user
supplied. Tell the user where updates arrive and how often.

MCP answers never carry the webhook signing secret (`webhook.secret`). If the user's
receiver must check signatures, the webhook has to be set with the Monitors API, which
returns the secret once: `POST /v2/monitors` for a new monitor with a webhook, or
`PATCH /v2/monitors/{id}` to add the first webhook to an existing one, which keeps its id,
schedule and deliveries. The user stores the secret outside chat. Point them to
https://docs.keenable.ai/products/monitors. A receiver that checks its own key can take
it in `webhook.headers` instead; the user puts the value in, not you.

```json
create_monitor {"search": {"query": "OpenSSL CVEs"}, "webhook": {"url": "https://example.com/hook"}, "idempotency_key": "UUID"}
```

## 5. Test, pause, delete and restore

```json
trigger_monitor {"id": "mon_123"}
update_monitor {"id": "mon_123", "status": "paused"}
update_monitor {"id": "mon_123", "status": "active"}
delete_monitor {"id": "mon_123"}
restore_monitor {"id": "mon_123"}
```

`trigger_monitor` runs the monitor now and always makes a delivery, an empty one too;
read it with `get_deliveries`. Confirm the monitor with the user before you delete it.
A deleted monitor can be restored with its settings and deliveries for 30 days. Keep
keys and webhook header values out of chat.
