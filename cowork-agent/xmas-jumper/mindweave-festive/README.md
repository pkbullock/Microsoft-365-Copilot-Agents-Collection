# Mindweave festive

One SPFx Copilot UX Component generated with SharePoint Yeoman `1.24.0-rc.0`. The [approved brief](../README.md) and [build plan](../todo.md) explain its scope and visual contract.

## Features

- **2D flat lay and 3D view.** The 2D view is a detailed SVG flat lay with front and back sides. The 3D view uses [three.js](https://threejs.org/) (MIT, `three@0.187.0`) to show a knitted torso, tapered sleeves that curve out of the armholes into the body, and a ribbed collar. Rotate it by grabbing the jumper with the mouse, by dragging the turntable handle (turn) or the side handle (tilt), with the keyboard (arrow keys, Home = front, End = back; both handles are focusable sliders), with buttons, or with spin.
- **One artwork model for both views.** `services/JumperArtwork.ts` describes the body and each sleeve as flat panels that wrap all the way around. The 2D view draws the visible half of each panel; the 3D view paints the same panels as wrap-around canvas textures with a stitch bump map. Both views always show the same design.
- **Patterns on the body and sleeves.** Fair isle, snowflakes or plain knit, with a pattern accent colour. Sleeve bands run across the arm and follow the sleeve angle (20–75°). In 3D, patterns go all the way around.
- **Text.** Choose the colour, size, placement (across the chest, centre front, above the hem, on the back, or down either sleeve) and wrapping (single line, wrap onto up to three lines, arched, or all the way around). Wording on a sleeve runs along the arm; an arch on a sleeve becomes a single line.
- **Artwork.** Built-in reindeer, an arcade chomper (Pac-Man style), an ornate snowflake, the Microsoft 365 Copilot logo, your own local image, or none. Artwork can sit centre front, as a chest badge or centre back, at 60–140% size. Hanging baubles are optional.
- Christmas red, ice blue and evergreen presets plus custom fabric and trim colours.
- Inline and full-screen views keep the same draft. Reset returns to the starting prompt.
- Download exports an SVG of the current 2D side, or a transparent PNG of the current 3D angle.

Images are processed locally into raster PNG data. Accepted inputs: PNG, JPEG or WebP, at most 2 MB and 16 million pixels. An uploaded image is selected as the artwork; removing it returns to the prompt's artwork. The Copilot logo comes from `assets/m365-copilot---600.png` and is inlined once by `scripts/generate-media-catalog.mjs`. `npm run check` fails if `services/mediaCatalog.ts` is out of date. Inline data keeps WebGL textures untainted and avoids runtime asset requests. Copilot receives design settings, not image pixels or filenames. Wording and colour choices are included in the user-triggered discussion.

## Build and preview

Requires a supported Node version from `package.json` (validated with Node 24).

```bash
npm ci
npx playwright install chromium
npm run ship:mock
open preview/index.html
```

`ship:mock` validates generated identities and metadata, typechecks the preview/test harness, runs browser tests, captures/verifies gallery screenshots, runs clean production Heft tests and lint, packages the solution, and audits the actual embedded agent ZIP, component schema and JavaScript.

`npm run preview:build` creates a self-contained local HTML preview without starting a server. Its host bridge is simulated; it does not prove tenant behaviour. Add `?scoutTheme=dark`, `?mode=fullscreen`, `view=3d`, `motif=chomper`, `textPlacement=back` or `textWrap=around` to the preview URL to inspect those states. Browser tests and gallery capture run Chromium with SwiftShader (`--use-angle=swiftshader`) so the 3D view renders without a GPU.

## Deploy

Upload [`sharepoint/solution/mindweave-festive.sppkg`](sharepoint/solution/mindweave-festive.sppkg) to the tenant app catalog and deploy it. The package includes its generated Teams/Copilot agent archive; a separate copy is produced at `teams/mindweave-festive.zip`. Follow your tenant's supported SPFx Copilot Component installation policy.

For authenticated developer review, replace `{tenantDomain}` in `config/serve.json` with your tenant domain and run `npm start`. The target page is `/_layouts/CopilotWorkbench.aspx`.

## Verified evidence

15 unit tests and 12 browser tests passed.

- **Unit tests** cover the model, the artwork layout and the host adapter.
- **Browser tests** cover:
  - export contents, including the SVG and the PNG signature and size;
  - text placement and wrapping;
  - every built-in motif;
  - sleeve angle;
  - 3D turn and tilt grab handles by mouse and keyboard;
  - 3D rendering, rotation by pointer, buttons and keyboard;
  - the fallback when WebGL is unavailable;
  - image validation and removal;
  - draft continuation and bridge failure handling;
  - light and dark layouts at 360, 768 and 1280 px;
  - keyboard access and 200% zoom.

The final Heft build had zero lint warnings or errors. The production component bundle is about 1,003 KiB (1,027,079 bytes), under the 1 MiB review threshold; three.js is most of it. The `.sppkg` is about 378 KB.

Screenshots: [`assets/designer-fullscreen.png`](assets/designer-fullscreen.png), [`assets/designer-3d.png`](assets/designer-3d.png), [`assets/designer-inline.png`](assets/designer-inline.png), [`assets/designer-dark-mobile.png`](assets/designer-dark-mobile.png). Machine-readable results and the package hash are in `evidence/`; the clean-copy offline dependency-install and shipping rehearsal also passed.

## Limits

This is a local illustration demo, not an ordering or manufacturing system. Closing the component discards its draft; download a design to keep it. Downloads are SVG or PNG illustrations, not production knitting patterns. The 3D view needs WebGL. Without it, the designer says so, disables the 3D tab and keeps the 2D flat lay. Text measurement uses a deterministic estimate, so very wide fonts may sit slightly differently in 2D and 3D.

The Microsoft 365 Copilot logo is the full-colour file supplied in `assets/`, used as is. It is not an outline version. It is a Microsoft trademark and is not covered by the repository licence. The arcade chomper is an original Pac-Man-style homage, not the trademarked character artwork.

The supplied brand manual references logo artwork that is absent, so the interface does not recreate the Mindweave logo. The generated app icons remain generic scaffold artwork.

The reference requires an SPFx release-candidate baseline. Dependency installation reports upstream deprecations/audit findings; this work does not change that preview framework or claim production security certification.

**Tenant validation remains open:** authenticated CSP/image/export permissions, WebGL availability in the Copilot host, real full-screen host transitions, iframe focus, screen-reader and forced/high-contrast checks. Do not treat the local harness as deployment approval.