# 1AGE World emergency restoration review

This review keeps the original game packs and launchers intact. Serve the review files locally over HTTP. The two historical game layouts can be played independently.

| Review path | Git source | What the release contains |
| --- | --- | --- |
| `/original/` | `66ead0e5d68fe78370c07f67e515e2a6e2d1c9c0` | Known-good pre-043 release restored from `cd5a576`. Original globe, six platform layout, original touchscreen controls and per-application Enter buttons. |
| `/current/` | `03642d1fe110be1f5304c0ddcab387a138080f4d` | Exact game pack from founder-authorized Build 010A (`e2a758f)). Original holographic crown, menu, ten labeled platforms, planetary art and lights, ship, and assisted landing. |
| `/destinations/` | `03642d1fe110be1f5304c0ddcab387a138080f4d` | Original Web city selector and its Portland and Historic Anacostia records. |

The original pack SHA-256 is `ed6c861e93ef52035a5fb829ed7e349a0d31849287fd7053a1715affd570313a`. Build 010A is `640d882bfe154beaa7a7a66bf66e08babde47d7ec13c0c92e802320d5922a4f2`.

The Build 010 upload in `bac594f` contains the original editable overlay, native tests and historical previews. Its README says it depends on an original project archive and a Build 004 source directory. The overlay is separate from the exact 010A pack, and applying it to the current Godot checkout would replace substantial newer work without recreating the original project.

For a review from the supplied Web archive, extract it and run `python3 -m http.server 3000` from the extracted `restoration-review` directory. Open `/original/`, `/current/`, and `/destinations/` on that server. The original pack uses the domain name for application entrances. In the browser test, Chromium resolved `1age.games` to the local review server and loaded the original Games platform without sending traffic to the public site. In 010A, click the small holographic logo above Earth to expand the crown or press M for the menu.

The recovered releases coexist. A single source build combining the six-platform Enter interface and the 010A cockpit was not reconstructed. The current Godot project and the recovered release are tracked separately. This review is for founder approval before any deployment or resumption of Build 001.

## Comparison with the Godot development checkout

- The Web releases start `world_build0082/world_build0082.tscn`. The Godot development checkout starts `orbital/orbital.tscn`. The Godot branch is not the source of either recovered game pack.
- The pre-043 release has six platforms and explicit Enter prompts. Build 010A has the ten-platform layout, hologram crown, cockpit, light controls and assisted landing. Its newer interface uses contextual controls instead of the original Enter prompts.
- The restored Web review keeps each release's planetary environment, lighting, labels, menus, icons and navigation with its own pack. The city selector still uses the existing published destinations.
- The Godot restoration branch retains the original textured Earth and geographic gateway recovered from Git history. Its original gate URL is preserved. The Cloud network proxy denied access to the public destination, so the hosted page itself was not verified from that build.
