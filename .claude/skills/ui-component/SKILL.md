---
name: ui-component
description: Build or change a component in packages/ui in the Ashen Contracts style (Reliquary), from the style guide in docs/DESIGN.md, with stories, a11y tests and a visual check. Use when the user asks for a new UI component, a new variant or state of an existing one, or a restyle of one.
---

# UI component

The style guide is `docs/DESIGN.md` "Style guide": principles, tokens, the existing components, ornament rules, do and don't, and the checklist. **Read it first, every time**; this skill is the procedure around it. The tokens are in `packages/ui/src/styles/theme.css`, the visual reference in `docs/design/round-3/` (`components.html`, `index.html`, `reliquary.css`).

## Steps

1. **Decide whether it is needed.** Check the guide's component table. If an existing component covers it, or a variant would, change that one instead. If one screen alone uses it, it belongs next to its route in `_components/` (CLAUDE.md "Where components live"), not in `packages/ui`; the rest of this skill still applies.
2. **Find the reference.** Look for it in the round-3 prototypes (search `reliquary.css` and the HTML for its class names). If it isn't there, build it from their vocabulary (wells, bronze lines, sockets, cut shapes) and say so in the report. Never copy the prototype's raw colours: map each to a token, and add a token only when no existing one has that role.
3. **Read a sibling.** Open the closest existing component and its stories (`Button` for a clipped shape and `asChild`, `Choice` for a native input styled through `has-*`, `NavItem` for current and locked states, `Orb` for a meter with motion) and follow its structure: `src/<name>/<name>.component.tsx`, a props interface extending the native element's attributes, `cn()` with the caller's `className` last.
4. **Build it** against the guide's checklist: tokens only, native element or Radix, accessible name, `aria-hidden` ornaments, every state, 44 px targets, `motion-safe:`. Comments explain a technique or a constraint, never the look.
5. **Write the stories** in `<name>.stories.tsx`: one per state, plus a `play` test for each behaviour (roles and names, keyboard, the state it reports). Assert inline sizes through `element.style`, not `toHaveStyle` (that compares computed pixels). Export the component and its props type from `src/index.ts`.
6. **Verify:**
   - `pnpm --filter @ashen-contracts/ui test` (every story, with axe), `lint` and `typecheck` in that package, `pnpm format:check`;
   - contrast by hand wherever the text sits on a pseudo-element, a gradient or an image (axe reports those "incomplete"), with the ratios written in the report;
   - Storybook (`pnpm --filter @ashen-contracts/ui exec storybook dev -p 6011 --ci --no-open`, in the background), then a screenshot of every story with the Playwright MCP into `.playwright-mcp/`. Look at them next to the prototype: does it sit among the other components, is focus visible, does anything overflow at 390 px? For motion, read `getComputedStyle(el).animationName` with and without `emulateMedia({ reducedMotion: 'reduce' })`. Stop Storybook afterwards.
7. **Update the docs** in the same change: a row in the guide's component table for a new component; a new token in the guide's token table; `docs/ARCHITECTURE.md` "Component library" if the component introduces a new technique.
8. **Report** to the user (in their language): the screenshots, any state or element without a prototype reference, the contrast pairs computed by hand, and anything the guide didn't cover (propose the guide change rather than working around it). Don't commit; propose a message (`feat(ui): add the <name> component`).
