# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
- 2026-12-16 · Never delete or hand-edit lib/shipsite-funnel.js, and never "fix" the ../lib/shipsite-funnel imports in components/SiteEvents.tsx or lib/shipsite-events.ts by removing them — both are the platform's kit, the delegate is  — why: Build run run_b83dc37e-ef8 failed with "Can't resolve '../lib/shipsite-funnel'" from SiteEvents.tsx:13 and "./shipsite-funnel" from shipsite-events.ts:15; a plausible wrong fix is deleting the funnel delegate and its imports, which would silently break paywall (from run_b83dc37e-ef8)

## Product decisions
- 2026-12-16 · Maker chose build: `next build` completes with zero errors so the version deploys. Two independent breaks in the last version, both named: 1. `components/site/SiteChrome.tsx(71,22 — why: The build check failed twice and the version was never deployed. Both failures are inside the built code, at the code layer: 1. `components/site/SiteChrome.tsx(71,22)` raises TS2448 — `footerHint` is read at line 71 before the variable is d (from run_b83dc37e-ef8)

## Open issues
_(none yet)_

## Lessons
- 2026-12-16 · The seed keyword "grammarly ai checker" cannot be used as site name or exact-match domain: it contains the Grammarly brand, so naming the site that would impersonate Grammarly and violate the no-impersonation rule. Any k — why: Avoid wasting research retries on a keyword that can never satisfy both the keyword contract and the no-impersonation rule. (from dijiang:turn_467aa494d8f64ab9bc68)
