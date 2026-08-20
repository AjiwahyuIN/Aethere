# AGENTS.md — Aethere Shopify Theme

## Project

Aethere is a custom Shopify theme based on Dawn.

- Figma is the visual source of truth.
- Dawn is the Shopify commerce/functionality foundation.
- Final UI should follow Aethere, not Dawn.
- Stack: Shopify Liquid, semantic HTML, CSS, and vanilla JavaScript.

## Core Rules

- Use Shopify Liquid; do not introduce React, Vue, Tailwind, or another frontend framework.
- Keep JavaScript minimal and progressively enhanced.
- Do not hard-code merchant content when it should come from Shopify.
- Use `section.settings`, blocks, product/collection objects, metafields, or metaobjects where appropriate.
- Reuse snippets for repeated UI.
- Prefer existing Aethere tokens/components before adding new styles.
- Preserve accessibility and semantic HTML.
- Do not modify unrelated files.

## Dawn Usage

Dawn is a starting foundation, not the final visual system.

### Preserve when practical

- product forms
- variant logic
- price/inventory logic
- cart/cart drawer behavior
- search/predictive search
- collection filtering/sorting
- pagination
- localization
- accessibility utilities

### May replace/restyle

- announcement bar
- header/navigation UI
- footer
- product card presentation
- visual sections
- layout and styling

Do not rewrite working Shopify commerce logic only to match Figma.

Before deleting or replacing a Dawn file, check references from:

- templates
- sections
- snippets
- assets/scripts
- section groups

Delete unused Dawn presentation files only when their dependencies are understood.

## Shopify Architecture

Use the smallest appropriate building block:

- **Template** — page composition (`product.json`, `collection.json`, etc.)
- **Section** — standalone editable page section
- **Block** — repeatable/editable item inside a section
- **Snippet** — reusable UI or Liquid logic

Avoid duplicating the same component across multiple sections.

## Figma MCP Workflow

For each task:

1. Read this file first.
2. Inspect only the relevant Figma node(s).
3. Inspect only the directly related Shopify/Dawn files.
4. Decide: reuse, modify, replace, or create.
5. Implement the smallest safe change.
6. Compare the result with Figma.
7. Run validation.

Do not re-analyze the entire Figma file or codebase unless explicitly asked.

Figma controls visual decisions such as:

- layout
- spacing
- typography
- colors
- sizing
- responsive behavior

Do not blindly copy near-identical Figma values. Reuse existing Aethere tokens and normalize recurring values when appropriate.

## Change Boundaries

- Keep changes scoped to the requested component.
- Do not perform broad refactors without explicit need.
- Do not rename or delete working files unnecessarily.
- Do not change Shopify commerce behavior unless required by the task.
- Do not add libraries when native Liquid/CSS/JS is sufficient.
- Avoid global CSS overrides when a component-scoped solution works.
- Preserve existing Theme Editor settings unless replacement is intentional.
- Never commit credentials, tokens, secrets, or local environment files.

## Daily Prompt Pattern

Use short task prompts:

> Implement the `[component]` from Figma using Figma MCP. Follow `AGENTS.md`. Inspect only relevant Figma nodes and related theme files. Preserve existing Shopify functionality, reuse Dawn logic where appropriate, match Figma closely, and do not modify unrelated files. Run Theme Check afterward.

For visual refinement:

> Compare the current `[component]` with Figma. Preserve working functionality and make only the smallest visual changes needed.

## Before Commit

- [ ] Target component matches the relevant Figma design.
- [ ] Desktop and mobile behavior checked.
- [ ] Shopify merchant content remains dynamic where appropriate.
- [ ] Existing Dawn commerce functionality still works.
- [ ] No unrelated files were changed.
- [ ] No unnecessary dependency/library was added.
- [ ] Accessibility basics remain intact.
- [ ] `shopify theme check` passes, or remaining warnings are understood.
- [ ] Local preview tested with `shopify theme dev`.
- [ ] `git diff` reviewed.
- [ ] No secrets or local-only files are staged.

## Commit Style

Prefer small, focused commits.

Examples:

```text
Implement Aethere announcement bar
Implement Aethere header
Refine mobile navigation
Implement featured products section
Fix product variant UI
```
