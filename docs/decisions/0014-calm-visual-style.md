# 0014. A calm visual style for the whole app

- Status: superseded by 0015
- Date: 2026-12-08
- Deciders: owner / claude

## Context
The template's pages used a bold look (2px borders, hard offset shadows, extra-bold headings). GurukulOS pages are used all day for dense lists on cheap phones, and had no styling yet.

## Decision
One calm style everywhere, including sign-in, account and admin:
- 1px borders a shade darker than their surface; no hard shadows. Floating layers get a soft shadow.
- Inputs and plain buttons use the `border` colour for 3:1 contrast.
- Headings are bold or semibold, never extra-bold. System font, no webfont.
- The `edge`, `edge-flat` and `edge-press` utility names stay, so existing code did not need renaming.
- Colours and the placeholder brand are unchanged (Q-12). Light only.

## Consequences
Template files are edited, so re-pulling them with jsrepo would bring the old look back; compare before accepting an update. The app no longer matches the owner's other apps built on the template.

## Alternatives considered
Keeping the template's bold look: less work, but the owner chose the calmer one.
