# Selected, Copied — Text Selection Study

Inspired by [?What You See Is What You Get? (2012) by Jonas Lund](https://whatyouseeiswhatyouget.net/).

This adaptation transforms browser-window outlines into the evolving shapes of text selections, exploring the repeated gesture of selecting and copying text.

This adaptation transforms the replay of browser-window dimensions into a simulation of repeatedly selecting and copying text. It preserves the original white ground, thin dark outlines, faint gray fill, structured paragraph layouts and accumulating density. It is an adaptation, not the original artwork.

## Run
npm ci
npm run dev -- --port 3001
Open http://localhost:3001/whatyouseeiswhatyoudoiswhatyouget. Production: npm run build, then npm run start -- --port 3001.

## How it works
Generated sample paragraphs participate in real browser layout in an opacity-zero, aria-hidden layer. Text-node Ranges return getClientRects() fragments. Only adjacent fragments on the same visual line are merged; line breaks, short first/last lines and paragraph gaps remain. A moving selection endpoint produces forward and backward drags, acceleration, hesitation and occasional corrections.

Only the active selection changes during a drag. After a pause, copying freezes exactly one complete group; intermediate frames are never archived. Copying is simulated and does not access the clipboard. A cached Canvas holds completed groups; the active group is drawn separately. The oldest group is removed at the history limit to bound memory. Hidden tabs pause, resize preserves historical coordinates and starts a new responsive text layout. The artwork has no visible passage text or interaction controls; a discreet About / Credits entry sits at the lower-right corner.

## Rhythm, placement and keyboard sound
Three gesture families alternate: deliberate drags (1.6?10 seconds) with conspicuous pauses, corrections and sudden jumps; fast long selections (180?500 ms); and near-instant whole-paragraph selections (80?180 ms). Rapid gestures use shorter pre-copy pauses. Text columns occupy left, center or right regions, with left-, center- or right-aligned text, preserving real line geometry.

Each completed copy triggers a short synthesized keyboard chord (Ctrl press, C press, release). Audio initialization is attempted on entry. If browser policy allows autoplay, copy sounds need no interaction. Otherwise click/tap anywhere or press a key once. Public websites cannot guarantee audible autoplay for first-time visitors. No clipboard access occurs. Audio is generated locally; no files or external requests are needed. Set soundEnabled to false to disable, or adjust soundVolume.

## Adjustable parameters
All controls are in src/components/text-selection/config.ts: charactersPerSecond, roundIntervalMs, holdBeforeCopyMs, paragraphLines, paragraphsPerRound, fontSizePx, lineHeightMultiplier, paragraphGapPx, columnWidthPx, fillOpacity, lineWidth, historyLimit, reverseProbability, correctionProbability, rapidParagraphProbability, rapidSweepProbability, rapidParagraphMs, rapidSweepMs, rapidHoldMs, slowDragMs, columnViewportFraction, soundEnabled and soundVolume.

The first version uses generated English example paragraphs. No recording attachment was available during implementation; rhythm follows the supplied written description.

## Validation and archive
npm run check
The original clone component, captured sizes, research and source comparisons remain in the site namespace as archival references. scripts/visual-qa.mjs tests that old clone and is not an acceptance test for this adaptation. The current adaptation is tested by scripts/selection-qa.mjs.

Every reload generates a fresh randomized composition using Math.random; only automated QA injects a fixed seed for repeatability.

Named preview route: /whatyouseeiswhatyoudoiswhatyouget.

## About and credits
The public About / Credits entry is in the bottom-right corner of the artwork. It links the original work and displays the same adaptation statement above. Its UI lives in src/components/text-selection/Credits.tsx and Credits.module.css.

## Public artwork

[Open the artwork](https://chen4936.github.io/text-selection-art/whatyouseeiswhatyoudoiswhatyouget/). The source lives on main. GitHub Pages serves the static files from the root of the gh-pages branch.
