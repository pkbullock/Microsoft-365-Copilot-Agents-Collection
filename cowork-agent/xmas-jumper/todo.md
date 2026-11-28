# Christmas jumper designer build

This plan implements the [approved brief](README.md).

Status: `- [ ]` open; `- [x]` verified; **IN PROGRESS** active; **BLOCKED** external prerequisite.

> **Progress (latest):** Local delivery is complete: one generated component; 10 model/host unit tests and 9 browser tests passed; zero Heft lint warnings/errors; responsive screenshots inspected; gallery and packaged schema/plugin audits passed. The production package is 70,709 bytes. A clean-copy `npm ci --offline --ignore-scripts` and complete shipping rehearsal passed. Tenant-authenticated verification remains the sole external acceptance gate.

## Approach and sequencing

Approve scope → generate final identity through Yeoman → pin dependencies → typed draft model → inline/full-screen visual slice → bridge and exports → focused tests and visual evidence → production packaging.

Component: `ChristmasJumperDesigner`. Agent name: `Ugly Christmas Jumper`; plugin display name: `Ugly Xmas Jumper` (20-character limit). Persona: Jingles the knitting elf. Topology: isolated design studio. Generated GUIDs belong to this component and will not be copied or reassigned.

## Phase 0 - Brief and identity

- [x] User approved component name, routing boundary and written visual contract.
- [x] Record brand, image/media policy and responsive requirements in README.
- [x] Generate the final-named component through pinned SharePoint Yeoman `1.24.0-rc.0`, using its prompt adapter for approved answers.
- [x] Validate scaffold identities, schema and package metadata (`evidence/catalog-audit.json`).

## Phase 1 - Typed design model

- [x] Define normalised prompt inputs and an instance-local mock design service.
- [x] Test text limits, colours, motifs and reset behaviour.

## Phase 2 - Visual foundation

- [x] Pin React 18, Fluent v9 and Griffel before implementation.
- [x] Render the knitted garment, colour controls, text, baubles, reindeer and local front image.
- [x] Preserve draft through inline/full-screen transitions and apply owner-document styles; sanitise React ID prefixes for Fluent CSS selectors.

## Phase 3 - Bridge and useful actions

- [x] Publish bounded, deduplicated semantic design context without image pixels or filenames.
- [x] Implement host-requested expansion and a user-triggered Copilot follow-up.
- [x] Implement local image validation, reset and downloadable design export; browser tests inspect exported wording, colours and embedded raster artwork.

## Phase 4 - Validation and packaging

- [x] Run focused model, UI and host-lifecycle checks: 15 unit and 11 browser tests (`evidence/shipping.log`, `evidence/browser-results.json`).
- [x] Save and inspect light/dark, narrow/wide and full-screen visual evidence (`evidence/designer-*.png`, four clipped gallery screenshots in `assets/`, including 3D).
- [x] Run clean Heft tests/build with zero lint warnings and package the production solution.
- [x] Audit source/tool metadata, the actual packaged XML schema and generated plugin/package (`evidence/package-audit.json`).
- [x] Run clean-copy offline installation/shipping rehearsal (`evidence/offline-rehearsal.txt`).
- [ ] **BLOCKED: tenant access required** Validate WebGL in the Copilot host, authenticated Workbench CSP, host expansion, iframe keyboard focus and screen-reader operation.

## Phase 5 - 3D mode and richer artwork

- [x] Pin `three@0.187.0` (MIT) and `@types/three`; keep the production bundle under 1 MiB.
- [x] Shared wrap-around panel artwork (`services/JumperArtwork.ts`) painted as canvas textures in 3D.
- [x] Text placement (chest, centre, hem, back, sleeves) and wrapping (single, wrap, arch, around); sleeve patterns and lettering follow the arm angle.
- [x] Arcade chomper, snowflake and Microsoft 365 Copilot logo artwork; logo inlined by a generated media catalog with `--check`.
- [x] 3D drag/keyboard/button rotation, spin, PNG export and a WebGL-unavailable fallback, covered by browser tests.
- [x] 3D sleeves are swept tubes that curve out of the armholes into the torso; turn (turntable) and tilt grab handles work by mouse and keyboard, with grab cursors, covered by a browser test.

## Phase 6 - Christmas theme and 3D only

- [x] Replace the Mindweave palette with a Christmas theme (night-sky header, string lights, falling snow, holly/evergreen/gold accents, candy-cane stripe), honouring reduced motion.
- [x] Remove the 2D flat lay, the `view` input and SVG export; 3D is standard, back placements turn the jumper, and no-WebGL hosts get an explanation with editing still available.

## Deferred - Dynamic data / API integration

No live Graph, external image upload, ordering, fulfilment or manufacturing integration is in scope.

## Docs and cleanup

- [x] Document build/deployment commands, screenshots and known host-validation limitations.
- [x] Leave the production `.sppkg` in the sample for deployment and explicitly unignore its path. No git commit was requested or created.

## Reusable playbook

[agentic-creation-rules-golden.md](agentic-creation-rules-golden.md)

## Open decisions

None for local implementation. Tenant validation requires the target tenant and authenticated access.
- [x] Rename the agent to "Ugly Christmas Jumper" (plugin label "Ugly Xmas Jumper") with Jingles the knitting elf persona; folder, package and solution IDs unchanged.
- [x] Densify the fair-isle and snowflake patterns to match `reference/christmas-jumper-example.png`: stacked yoke, hem and cuff bands, seeded stitch field and large flanking snowflakes, all tiling seamlessly around body and sleeves.
- [x] Add Text height and Artwork height sliders (−100 to 100, default 0 in the middle) that nudge items vertically from their placement and clamp them to the garment.
