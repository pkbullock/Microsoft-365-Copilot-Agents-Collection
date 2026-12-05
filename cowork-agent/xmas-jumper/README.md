# Ugly Christmas Jumper Designer

A SPFx Copilot UX Component for creating a festive jumper, with optional OneDrive save/load. Jingles the knitting elf suggests; you decide.

## Approved brief

One independently routed component, `ChristmasJumperDesigner`, opens a compact inline editor or an isolated full-screen design studio. Both views edit the same instance-local design. This is not a Copilot Studio agent or a SharePoint web part.

The knitted jumper is the signature visual, shown as a rotatable three.js 3D model. You can:

- edit the fabric, trim and pattern-accent colours;
- add wording, choosing its placement (chest, centre, hem, back or a sleeve), wrapping (single, wrapped, arched or all the way around) and height;
- choose a pattern that runs around the body and follows the sleeves;
- pick artwork: reindeer, an arcade chomper, a snowflake, the Microsoft 365 Copilot logo, or a local image, and nudge it higher or lower;
- add baubles.

Reset the draft, download the design, or save named designs to your OneDrive. Saving explicitly uploads the settings and any uploaded artwork; nothing is ordered or saved automatically.

The frame uses a Christmas theme: a night-sky header with twinkling string lights, falling snow and snowy hills, holly-red controls with evergreen and gold accents, a candy-cane stripe, frosty light mode and midnight dark mode, with Aptos/Segoe typography.

## Design contract

- Inline: short festive header, large garment preview, compact labelled editing controls.
- Full screen: the same live garment alongside a wider editing panel, with design details and export.
- Fabric presets: Christmas red, ice blue, evergreen; colours remain garment content, not interface accents.
- Accessible labels, visible focus, non-colour selection indicators, reduced motion, dark mode and reflow at 360, 768 and 1280 pixels.
- The working draft stays session-local until you choose Save. OneDrive access uses delegated `Files.ReadWrite.AppFolder`, not access to the rest of the user's drive. Image selection accepts local PNG/JPEG/WebP files.
- 3D view: sleeves joined to the body; rotate by grabbing the jumper, dragging turn/tilt handles, keyboard or buttons, plus optional spin; when WebGL is unavailable the designer explains this and keeps editing available.
- Export is a downloadable PNG of the current 3D angle, not a manufacturing specification.

## Routing

Tool: `ChristmasJumperDesignerTool` (the generated tool for `ChristmasJumperDesigner`). Use for visual Christmas jumper design in 3D, colours, wording placement and wrapping, patterns, baubles and artwork. Do not use for ordering garments, prices, fulfilment, or unrelated clothing advice.

Example prompts:

- “Design a green Christmas jumper with reindeer and the text Merry Christmas.”
- “Show an ice-blue jumper with baubles.”
- “Show a red Christmas jumper in 3D with a snowflake and Ho ho ho all the way around.”
- “Open the Christmas jumper designer.”

## Delivery

Follow [the approved plan](todo.md) and [the golden creation rules](agentic-creation-rules-golden.md). Supported Yeoman scaffolding, React 18, Fluent UI v9, Griffel, Heft, focused tests, visual evidence and a production `.sppkg` are required. Tenant-authenticated Workbench validation is a separate external prerequisite.

The complete project is in [`ugly-christmas-jumper-designer/`](ugly-christmas-jumper-designer/README.md). The production package is [`ugly-christmas-jumper-designer/sharepoint/solution/ugly-christmas-jumper-designer.sppkg`](ugly-christmas-jumper-designer/sharepoint/solution/ugly-christmas-jumper-designer.sppkg).

![Christmas jumper workshop](ugly-christmas-jumper-designer/assets/designer-fullscreen.png)

![Christmas jumper in 3D](ugly-christmas-jumper-designer/assets/designer-3d.png)

## Cowork plugin

The separate [Ugly Christmas Jumper Plugin](plugin/README.md) was created with WIQD and connects to the deployed solution's SPFx MCP endpoint. It includes Jingles and the existing designer guidance, with a green-jumper colour icon to distinguish it from the original agent.

The [plugin ZIP](plugin/ugly-christmas-jumper-plugin.zip) has passed WIQD source and package validation. It has not been provisioned, published or tenant-tested; see the plugin README for deployment prerequisites and the preview dynamic-discovery configuration.

## Run locally

```bash
cd ugly-christmas-jumper-designer
npm ci
npx playwright install chromium
npm run ship:mock
open preview/index.html
```

The preview is a single offline HTML file; Copilot bridge actions and saved designs are simulated. Preview saves last only until reload. See the project README for OneDrive permission approval, deployment and limitations.
