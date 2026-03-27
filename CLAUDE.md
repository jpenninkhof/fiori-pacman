# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

- Follow SAPUI5 best practices for MVC development.
- Use TypeScript for new controllers and views.
- Use Fiori Elements (List Report/Object Page) for all OData v4 services.
- Run `ui5-linter` before committing any changes.
- Use `ui5 serve` to test locally.
- Use the `get_guidelines` tool of the UI5 MCP server to retrieve the latest coding standards and best practices for UI5 development before writing or modifying any UI5 code.
- Use `get_api_reference` to look up UI5 API documentation instead of relying on training data.
- Use `run_ui5_linter` to validate UI5 code after making changes.
- Use `run_manifest_validation` to validate manifest.json files.
- Use `get_project_info` to understand the current UI5 project structure before making changes.
- Use `create_ui5_app` when scaffolding new UI5 applications.
- Use `get_version_info` to check framework version compatibility.
- Use `get_typescript_conversion_guidelines` when converting UI5 code from JavaScript to TypeScript.
- Use `get_integration_cards_guidelines` and `create_integration_card` when working with UI Integration Cards.
- Always prefer UI5 MCP server tools over general knowledge for UI5-specific questions.

## Commands

```bash
npm start                # Start dev server with FLP (Fiori Launchpad) preview
npm run start-local      # Start dev server using local UI5 resources
npm run start-noflp      # Start without FLP wrapper
npm run build            # Production build (outputs to dist/)
npm run build:cf         # Cloud Foundry build with preload and cachebuster
npm run lint             # Run ESLint
npm run ts-typecheck     # TypeScript type check only (no emit)
npm run unit-test        # Run QUnit unit tests
npm run int-test         # Run OPA5 integration tests
npm run deploy           # Deploy to SAP BTP (Cloud Foundry)
```

Note: `npm start` and `npm run build` automatically run `ts-typecheck` first as a pre-hook.

## Architecture

This is an **SAP Fiori** application using **SAP UI5** (v1.146.0) with TypeScript, following the standard UI5 Component-based MVC pattern.

### Entry Flow

```
index.html  →  Component.ts  →  manifest.json  →  App.view.xml  →  Main.view.xml
```

- [webapp/index.html](webapp/index.html): Bootstraps the UI5 framework and loads the component
- [webapp/Component.ts](webapp/Component.ts): Root `UIComponent` — initializes the device model and router
- [webapp/manifest.json](webapp/manifest.json): Central config for routing, models, dependencies, and cloud navigation (semantic object: `Pacman-Play`)

### MVC Structure

- **Views** ([webapp/view/](webapp/view/)): XML-based UI declarations
- **Controllers** ([webapp/controller/](webapp/controller/)): TypeScript classes extending `sap.ui.core.mvc.Controller`
- **Models** ([webapp/model/models.ts](webapp/model/models.ts)): Factory for the device model (`sap.ui.Device` wrapped in a `JSONModel`)
- **i18n** ([webapp/i18n/i18n.properties](webapp/i18n/i18n.properties)): Resource bundle for all UI strings

### Routing

Single-route app defined in `manifest.json`: pattern `:?query:` maps to `TargetMain` (Main.view.xml).

### Testing

- **Unit tests** ([webapp/test/unit/](webapp/test/unit/)): QUnit, run via `npm run unit-test`
- **Integration tests** ([webapp/test/integration/](webapp/test/integration/)): OPA5 with Page Object pattern, run via `npm run int-test`

### Build Configs

| File | Purpose |
|------|---------|
| `ui5.yaml` | Production — proxies UI5 resources from ui5.sap.com |
| `ui5-local.yaml` | Local dev with hot-reload (port 35729) |
| `ui5-deploy.yaml` | SAP BTP deployment |
| `mta.yaml` | Multi-target app descriptor for Cloud Foundry |
| `xs-app.json` | SAP Cloud Platform route/auth config |

### TypeScript Setup

- Target: ES2022, module paths configured in [tsconfig.json](tsconfig.json)
- Transpilation to UI5 module format via `ui5-tooling-transpile`
- Strict mode enabled
