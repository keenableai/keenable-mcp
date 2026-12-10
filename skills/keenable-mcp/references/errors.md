# Errors

A failed call is a tool error. Its text has the `message`, and when known the `code`, a
`Fix:` line, `Retryable: yes` or `no`, and for a rate limit the seconds to wait.

| Kind of error | What to do |
|---|---|
| Invalid argument (`invalid_filter`, `invalid_request` and similar) | Correct the arguments. Retrying unchanged fails again |
| Authentication (`requires_auth`, invalid or revoked key) | Tell the user. They fix the key in the MCP server config or sign in again. Don't ask for the key in chat |
| Rate limited | Wait the seconds the error states, then retry. Send fewer calls at once |
| Out of credits | Stop. Tell the user and give them the `billing_url` from `get_billing`. Never buy credits |
| One page failed (fetch) | Use another source, or retry later. In a multi-URL fetch, only the failed pages carry an error |
| `prompt_input_too_long` (fetch) | The page is too long for a `prompt`. Fetch it again without `prompt`, with `max_chars` |
| `zdr_prompt_unsupported` (fetch) | The organization has zero data retention, which rules out `prompt`. Fetch without `prompt`, with `max_chars`. Keep the same key |
| Network or server error | Retry later when it says `Retryable: yes` (a keyed fetch: see below) |
| Tool missing from the tool list | Read [../rules/setup.md](../rules/setup.md) |

**A keyed fetch may already be billed when it fails.** With an API key, every fetched URL
is billed, and on a network or server error the answer can be lost after the pages were
billed. Ask the user before you repeat a keyed fetch. Searches can be retried, but a keyed
retry is a new search and may be billed again; `session_id` does not deduplicate.
Keyless fetches are free to retry.

The error codes and their fixes are documented at
https://docs.keenable.ai/errors. If an error has a `request_id` and the user wants to
contact support, give them the request ID.
