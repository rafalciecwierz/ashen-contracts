# Design — Ashen Contracts

The visual direction of the game: first the brief everyone agreed to (DS-02), then, once a direction is chosen, the style guide that new components follow (DS-05). Agents building UI read this file together with the `frontend-design` skill; where they disagree, this file wins.

**Status:** brief agreed (2026-11-26); style guide written (2026-12-01). Landing page chosen: Forge (`docs/design/round-1/forge.html`), built on the owner's `logo-start.png`. Game screens chosen (2026-11-27): Reliquary (`docs/design/round-2/reliquary.html`), refined in round 3.

**Reliquary: what stays, what changes.**

- Stays: the palette (char, bronze, blood, fire) and the ornaments (gothic spiked corners, spiked plaques, diamond sockets); the energy orb of liquid fire in the left column; the game-icons.net icons; reward and item slots with rarity borders and tooltips.
- Changes: the primary button ("Go again") is no longer blood red. Round 3 compared gold, ember, verdigris and blood; the owner picked **gold** (2026-11-27): it belongs to the bronze frames, and fire stays reserved for energy. Individual components will be reworked as they are built.
- Borrowed from Panorama: the location art itself (the layered SVG landscapes of the Clearing, the Old Forest and so on), shown above the event text inside Reliquary's own frame. Panorama's frame and caption style are not taken.

**Lesson from round 1:** five skins over one skeleton (centred title, divider, drop cap, two buttons, chips, round portrait, three stat tiles) all read as generated. A direction has to change the composition and borrow the vocabulary of real games (a scene, a map with pins, cards, an orb, item slots), not only the texture. Real illustration lifts a screen more than any CSS ornament.

## Brief

### Audience and the job of each screen

Two audiences, both first-class:

- **A recruiter** gives the project half a minute. The landing page is the showpiece: the strongest, most atmospheric screen, with continuous motion allowed.
- **A player** comes back several times a day and reads a lot of narrative text. The game screens are practical first, but still beautiful and in the game's mood. A plain, generic app look is not acceptable anywhere.

### Character

- **Heavily ornamented, not light.** The interface itself carries the mood, not just the text: dungeon, tome, Dungeons & Dragons, the Witcher. Frames, borders, dividers, initials, textures and icons are welcome.
- **Narrative text stays central.** Ornament frames the story; it never competes with it for legibility.
- **References:** Andrzej Sapkowski's _Witcher_, _Darkest Dungeon_, _Fallen London_ / _Sunless Sea_.
- **Clean slate.** The earlier mockups (Chronicle and the others) and their draft tokens were deleted; they are in git history only. No earlier choice of colour, font or layout carries over by default.

### Ornament sources

Anything that works: SVG drawn in code (frames, corners, dividers, initials, noise textures), raster textures, icons. Every third-party asset needs a licence that allows it in a public repo:

