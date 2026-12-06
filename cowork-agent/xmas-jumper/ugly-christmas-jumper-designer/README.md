# Ugly Christmas Jumper Designer

One SPFx Copilot UX Component generated with SharePoint Yeoman `1.24.0-rc.0`. The [approved brief](../README.md) and [build plan](../todo.md) explain its scope and visual contract.

## Features

- **3D view as standard.** The designer always opens in 3D. It uses [three.js](https://threejs.org/) (MIT, `three@0.187.0`) to show a knitted torso, tapered sleeves that curve out of the armholes into the body, and a ribbed collar. Rotate it by grabbing the jumper with the mouse, by dragging the turntable handle (turn) or the side handle (tilt), with the keyboard (arrow keys, Home = front, End = back; both handles are focusable sliders), with buttons, or with spin.
- **Wrap-around artwork.** `services/JumperArtwork.ts` describes the body and each sleeve as flat panels that wrap all the way around; the 3D view paints them as canvas textures with a stitch bump map. Choosing back placement for text or artwork turns the jumper to show its back.
- **Christmas theme.** A night-sky header with twinkling string lights, falling snow and snowy hills; holly-red controls, evergreen and gold accents, a candy-cane stripe and bauble step numbers. Frosty light mode and midnight dark mode. Animations stop when reduced motion is requested.
- **Patterns on the body and sleeves.** Dense fair isle (yoke, hem and cuff bands with seeded stitches and big snowflakes), all-over snowflakes, or plain knit, with a pattern accent colour. Sleeve bands follow the fixed 55° sleeve angle. In 3D, patterns go all the way around.
- **Text.** Choose the colour, size, placement (across the chest, centre front, above the hem, on the back, or down either sleeve) and wrapping (single line, wrap onto up to three lines, arched, or all the way around). Wording on a sleeve runs along the arm; an arch on a sleeve becomes a single line. A **Text height** slider, starting in the middle at the default spot, moves the wording up or down (towards the shoulder on a sleeve).
- **Artwork.** Built-in reindeer, an arcade chomper (Pac-Man style), an ornate snowflake, the Microsoft 365 Copilot logo, your own local image, or none. Artwork can sit centre front, as a chest badge or centre back, at 60–140% size. An **Artwork height** slider moves it up or down from its default spot. Both height sliders keep items between the collar and the ribbed hem so they can be separated without leaving the garment. Hanging baubles are optional.
- Christmas red, ice blue and evergreen presets plus custom fabric and trim colours.
- Inline and full-screen views keep the same draft. Reset returns to the starting prompt.
- Download exports a transparent PNG of the current 3D angle.
- **Save & load designs.** A collapsed panel lets you save multiple named copies to your OneDrive, refresh the list, and load a design after confirming replacement of the current draft. All settings and the processed uploaded image are included. Every save creates a new file, even when the name matches. No automatic uploads or overwrites.

Images are processed locally into raster PNG data. Accepted inputs: PNG, JPEG or WebP, at most 2 MB and 16 million pixels. An uploaded image is selected as the artwork; removing it returns to the prompt's artwork. The Copilot logo comes from the supplied transparent `assets/microsoft-copilot-510x510.png` and is inlined once by `scripts/generate-media-catalog.mjs`. `npm run check` fails if `services/mediaCatalog.ts` is out of date. Inline data keeps WebGL textures untainted and avoids runtime asset requests. Copilot receives design settings, not image pixels or filenames. Wording and colour choices are included in the user-triggered discussion.

## Build and preview

Requires a supported Node version from `package.json` (validated with Node 24).

```bash
npm ci
npx playwright install chromium
npm run ship:mock
open preview/index.html
```

`ship:mock` validates generated identities and metadata, typechecks the preview/test harness, runs browser tests, captures/verifies gallery screenshots, runs clean production Heft tests and lint, packages the solution, and audits the actual embedded agent ZIP, component schema and JavaScript.

`npm run preview:build` creates a self-contained local HTML preview without starting a server. Its host bridge and saved-design store are simulated; saves stay in memory until reload and never call OneDrive. This does not prove tenant behaviour. Add `?scoutTheme=dark`, `?mode=fullscreen`, `view=3d`, `motif=chomper`, `textPlacement=back` or `textWrap=around` to the preview URL to inspect those states. Browser tests and gallery capture run Chromium with SwiftShader (`--use-angle=swiftshader`) so the 3D view renders without a GPU.

## Deploy

Upload [`sharepoint/solution/ugly-christmas-jumper-designer.sppkg`](sharepoint/solution/ugly-christmas-jumper-designer.sppkg) to the tenant app catalog and deploy it. The package includes its generated Teams/Copilot agent archive; a separate copy is produced at `teams/ugly-jumper-designer.zip`. Follow your tenant's supported SPFx Copilot Component installation policy.

The app's display name is **Ugly Christmas Jumper Designer**. The plugin label is **Ugly Jumper Designer** to fit the 20-character plugin limit. The project/npm name is `ugly-christmas-jumper-designer`.

The solution ID is `70457a5b-1ff5-408d-83a6-fe8839b6ecf2` with a new feature ID. This is a new SharePoint solution identity, not an in-place upgrade of the previous package. Remove the previous solution before deploying this package, because component and Teams app identities have been retained. The OneDrive app-folder identity is unchanged, so previously saved designs remain available when the same SPFx identity is used.

For authenticated developer review, replace `{tenantDomain}` in `config/serve.json` with your tenant domain and run `npm start`. The target page is `/_layouts/CopilotWorkbench.aspx`.

### OneDrive setup and least privilege

The package requests only the delegated Microsoft Graph permission **`Files.ReadWrite.AppFolder`**. After uploading the package, approve that request in **SharePoint admin center > Advanced > API access**. The user must have a provisioned OneDrive and be signed in. SPFx supplies the Graph client and token; there are no client secrets, separate sign-in prompts, application-only permissions or fallback requests for `Files.ReadWrite` / `Files.ReadWrite.All`.

The adapter accesses `/me/drive/special/approot` only, creating the app folder on first use. Design files are named `ugly-jumper-{name}--{unique-id}.json`, contain a versioned settings document with embedded PNG artwork, and are limited to 8 MB each. Refresh lists only matching jumper files and follows Graph pagination. Load checks size and validates the format, settings and raster image before replacing the draft. Invalid or deleted files and missing consent leave the current draft unchanged. Reset does not delete saved designs; users can manage files in OneDrive.

**SPFx identity boundary:** Graph's app folder is associated with the calling Entra application, not this solution's GUID or display name. SPFx uses its shared extensibility principal, so the folder is normally `Apps/{SPFx Entra application name}` and may be shared with other SPFx solutions using that identity. The filename prefix separates this sample's files, but is not an authorization boundary. Tenant-wide SPFx API grants are shared, and pre-existing broader grants are not narrowed by this sample. A dedicated Entra application would be needed for per-solution folder isolation.

Saving is the explicit action that uploads wording, settings, the processed image and its filename to the user's OneDrive. Neither saved-file contents nor image pixels/filenames are sent to Copilot; the existing design-summary bridge still includes wording and visual settings. No images are uploaded merely by choosing a local file.

References: [OneDrive app folders and permissions](https://learn.microsoft.com/en-us/graph/onedrive-sharepoint-appfolder), [SPFx Copilot data access and API approval](https://learn.microsoft.com/en-us/sharepoint/dev/spfx/copilot/access-data).

## Verified evidence

Run `npm run ship:mock` for the current unit/browser totals and generated evidence.

- **Unit tests** cover the model, the artwork layout and the host adapter.
- **Browser tests** cover:
  - export contents, including the PNG signature and size and that edits change the image;
  - text placement and wrapping;
  - every built-in motif;
  - sleeve angle when the `sleeveAngle` feature flag is enabled in `src/copilotComponents/christmasJumperDesigner/featureFlags.ts` (disabled by default);
  - 3D turn and tilt grab handles by mouse and keyboard;
  - 3D rendering, rotation by pointer, buttons and keyboard;
  - the fallback when WebGL is unavailable;
  - image validation and removal;
  - draft continuation and bridge failure handling;
  - named saves, replacement confirmation, settings/artwork restoration and clearing previous artwork;
  - light and dark layouts at 360, 768 and 1280 px;
  - keyboard access and 200% zoom.

The shipping command runs lint, production compilation and a package audit. Current package sizes and hashes are recorded in `evidence/package-audit.json`.

Screenshots: [`assets/designer-fullscreen.png`](assets/designer-fullscreen.png), [`assets/designer-3d.png`](assets/designer-3d.png), [`assets/designer-inline.png`](assets/designer-inline.png), [`assets/designer-dark-mobile.png`](assets/designer-dark-mobile.png). Machine-readable results, dependency baseline, shipping log and package hash are in `evidence/`.

## Limits

This is an illustration demo, not an ordering or manufacturing system. Closing the component discards unsaved edits; save to OneDrive to restore the editable design on another device. Downloads are PNG illustrations, not editable designs or production knitting patterns. The 3D view needs WebGL. Without it, the designer says so, keeps editing, save/load and Copilot discussion available, and disables download. Text measurement uses a deterministic estimate, so very wide fonts may sit slightly differently from the estimate.

The Microsoft 365 Copilot logo is the full-colour file supplied in `assets/`, used as is. It is not an outline version. It is a Microsoft trademark and is not covered by the repository licence. The arcade chomper is an original Pac-Man-style homage, not the trademarked character artwork.

The interface uses a Christmas theme and custom Christmas jumper agent icons.

The reference requires an SPFx release-candidate baseline. Dependency installation reports upstream deprecations/audit findings; this work does not change that preview framework or claim production security certification.

**Tenant validation remains open:** approve the app-folder scope, save two named designs (including a custom image), reopen on another signed-in device, refresh and load both, and verify that denied consent or a deleted file leaves the current draft intact. Also check authenticated CSP/image/export permissions, WebGL availability in the Copilot host, real full-screen host transitions, iframe focus, screen-reader and forced/high-contrast behaviour. Mocked Graph and the offline harness are not deployment approval.