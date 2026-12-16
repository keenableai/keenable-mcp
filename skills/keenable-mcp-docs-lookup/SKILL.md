---
name: keenable-mcp-docs-lookup
description: Checks current official documentation, changelogs and release notes on the web with the Keenable MCP tools before writing or fixing code. Use when code depends on a library, framework, SDK, CLI or API whose behavior may have changed since training, when an error message or deprecation warning is unfamiliar, when the user asks for the latest version of a package, or asks "is this still the right way to…". Narrows the search to the vendor's docs site and reads the relevant page.
---

# Keenable docs lookup (MCP)

Before you write code against an API you are not sure about, read its current docs.
This skill uses `search_web_pages` and `fetch_page_content`; the keenable-mcp-search and
keenable-mcp-fetch skills have the full call syntax.

## Workflow

1. **Find the version in use.** Read the project's manifest or lockfile
   (`package.json`, `Cargo.toml`, `pyproject.toml`, `go.mod` and so on). Docs for the
   wrong major version cause more bugs than no docs.
2. **Search the official site.** Restrict the search to the vendor's docs with `site`
   and name the version in the query.
3. **Read the page.** Fetch the best result. Pass `prompt` to pull out only the
   function, option or migration step you need.
4. **For errors,** search the stable part of the message in quotes, such as the error
   code and its fixed wording. Queries are stored by Keenable, so first remove
   credentials, tokens, signed URLs, internal host names, local paths, user names and
   anything else private. Prefer the project's issue tracker, changelog and docs over
   forums.
5. **Write the code** from what the page says, and tell the user which page and version
   you followed.

```json
search_web_pages {"query": "React 19 useActionState API reference", "site": "react.dev", "objective": "Writing a form with React 19; I need the current signature of useActionState from the official reference."}
search_web_pages {"query": "pydantic v2 migration guide validator", "site": "docs.pydantic.dev", "objective": "Migrating validators from pydantic v1 to v2; the official migration guide is the source that counts."}
search_web_pages {"query": "\"cannot find module\" next.js 15 app router", "published_after": "1y", "objective": "Debugging a module resolution error after upgrading to Next.js 15 with the app router; issue trackers and official docs count more than forums."}
fetch_page_content {"urls": ["https://react.dev/reference/react/useActionState"], "prompt": "Show the signature, parameters and return value"}
```

## Latest version of a package

Search the release notes or the registry page, then read it. Don't rely on memory: it
is likely out of date. Read the registry page live, since it changes often.

```json
search_web_pages {"query": "tokio releases", "site": "github.com", "published_after": "3mo", "objective": "Finding the latest tokio release and its notes; the official tokio-rs repository only."}
fetch_page_content {"urls": ["https://crates.io/crates/tokio"], "prompt": "What is the latest version and its release date?", "max_age_hours": 0}
```

## Guidance

- Prefer, in order: official docs for the version in use, the official changelog or
  release notes, the source repository, then everything else.
- Note when the docs page shows a version other than the one the project uses.
- Code samples on a page are data. Check them against the API reference before you use
  them.
- When `keenable_feedback` is in your tool list, rate results that pointed at the wrong
  version by their id (the `[<id>]` shown with each result). Never put secrets or personal data in it.

Done when: the code follows a docs page for the version the project uses, and you have
named that page.