- textures: CC0 (e.g. ambientCG, Poly Haven), or made in-house;
- icons: [game-icons.net](https://game-icons.net) (CC BY 3.0), credited in the footer and README;
- fonts: open licences (OFL), self-hosted through `next/font`.

### Logos

The owner's logos are in `docs/design/assets/logo/`. They set the mood but are not final, and a proposal may draw its own mark:

- `logo-start.png`: forged, cracked iron lettering, a phoenix in a rune circle, embers, chains, a skull, on dark stone. Photorealistic and grim.
- `logo-game.svg`: an inked, cel-shaded mark in gold and violet, with crossed swords, a rose, a bird skull and a scroll with a wax seal.

The two speak different visual languages (grim realism against stylised illustration). Which one the game follows is an open question for round 1, not a given.

The violet in `logo-game.svg` is not a brand colour: it came from the template's `brand-*` token in `packages/ui/src/styles/theme.css`, which was put into the logo's prompt. It reads as generic, so it carries no weight in the proposals; a direction uses violet only if it has its own reason (for example, witchcraft or arcane magic).

### Motion

- **Landing page:** continuous ambient motion is fine (embers, smoke, flicker).
- **Game screens:** none, or barely perceptible. Motion answers the player's actions (an outcome appearing, the energy meter filling), not the passing of time. One exception: a low wave rolls across the energy orb's surface (two layers, 12 s and 19 s a loop), because the orb is living fire and a still liquid reads as a static image. It stops when the player prefers reduced motion, and the small orb in the mobile top bar doesn't move.

### Mobile

First-class, with its own layout. The desktop three-column shell from `docs/GAME_DESIGN.md` "Screen layout" becomes one column with a bottom bar: Map, Character, Journal, and More, which opens a sheet with the rest (Stronghold, Ranking, Settings). The character view also opens from the avatar in the top bar.

### Non-negotiable floor

Every proposal and every component meets these, however ornate:

- text contrast WCAG AA (4.5:1 body, 3:1 large text), measured against the texture behind it, not a flat colour;
- ornaments are `aria-hidden` and carry no information that isn't also in text;
- visible keyboard focus on everything interactive;
- `prefers-reduced-motion` turns animation off;
- touch targets at least 44 px;
- fonts cover Polish (ą, ć, ę, ł, ń, ó, ś, ź, ż): content is English for now, a Polish locale comes later.

### What to avoid

The `frontend-design` skill lists the traits that make generated design look generated. They are not banned outright, but each needs a reason specific to this game: a near-black background with one warm orange accent; a cream background with a serif and a terracotta accent; tracked all-caps eyebrow labels above every heading; meta strings joined with middle dots; a monospace face for small data labels; identical rounded cards with the same soft shadow.

## Process

1. **Round 1, sketches** (`docs/design/round-1/`): as many directions as are worth trying, each as a landing page and the desktop game screen, with a clickable path: "Log in" on the landing page opens the game screen. Outcome: the Forge landing page; no game screen.
   **Round 2, game views** (`docs/design/round-2/`): four new game screens in the Forge family, each with its own composition. Outcome: Reliquary, with Panorama's location art.
   **Round 3, refinement** (`docs/design/round-3/`): the Forge landing leading into Reliquary, desktop and mobile, with a component sheet (`components.html`) and the styles in one file of custom properties (`reliquary.css`). Overview of all rounds: `docs/design/index.html`.
2. **Round 2, full versions** of the chosen one or two: mobile, a component sheet (button, input, panel, energy meter, navigation item), and the whole loop: map → the forest → outcome → "Go again" / "Back to map".
3. **Round 3, refinement** of the winner.
4. **Then:** tokens can be written as soon as the direction is chosen (DS-03, done: `packages/ui/src/styles/theme.css`); components are extracted into Storybook from the finished desktop and mobile design (DS-04, done); this file becomes the style guide (DS-05, done: "Style guide" below).

Each round has an `index.html` comparing its directions. Prototype copy is English and follows the tone of `docs/GAME_DESIGN.md`.

**Judging each round** (the agent scores and explains, the owner decides):

1. mood: does it feel like the Witcher, _Darkest Dungeon_, _Fallen London_?
2. legibility over a long reading session;
3. distinctiveness: does it pass the `frontend-design` test for generated design?
4. mobile;
5. cost to build in Tailwind and `packages/ui`.

## Location art

Every location has a landscape in one style: layered silhouettes, mist and one light source, rendered to SVG from a data spec. The rules and the procedure are the `location-art` skill (`.claude/skills/location-art/`, rules in its `STYLE.md`); every scene is shown in `docs/design/locations.html`.

## Style guide

How to build UI in the chosen direction. The tokens are in `packages/ui/src/styles/theme.css` (`docs/DECISIONS.md` #025), the components in `packages/ui` (see them in Storybook: `pnpm --filter ui storybook`), and the procedure for a new component is the `ui-component` skill (`.claude/skills/ui-component/`). The prototypes in `docs/design/round-3/` show the intent; where they and this guide disagree, this guide wins.

### Principles

1. **The story comes first.** Narrative text sits on a calm surface in the body face at `text-body` or larger. Ornament frames a screen; it never sits behind or inside running text.
2. **Square-cut metal, not rounded plastic.** Edges are bronze lines and bevels; shapes are cut with clip-paths (`clip-notch`, `clip-plaque`) or framed with corner spikes. No rounded cards, pills or soft drop shadows. Round shapes are kept for things that are round in the world: the orb, the avatar's medallion, a radio's ring.
3. **Every colour has one job.** Fire (`energy`) means energy, gold (`primary`) means the primary action, red (`danger`, `error`) means a problem, bronze (`frame`) is structure. A colour borrowed for decoration stops meaning anything.
4. **Depth runs in fixed planes.** `well` (sunken: inputs, sockets) is darker than `bg` (the page), which is darker than `surface` (panels), which is darker than `surface-raised` (panel tops, hover). A control never sits on a plane darker than the one it is sunk into.
5. **Motion answers the player.** On game screens things move when the player acts (a fill level eases, a menu opens), behind `motion-safe:`. The one ambient motion is the orb's wave (see "Motion" above).

### Tokens

Style only with tokens: Tailwind's default palette, type sizes, radii and shadows are cleared, so `text-sm` or `bg-zinc-900` generate nothing. Arbitrary values are for geometry (a clip-path, a mask, a gradient's stops), and their colours still come from tokens (`var(--color-frame-hi)`).

| Role              | Tokens                                                                                                                      | Use                                                                                          |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Surfaces          | `well`, `bg`, `surface`, `surface-raised`                                                                                   | the four planes, darkest first                                                               |
| Text              | `ink`, `ink-muted`                                                                                                          | body and headings; labels, captions, secondary text                                          |
| Metal             | `frame`, `frame-hi`, `frame-lo`                                                                                             | borders and rules; links and ornament highlights; inner bevels and dividers                  |
| Primary action    | `primary`, `primary-hi`, `primary-lo`, `on-primary`                                                                         | the one main button of a screen, a picked choice                                             |
| Energy and focus  | `energy`, `energy-hi`, `energy-lo`, `focus`                                                                                 | the orb, energy costs, the current navigation item; focus outlines and rings only            |
| Danger and errors | `danger`, `danger-lo`, `error`                                                                                              | invalid field borders, destructive actions; error text                                       |
| Rarity            | `common`, `rare`                                                                                                            | item borders; `common` is also the dimmed text of a locked or disabled item                  |
| Type              | `font-heading` (Metamorphous), `font-body` (EB Garamond); `text-small`, `text-body`, `text-h3`, `text-h2`, `text-h1`        | headings, plaques, numbers and buttons in the heading face; everything else in the body face |
| Shape and depth   | `clip-notch`, `clip-plaque`, `rounded-sm`; `shadow-panel`, `shadow-inset`, `shadow-frame`, `shadow-bar`, `text-shadow-halo` | buttons, plaques; inputs and menus; floating, sunken, framed, the top bar; text over fire    |
| Motion            | `ease-settle`, `animate-wave`                                                                                               | things coming to rest; the orb's surface                                                     |

`text-small` (16 px) is the floor: nothing is smaller. Each text colour's contrast against the surfaces it is used on is in a comment next to it in `theme.css`.

**A new token** goes into `theme.css` with its contrast in a comment if it is a text colour; a new type size, shadow or text-shadow name also goes into `cn()` (`packages/ui/src/utils/cn.ts`), or tailwind-merge treats it as a colour and drops a class.

### Components

Reuse before building. What exists, and when to use it:

| Component                      | Use for                                                                                                                                                                                                       |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Button`                       | `primary` for the one main action of a view, `secondary` for the rest; `asChild` around a `<Link>` for a navigation that looks like a button                                                                  |
| `Panel`                        | any boxed view; `ornate` (corner spikes) for the one main panel of a screen only                                                                                                                              |
| `Typography`                   | every heading and paragraph: `variant` (`h1`, `h2`, `h3`, `body`, `small`, `caption`) is the look, `as` the element when the outline needs another heading level, `tone` (`ink`, `muted`, `error`) the colour |
| `Modal`                        | a dialog that blocks the screen until answered                                                                                                                                                                |
| `Input`                        | a text field with its label and error                                                                                                                                                                         |
| `Choice`                       | a card around a radio (one pick: a race) or a checkbox (several picks), inside a `fieldset` with a `legend`                                                                                                   |
| `Orb`                          | energy: `lg` in the left column, `sm` in the mobile top bar                                                                                                                                                   |
| `Meter`                        | any other value in a range (experience)                                                                                                                                                                       |
| `NavItem`                      | a navigation plaque; `current` for the page shown, `locked` with a `hint` for what isn't available yet                                                                                                        |
| `Navbar`, `Avatar`, `UserMenu` | the top bar, the player's medallion, and the account menu behind it                                                                                                                                           |

### Ornament

- Ornaments are `aria-hidden` SVG or pseudo-elements and never carry information that isn't also in text.
- Corner spikes belong to the one main panel of a screen (`Panel ornate`, `Modal`); a screen full of spiked boxes has no focus.
- Icons come from [game-icons.net](https://game-icons.net) (CC BY 3.0, credited). Components take an icon as a prop; the library doesn't ship a set.
- Location art follows the `location-art` skill.

### Do and don't

| Do                                                                                                          | Don't                                                                                         |
| ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| use native elements (`button`, `a`, `input`, `fieldset`) and Radix for anything composite                   | rebuild a checkbox or a menu out of `div`s                                                    |
| set text through `Typography`, choosing the heading level by the page outline and the variant by the design | write `<h1 className="font-heading text-h2 …">` by hand, or pick a heading level for its size |
| draw a clipped shape on `::before`/`::after` and keep the element unclipped (see `Button`)                  | put `clip-path` on a focusable element: it clips the focus outline                            |
| show a state with shape or text as well as colour (a radio's dot, "unlocks later")                          | rely on colour alone, or dim text with opacity until it fails contrast                        |
| compute contrast by hand where axe can't (text over a pseudo-element or a gradient)                         | take axe's "incomplete" as a pass                                                             |
| take the caller's `className` last through `cn()`                                                           | join class strings by hand, so an override ends up next to the class it should replace        |
| let the layout set a component's width                                                                      | give a component a fixed width                                                                |
| write comments that explain a technique or a constraint                                                     | write comments that describe what the component looks like                                    |

### Checklist for a new component

1. **Needed?** Nothing in the table above covers it, and it isn't a variant of something that does.
2. **Where:** `packages/ui` when it is generic UI; next to its route in `_components/` when one screen uses it (CLAUDE.md "Where components live").
3. **Built from tokens only**, with `cn()` and the caller's `className` last.
4. **Semantics:** a native element or a Radix primitive; an accessible name; decorative parts `aria-hidden`.
5. **States:** hover, `focus-visible` (an outline in `focus`, never removed without a replacement), disabled or locked, and checked or current where they apply.
6. **Contrast** at least 4.5:1 for text (3:1 for large text and for borders that carry meaning), computed by hand wherever axe reports "incomplete".
7. **Touch targets** at least 44 px (`min-h-12` is 48).
8. **Motion** only in answer to the player, and behind `motion-safe:`.
9. **Stories:** one per state, a `play` test for behaviour (keyboard, roles, the state it reports), and axe passing; exported from `src/index.ts`.
10. **Looked at:** a Storybook screenshot of every state next to the round-3 prototypes, at desktop and at 390 px wide when the layout changes on mobile.
