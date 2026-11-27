# Mindweave Christmas jumper designer

An offline SPFx Copilot UX Component for creating a festive jumper. Thread suggests; you decide.

## Approved brief

One independently routed component, `ChristmasJumperDesigner`, opens a compact inline editor or an isolated full-screen design studio. Both views edit the same instance-local design. This is not a Copilot Studio agent or a SharePoint web part.

The knitted jumper is the signature visual, shown as a 2D flat lay or a rotatable three.js 3D model. Both views use the same artwork. You can:

- edit the fabric, trim and pattern-accent colours;
- add wording, choosing its placement (chest, centre, hem, back or a sleeve) and wrapping (single, wrapped, arched or all the way around);
- choose a pattern that runs around the body and follows the sleeve angle;
- pick artwork: reindeer, an arcade chomper, a snowflake, the Microsoft 365 Copilot logo, or a local image;
- add baubles.

Reset the draft or download the design. Nothing is ordered or uploaded to a service.

The Mindweave brand manual supplies Linen surfaces, Aubergine/Twilight headers, Loom Purple controls, restrained Spark Orange decoration, sentence-case headings, Aptos/Segoe typography and a single flowing thread band. Logo artwork is not included in this folder, so the UI uses ordinary organisation text, not a recreated logo.

## Design contract

- Inline: short branded header, large garment preview, compact labelled editing controls.
- Full screen: the same live garment alongside a wider editing panel, with design details and export.
- Fabric presets: Christmas red, ice blue, evergreen; colours remain garment content, not interface accents.
- Accessible labels, visible focus, non-colour selection indicators, reduced motion, dark mode and reflow at 360, 768 and 1280 pixels.
- Session-local design, no runtime network calls; image selection accepts local PNG/JPEG/WebP files.
- 3D view: sleeves joined to the body; rotate by grabbing the jumper, dragging turn/tilt handles, keyboard or buttons, plus optional spin; falls back to 2D with an explanation when WebGL is unavailable.
- Export is a downloadable design illustration (SVG in 2D, PNG in 3D), not a manufacturing specification.

## Routing

Tool: `ChristmasJumperDesignerTool` (the generated tool for `ChristmasJumperDesigner`). Use for visual Christmas jumper design in 2D or 3D, colours, wording placement and wrapping, patterns, baubles and artwork. Do not use for ordering garments, prices, fulfilment, or unrelated clothing advice.

Example prompts:

- “Design a green Christmas jumper with reindeer and the text Merry Christmas.”
- “Show an ice-blue jumper with baubles.”
- “Show a red Christmas jumper in 3D with a snowflake and Ho ho ho all the way around.”
- “Open the Christmas jumper designer.”

## Delivery

Follow [the approved plan](todo.md) and [the golden creation rules](agentic-creation-rules-golden.md). Supported Yeoman scaffolding, React 18, Fluent UI v9, Griffel, Heft, focused tests, visual evidence and a production `.sppkg` are required. Tenant-authenticated Workbench validation is a separate external prerequisite.

The complete project is in [`mindweave-festive/`](mindweave-festive/README.md). The production package is [`mindweave-festive/sharepoint/solution/mindweave-festive.sppkg`](mindweave-festive/sharepoint/solution/mindweave-festive.sppkg).

![Mindweave Christmas jumper studio](mindweave-festive/assets/designer-fullscreen.png)

![Mindweave Christmas jumper in 3D](mindweave-festive/assets/designer-3d.png)

## Run locally

```bash
cd mindweave-festive
npm ci
npx playwright install chromium
npm run ship:mock
open preview/index.html
```

The preview is a single offline HTML file; Copilot bridge actions are simulated. See the project README for deployment and limitations.
