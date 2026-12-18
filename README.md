# Recipe Visualizer for Obsidian

Interactive recipes in Markdown using the official [Recipe Visualizer engine](https://github.com/Kumo-HQ/recipe-visualizer), bundled at build time. No account, API key, public recipe URL, or AI provider is required.

## Install

Until the community directory approves the plugin, download `main.js`, `manifest.json` and `styles.css` from the versioned GitHub release. Place them together in your vault's `.obsidian/plugins/recipe-visualizer/` directory. Enable Recipe Visualizer in Settings → Community plugins (after reviewing the plugin).

## Import from the Playground

1. Export Recipe JSON and optionally Visualizer/Display JSON from the [Playground](https://kumo-hq.github.io/recipe-visualizer/playground/).
2. In an editable note, open the command palette and choose **Recipe Visualizer: Import recipe JSON into current note**.
3. Paste or select the two JSON files, or select a combined JSON document with `recipe` and `display` keys. Click Insert recipe.
4. Switch to Reading view or Live Preview. The shared rendering controls allow changing layout and servings. Use **Save display settings** to save the current settings into the note, or **Copy recipe JSON** to copy both documents.

## AI editing

Recipes are ordinary Markdown fenced code blocks, not encoded URLs. Any AI tool with access to the vault can read and modify them. Use the same recipe and display schemas as the core engine. For example:

````markdown
```recipe-visualizer
{
  "recipe": {
    "title": "Garlic noodles",
    "ingredients": [{"id":"noodles","label":"Noodles","quantity":{"amount":100,"unit":"g"}}],
    "actions": [
      {"id":"cook","label":"Cook noodles","uses":["noodles"],"after":[],"duration":5},
      {"id":"serve","label":"Serve","uses":[],"after":["cook"],"duration":0}
    ],
    "final":"serve"
  },
  "display": {"schemaVersion":"1.0","view":"graph","icons":"all"}
}
```
````

An AI agent should locate the exact fence, read both objects, validate with the [core engine instructions](https://github.com/Kumo-HQ/recipe-visualizer/blob/main/QUICKSTART.md), change only the requested object, and write the JSON back while preserving the surrounding note. Use the built-in editing capability of your chosen AI plugin/agent; this plugin does not provide a separate LLM or grant vault access. Manually check the rendered result. Invalid data is displayed as an error without changing the file.

Raw legacy Recipe JSON also renders. To export, use Copy recipe JSON and save the result as JSON, or copy the two objects separately back to the Playground. Presentation changes are temporary until explicitly saved.

## Network & privacy

Rendering is local. The bundled engine fetches the public Kumo HQ cooking catalog and artwork (GitHub/jsDelivr); custom image URLs may also be requested. No recipe JSON is uploaded by the adapter, no AI API or telemetry is included. Clipboard access is limited to writing the recipe and display JSON when you explicitly click **Copy recipe JSON**; the plugin does not read your clipboard. External URLs are subject to normal network privacy and availability. The core engine provides catalog fallbacks.

## Development and publishing

Node 24: `npm ci && npm test && npm run build`. The bundle includes the engine and CSS; no runtime NPM CDN is needed. PRs run read-only CI. Pushes to main, authenticated `recipe-visualizer-published` repository dispatches (payload `{"version":"0.1.8"}`), periodic registry reconciliation and manual dispatch all use a serialized release workflow. Releases keep package and manifest versions matching and attach the three Obsidian assets with GitHub attestation. Engine versions are pinned and validated; old dispatches do not downgrade. The release workflow must be allowed to commit release metadata to main; if branch protection forbids this, use a release PR or configure an appropriate bot exception rather than weakening protection. Initial community directory submission is manual. The adapter and shared Recipe Visualizer engine are MIT-licensed. See [LICENSE](LICENSE).

No repository-wide PAT is needed for local releases. Cross-repository dispatch uses a narrowly scoped GitHub App installed on this repository with Contents: write. The scheduled check is a fallback even without that App.
