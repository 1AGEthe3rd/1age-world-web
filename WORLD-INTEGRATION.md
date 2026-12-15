# Shared World integration — 001

## Confirmed direction
1AGE World is the flagship. 1AGEthe3rd is the studio inside World at the bottom of the existing pillars. 1AGE is the cryptocurrency and future blockchain. NNB and NLC remain independent productions and venues in HQ1. The studio website will ultimately launch into the studio spawn, not a separate homepage.

## Responsibilities
- Godot source: 1AGEthe3rd/1age-world. Preserve the existing orbital geometry, flight systems, controls, and pillars; add the studio as an actual in-world commercial space with an explicit spawn marker. The founder directs visual design.
- Web export: 1AGEthe3rd/1age-world-web (CNAME 1age.world). Keep the loading/notice shell across Godot re-exports. The current branch changes only the web entry shell; no Godot package has been rebuilt.
- City engineering: Work handles HQ1 and HQ2 and their existing geographic engines. Coordinate versioned releases and venue transitions.
- Studio entry: 1agethe3rd.com must eventually serve the same World build with studio arrival, rather than a duplicated engine. Domain configuration, studio spawn, and cross-host behavior must be validated before switch.

## Route migration
| Destination | Existing city registry | Target (not live yet) |
|---|---|---|
| HQ1 | https://1age.space/hq1/ | https://1age.world/hq1/ |
| HQ2 | https://1age.space/hq2/ | https://1age.world/hq2/ |

Do not change the city links in destinations/records.mjs or remove legacy city routes until the real environments are available at the new URLs, assets load correctly, and NNB/NLC entrance and exit transitions work. No placeholder city or redirect loop. Update noscript links as well. Verify old URLs redirect only after new routes pass tests. Keep 1age.space as a separate property platform.

## Loading intro
The web entry displays the existing brand logo, real Godot download progress, and error handling in one screen. No notices are active by default. The site-owned intro-config JSON supports notices with text and optional acknowledge:true; required acknowledgement happens before engine.startGame. This is communication, not a security boundary. Do not place secrets or credential requests in notices. Future brand-specific animation is a creative decision. The current HTML must be retained or reapplied when regenerating the Godot web export.

## Release checks
Verify mobile and desktop startup, real progress, no-notice automatic entry, required-notice acknowledgement, script download failure and unsupported-browser messages. Test actual studio spawn and ability to fly/board ship before changing the studio domain. Verify geographic routes with real city builds. No production deployment in this branch.
