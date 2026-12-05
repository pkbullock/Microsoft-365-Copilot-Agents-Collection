# Ugly Christmas Jumper Plugin

A Cowork / Microsoft 365 Copilot plugin for the existing [Ugly Christmas Jumper Designer](../ugly-christmas-jumper-designer/README.md). Created with WIQD 1.2.0 using `plugin create`, `plugin add connector`, `plugin add agent` and `agent add action`.

The included agent reuses Jingles the knitting elf, the designer guidance and the four conversation starters from the solution's Copilot agent. The colour icon is a green version of the original red jumper; the outline icon is unchanged. The original agent and its icons are not modified.

## Package

| Property | Value |
| --- | --- |
| Display name | Ugly Christmas Jumper Plugin |
| Version | 1.0.0 |
| Plugin app ID | `a705cc97-9713-47ea-b358-c09c9a128e57` |
| SPFx solution ID | `70457a5b-1ff5-408d-83a6-fe8839b6ecf2` |
| Installable ZIP | [`ugly-christmas-jumper-plugin.zip`](ugly-christmas-jumper-plugin.zip) |

The plugin has a separate app identity from the existing Copilot agent. Keep that identity stable and increment `appPackage/manifest.json`'s `version` for plugin updates. The SPFx solution and its tool name remain unchanged.

The ZIP contains only five files at its root:

```text
manifest.json
declarativeAgent.json
ai-plugin.json
color.png
outline.png
```

`manifest.json` registers both an app-level MCP connector and the included declarative agent. The agent references `ai-plugin.json` for its MCP action. Instructions are inline so local ZIP creation leaves no unresolved file macros.

## MCP connection and permissions

Both entry points use the exact tenant-specific endpoint supplied for this plugin:

```text
https://pkbmvp.sharepoint.com/_api/mcp/beta/spfx?solutionId=70457a5b-1ff5-408d-83a6-fe8839b6ecf2
```

The beta path is intentional; it has not been silently replaced with the newer non-beta endpoint shown in current documentation.

This package follows Microsoft's [SPFx Copilot UX plugin guidance](https://learn.microsoft.com/sharepoint/dev/spfx/copilot/package-copilot-ux-component-as-plugin): use dynamic discovery at both entry points, no static tool-description catalog, an empty action `functions` array, and `run_for_functions: ["*"]`. The app manifest uses `devPreview` for this integration; the declarative-agent and action schemas are independently versioned at v1.8 and v2.4.

`authorization.type: "None"` / `auth.type: "None"` means no separate plugin credential flow for this SPFx integration. It does **not** make SharePoint anonymous or bypass the signed-in user's access, consent or tenant policies. No tokens, client secrets or credential references are packaged. The only app-manifest permission is `identity`; the scaffold's unused `messageTeamMembers` permission was removed.

OneDrive save/load still belongs to the underlying designer. Its explicit UI actions require tenant approval of delegated `Files.ReadWrite.AppFolder`; the plugin does not add broader drive access or claim to save/load files itself.

WIQD 1.2.0 emits a generic Cowork warning when no tool-description snapshot is supplied. The SPFx-specific documentation instead explicitly requires dynamic discovery and omitting that snapshot. This package follows the SPFx guidance; authenticated discovery and rendering must still be verified in the target Cowork client.

## Rebuild and validate

From this `plugin/` directory:

```bash
wiqd plugin validate --mode source --path . --env dev --json --skill wiqd --workflow plugin
```

Proceed only after source validation passes. WIQD's `plugin package --offline` does not support included declarative agents. To build this SPFx package locally without provisioning, use the documented five-file ZIP layout:

```bash
(
  cd appPackage
  python3 -m zipfile -c ../ugly-christmas-jumper-plugin.zip \
    manifest.json declarativeAgent.json ai-plugin.json color.png outline.png
)
wiqd plugin validate --mode package \
  --package-file ./ugly-christmas-jumper-plugin.zip \
  --json --skill wiqd --workflow plugin
```

Package validation uploads the ZIP to the Teams Developer Portal validator; it does not provision, publish or install the plugin. Source validation and final-ZIP validation passed for the supplied package, with zero package errors or warnings. These checks do not prove authenticated tool discovery or rendering.

The WIQD scaffold retains its lifecycle files and shared `dev` configuration, but no provisioning or publication has run. The ZIP already has its own literal app GUID for manual upload; it does not represent a WIQD-provisioned deployment.

## Tenant testing and distribution

Deploy and enable `../ugly-christmas-jumper-designer/sharepoint/solution/ugly-christmas-jumper-designer.sppkg` in the `pkbmvp` SharePoint tenant first, including its API permission approval. The plugin ZIP connects to that implementation; it does not deploy or duplicate the SPFx solution.

An administrator can then use Microsoft 365 admin center **Agents > Tools > Registry > Upload** to upload the ZIP and initially assign a test user or group, subject to the tenant's available preview features and policies. Neither this upload nor tenant-wide distribution has been performed.

An unauthenticated MCP initialization probe returned HTTP 401. Live authenticated MCP discovery, Cowork rendering, the included agent's four starters, inline/full-screen behaviour and OneDrive save/load still require tenant testing. Test the plugin-level connector and the included agent separately: one working does not establish that the other works.

When moving to another tenant, deploy the solution there and update both the connector's `mcpServerUrl` and the action runtime's `spec.url`, then rebuild and revalidate the ZIP. Also check the dynamically supplied UX CSP frame/resource origins for that tenant.
