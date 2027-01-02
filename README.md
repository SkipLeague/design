# @skipleague/design (SkipUI)

The shared SkipLeague design system (roadmap #17 / #60) — tokens + React components
so every SkipLeague app uses one set of primitives instead of per-app copies.

## Installing in an app

Published to the public npm registry — a normal dependency, no `.npmrc` and no
token. Add it to the app's `package.json`:

```jsonc
// package.json
"dependencies": {
  "@skipleague/design": "^0.18.0"
}
```

`dist/` is committed to this repo and is exactly what gets published — there is
no build step on install. To pull a newer version later, bump the version
range and reinstall, same as any npm package.

```ts
import "@skipleague/design/tokens.css";
import { ProfileMenu, TopBar, AppLogo, ShareMenu } from "@skipleague/design";
```

## Maps

Two bundled datasets and one presentational component, for "where I've been"
choropleths. **No tile server, no API key, and no runtime dependencies** — the
geometry ships as plain SVG path data, so a consumer adds nothing to its
dependency tree and the map renders offline.

```tsx
import { ChoroplethMap, WORLD_PATHS, WORLD_MAP_WIDTH, WORLD_MAP_HEIGHT } from "@skipleague/design";

<ChoroplethMap
  regions={WORLD_PATHS}                       // or US_STATE_PATHS
  width={WORLD_MAP_WIDTH}
  height={WORLD_MAP_HEIGHT}
  visited={new Set(["US", "PT"])}             // ISO 3166-1 alpha-2
  ariaLabel={(drawn, total) => `World map. ${drawn} of ${total} visited.`}
  onSelect={setSelected}                      // omit for a static map
  selected={selected}
/>
```

| Dataset | Keys | Shapes |
|---|---|---|
| `WORLD_PATHS` | ISO 3166-1 alpha-2 (`"US"`) | 176 countries |
| `US_STATE_PATHS` | FIPS id (`"06"`) | 50 states + DC |

`US_STATE_PATHS` entries carry the full state name (`"California"`,
`"District of Columbia"`), which is the same string SkipPlatform's subdivision
`display_name` carries — so matching needs no crosswalk table.

**The component is dataset-agnostic.** It takes regions, a visited set and a
label; resolving *your* ids to map keys is the caller's job, because only the
caller knows what its ids are. `ariaLabel` receives how many visited regions
were actually drawn, so a caller holding a wider set than the map covers (every
subdivision on a trip, say, including ones outside the US) can't announce a
number the map visibly doesn't show.

Both datasets are generated, not hand-edited. `usStatePaths.ts` is rebuilt with
`scripts/generate-us-state-paths.mjs`; see each file's header for provenance and
licence.

## Usage

Import the tokens once at the app root, then use components anywhere:

```ts
import "@skipleague/design/tokens.css";
import { ProfileMenu } from "@skipleague/design";
```

```tsx
<ProfileMenu
  user={{ displayName: user.display_name, email: user.email }}
  currentSlug="skipracquetball"          // omit on the platform apex
  accountUrl="https://skipleague.com/account"
  onSignOut={logout}
  tone="light"                            // "dark" for dark headers (default)
/>
```

Pass `apps={appLinksFrom(session.apps)}`: the platform sends each person the apps
they can reach, already in order, with each app's lifecycle status. A new app
needs no change here. The current app is highlighted light-green and is not a link.

### App switcher: two columns and Edit (0.24.0)

Apps read left to right, then down, in two columns that are each as wide as their
own widest app. **Edit** rearranges them by mouse, touch, or keyboard (Space picks
an app up, the arrow keys move it, Space drops it, Escape puts it back). Done saves
to the person's SkipLeague account (`PUT <platform>/me/app-order`), so every app
and device follows. Products pass nothing for this.

- Edit is hidden when there is no session token (a dev bypass) or only one app.
  `appOrder={null}` always hides it; stories and tests pass their own `AppOrderStore`.
- The product's origin must be in the platform's `ALLOWED_ORIGINS`, as it must for
  session renewal. Otherwise Done reports that the order was not saved.
- **Narrow windows:** padding and gaps tighten first; type and icon sizes never
  change. When two columns still do not fit, the grid becomes one column. With the
  12 apps of January 2027 that happens only in edit mode, and only below about
  350px (checked at 320px: one column; 360px: two).
- **Short windows:** the app list scrolls and the account actions stay below it.

## Exports

- `ProfileMenu`, `AppBadge`, `AppLogo`, `TopBar`, `TopBarDetail`, `TopBarWordmark`, `TopBarIconButton`, `TopBarBackButton`, `useScrolledPast`, `ShareMenu`
- `SkipLeagueLogo` — the SkipLeague parent-brand logo (the approved SL monogram tile). Product glyphs stay `AppLogo`. See **[docs/BRANDING.md](./docs/BRANDING.md)** for usage rules, sizes and the asset files.
- `@skipleague/design/brand/skipleague/<png|icons>/<file>` — the parent-logo PNGs, favicons, manifest icons and the iOS app-icon source.
- `Button`, `Card`, `Field`, `Input`, `Select`
- `SKIPLEAGUE_APPS`, `SKIPLEAGUE_ACCOUNT_URL`, type `AppLink`
- `@skipleague/design/tokens.css` — the design tokens (CSS variables)
- `@skipleague/design/host` — what the page runs in (browser or the iSkip app) and the capabilities that differ (share, save a file, print, open a link or another product). No React, no Capacitor.
- `@skipleague/design/session` — the SkipLeague sign-in session for a product page (capture `?token=`, the access token, renewal, sign-in redirect, sign-out). No React, no Capacitor.

## Host and session (`/host`, `/session`)

Two small, dependency-free entry points so product pages behave the same in a
browser tab and inside the iSkip app (MyEcosystem ADR 0014, proposal section
3.5). The app gives product pages no native bridge; these wrap the plain web
APIs it makes work natively.

```ts
// main.tsx, BEFORE React renders
import { captureTokenFromUrl, configureSession } from "@skipleague/design/session";
if (import.meta.env.VITE_SKIPLEAGUE_URL) configureSession({ platformUrl: import.meta.env.VITE_SKIPLEAGUE_URL });
captureTokenFromUrl(); // stores ?token= under skipplatform_token and strips it from the URL

// API client
import { getAccessToken, renew, redirectToSignIn, signOut } from "@skipleague/design/session";
// on 401: const token = await renew(); if (!token) redirectToSignIn();
// sign-out button: clear product caches, then signOut(); (always goes through /logout)

// Capabilities: feature-detect, never version-sniff
import { getHost } from "@skipleague/design/host";
const host = getHost();
if (host.has("print")) host.print(); else offerPdf(); // print is unavailable in the app
await host.saveFile(pdfBlob, "trip.pdf");             // app: native share sheet
```

## Build

```bash
npm install
npm run build   # tsc → dist/
```

## Releasing a new version

See **[docs/RELEASING.md](./docs/RELEASING.md)** for the full flow and the
one-time environment setup it depends on. In short: bump `version` in
`package.json` and merge that to `main` like any other change, then trigger the
**Release** workflow from the Actions tab and approve the pending deployment —
that tag push is what fires the actual npm publish. Tagging is deliberately
a separate, human-approved step from merging the version bump; there is no
single action that both merges and ships.

## Roadmap

Adopt `TopBar`/`AppLogo` + the rest across the apps (replacing per-app copies),
then keep extending the component set. See SkipPlatform roadmap #60.
