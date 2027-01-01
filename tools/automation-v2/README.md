# Storybook automation v2 | integrated parallel gate

Run alongside v1. This folder has no install, deploy or baseline update step. Use Node 22 or later. The offline gate uses only built in modules. The live probe needs Playwright and Chromium from the existing preview environment. Keep evidence outside tracked files.

## Reproduce

From the kit directory, run the self test without a checkout.

    node seeds.mjs

For an optional comparison, pass the path to a reviewed v1 checker module. This imports JavaScript. Use only trusted local source.

    node seeds.mjs /absolute/path/to/scripts/lib/page-contract-checker.mjs

Run the existing npm test in an isolated candidate build, followed by `npm run test:automation-v2` from the preview root. The wrapper picks a free loopback port, runs the gate, seeds and artifact live check in one command. To run steps manually, from the preview checkout root with KIT pointing to this folder and OUT to an empty temporary evidence directory, execute the following in order.

    node --input-type=module -e "import {buildPageContract} from './scripts/check-page-contracts.mjs'; console.log(JSON.stringify(buildPageContract()))" > "$OUT/contract.json"
    node "$KIT/gate.mjs" storybook-static/index.json "$OUT/contract.json"
    node "$KIT/seeds.mjs" scripts/lib/page-contract-checker.mjs > "$OUT/seeds.json"

Serve the extracted Pages artifact or the built storybook-static directory on loopback. Use an otherwise empty static directory containing only public build files. Stop the server after testing.

    python3 -m http.server 47931 --bind 127.0.0.1 --directory storybook-static

In another terminal run from the preview root. USE_CHROME=1 selects installed Chrome instead of Playwright Chromium.

    node "$KIT/live.mjs" > "$OUT/artifact.json"

After deployment, optionally run the six observation public smoke test once. Stop on rate limits. Avoid overlapping public runs.

    node "$KIT/live.mjs" --public-smoke > "$OUT/smoke.json"

Require successful exit, parseable output, PASS and 272 observations for the artifact or 6 for public smoke. An exception, timeout, partial run or missing evidence blocks promotion. Gate exits 1 for review and 2 on unusable input. A test exception never counts as a caught mutation. Preserve the existing invalid CLI fixture and quantity fixture checks. Check their expected diagnostics as well as exit status.

## What the evidence means

* baseline.json freezes the full Storybook index inventory (686 stories: the 666 page-contract previews — 136 page-state plus 530 component-state — plus 15 Phase 1 journey stories including QuoteRequest and 5 interaction/stress stories), state messages from src/generated/storefront-pages.json and the output of buildPageContract. The SHA in the file identifies the PR #22 page-contract reference; it is not the commit that added the journey/interaction stories, and contract.totalStoryCount stays 666 because the page contract excludes those additional stories. The inventory breakdown is recorded in baseline.json under inventory and checked for self-consistency by gate.mjs. Its file content SHA-256 is pinned in tests/automation-v2.test.mjs; any baseline change must be a separate reviewed commit with the changed IDs, source and before/after evidence. The SHA identifies the reference, not a cryptographic attestation of the live build.
* gate.mjs compares index membership (with index.count and per-story index.missing./index.extra./index.mutated. diagnostics), state lists, component and gap mappings, declared and derived counts, purchase flags, metadata and feedback. Page ordering is immaterial. Array order within each page is preserved for review. Snapshot equality cannot establish that an existing assumption is correct.
* seeds.mjs runs 40 seeded mutations (including missing, extra and mutated index stories) and starts every mutation from a fresh in-memory copy. It requires the intended error key. The five index mutations are outside the v1 contract checker. These tests exercise the validator, not a broken UI.
* live.mjs compares the target index before and after the run. It opens each page at each width separately on loopback. Public smoke selects empty cart, available product and split shipment placeholder. It checks initial messages, standard component membership and visible gap badge plus note pairs, selected static controls, DP-129, PDP purchase controls, disclosure keyboard behavior, scenario identity, horizontal overflow and uncaught page errors. It never submits a transaction. Inspect failures by story ID and width. Rerun a transient failure only after saving the first result.
* seed-result.json and artifact-result.json are review evidence. Keep them outside the application. Never overwrite the reference with the candidate as part of a test run. For intentional drift, provide the exact added, removed or changed IDs, upstream source, before and after evidence and owner disposition. Refresh only affected expectations after review. A new inventory requires updating the live coverage target only when the page-state inventory changes; journey/interaction stories do not change the 272 observations (136 page states at two widths).
