# Product Catalog

## 1. Run instructions

```bash
npm install
npm start        # dev server (ng serve) — http://localhost:4200/
npm run build     # production build
npm run lint      # ng lint
npm test          # unit tests — see warning below
```

> **⚠️ Run `npm test`, not `npx vitest run`.** This project's Vitest suite is
> wired through the Angular builder (`ng test`), which loads the required
> test setup/environment. Running `npx vitest run` directly bypasses that
> setup and fails immediately with `describe is not defined`. This is not a
> bug in the app — it's a consequence of how Angular's Vitest integration is
> configured, and it's easy to hit by habit if you're used to plain Vitest
> projects. Always use the `npm test` script.

### Installed versions (recorded in Task 1.1a)

All versions below are pinned exactly in `package.json` (no `^`/`~`):

| Package | Version |
|---|---|
| `@angular/core` | `21.2.18` |
| `primeng` | `21.1.9` |
| `@angular/cdk` | `21.2.14` |
| `@primeuix/themes` | `2.0.3` |
| `primeicons` | `8.0.0` |
| `typescript` | `5.9.3` |
| `angular-eslint` | `21.4.0` |

## 2. Design decisions

a. **No route guard.** *(Superseded — see item r below.)* The app has no
   authentication, users, or edit forms — there is nothing a guard would be
   protecting. An invalid `:id` in `/products/:id` is handled inline inside
   `ProductDetailComponent` instead (see item m below), so a guard would be
   redundant.

b. **important - "Order History", not "Reviews".** The Northwind OData `$metadata` was
   checked directly and contains no `Reviews` entity. The detail screen's
   history table is built from the expanded `Order_Details` navigation
   property and labeled "Order History" — the name that actually matches
   the data.

c. **`ProductDetailComponent` bypasses `ProductStore`.** It calls
   `ProductsApiService.getProductById()` directly instead of going through
   the store. A single expanded product is transient, view-local state, not
   shared catalog state — routing it through the store would add no value
   and would blur the store's scope (list concerns only).

d. **OData `PascalCase` field names kept as-is in models.** `Product`,
   `ProductDetail`, `Category`, and `OrderDetail` keep the exact casing the
   API returns (`ProductID`, `UnitPrice`, `Order_Details`, ...) rather than
   being re-mapped to `camelCase`. This is a deliberate, documented
   exception to the project's normal `camelCase` convention: it lets
   payloads bind directly with no transform layer.

e. **`getProducts()` follows `@odata.nextLink` recursively.** The Northwind
   service enforces server-side paging capped at 20 entities per response
   regardless of `$top`. The first implementation silently returned only
   20 of 77 products. Fixed by following `@odata.nextLink` with RxJS
   `expand` + `reduce` until exhausted, so `getProducts()` returns all 77
   products as a single `Observable<Product[]>` — the public contract is
   unchanged. Direct consequence: the initial product load is ~4 sequential
   HTTP requests (~3 seconds); the existing loading skeleton already covers
   that window, so no additional loading UX was added.

f. **Both routes use `loadComponent` (lazy loading).** Eager-loading both
   feature components pushed the initial bundle to 1.09 MB, over the 1 MB
   *error* budget. Switching `/products` and `/products/:id` to
   `loadComponent` brought it down to ~536 kB. Both routes use the same
   lazy-loading approach for consistency.

g. **`resultsSummary` hidden while loading.** "Showing 0 of 0 products" was
   briefly visible next to the loading skeleton during the initial ~3 s
   load window, because `products` starts as an empty array. Fixed by
   wrapping the summary `<span>` in `@if (!store.loading())`, so it's fully
   hidden during load instead of showing misleading placeholder text —
   consistent with how the skeleton itself replaces content rather than
   narrating its own state.

h. **`[customSort]="true"` with a single `(onSort)` handler.** `p-table`'s
   own built-in sort would otherwise re-sort the array itself, competing
   with the store's `computed filteredProducts`. With `customSort`, the
   table still emits `(onSort)` (used to call `store.setSort()`) but never
   applies its own ordering — `filteredProducts` is the single source of
   truth for row order, avoiding a double/conflicting sort.

i. **Discontinued tag extraction history.** The tag was initially left
   inline in `ProductListComponent`, per the architecture's "extract only
   if reused" rule — at that point it had only one usage. After
   `ProductDetailComponent` was built with an identical inline tag, the
   consistency pass confirmed genuine duplication and the tag was
   extracted into the shared `DiscontinuedTagComponent`
   (`app-discontinued-tag`, `@Input() discontinued: boolean`), now used by
   both screens with the same markup.

j. **`id` is a signal input, not a decorator `@Input()`.** The detail
   component needs an `effect()` that reacts to route-id changes; a plain
   decorator `@Input()` property isn't trackable by `effect()`. Using
   `readonly id = input<string>()` — the current, non-deprecated Angular 21
   API — is trackable and still works with `withComponentInputBinding()`.

k. **Stale-response guard in `ProductDetailComponent`.** Navigating quickly
   between `/products/1` and `/products/2` can start a second request
   before the first one resolves, letting the older response overwrite the
   newer one. A guard (`if (this.id() !== rawId) return;`) in the HTTP
   callback discards any response that no longer matches the current id.

l. **`Discount` renders with `PercentPipe`, not `currency`.** `Discount` is
   a 0.0–1.0 fraction (e.g. `0.15`), not a monetary amount, so formatting
   it with `currency:'USD'` (used for actual prices) would be wrong;
   `PercentPipe` displays it correctly as `15%`.

m. **Invalid id vs. 404 — same message, different error path.** *(Partially
   superseded — see item r below: an invalid/non-numeric `:id` is now
   redirected by a route guard before the component loads, so it no longer
   reaches this code path or produces an `AppError` at all.)* Both an
   invalid/non-numeric `:id` and a real 404 from the server show the same
   inline "Product not found" message, but only the real HTTP error (404,
   network, server, unknown) triggers a toast notification. An invalid id
   is caught client-side, before any HTTP call is made, so it isn't an
   HTTP error and toasting it would just duplicate the inline message for
   a client-side input problem rather than a server/network failure.

n. **CORS: called directly from the browser, no backend/proxy.** The
   Northwind OData service supports CORS, so the entire app is
   client-side only — there is no server component. `Accept:
   application/json` is added to every request centrally via
   `accept-json.interceptor.ts`. (This requirement was implemented
   correctly from early on; it was only retroactively documented in
   `PLANNING.md`/`ARCHITECTURE.md` after a review found the word "CORS"
   was missing from both — no code changed as part of that fix.)

o. **Bundle size: 542.78 kB initial — over the 500 kB warning, under the
   1 MB error budget.** Breakdown (from `ng build --stats-json`): ~154 kB
   `@angular/core`, ~109 kB `@primeuix/themes` (the `Aura` preset, which
   has no partial/per-component import — the whole design-token object is
   required for the global theme), ~74 kB `@angular/router`, ~81 kB
   PrimeNG's core runtime plus the global `p-toast` module. Both feature
   routes already use `loadComponent` (item f), the only lazy-loading
   mechanism the architecture allows. Clearing the remaining warning would
   require dropping the global PrimeNG theme or the global toast — both
   required by the architecture — or a different bundling approach outside
   this project's scope. Accepted as a final state, not a defect.

p. **Accessibility fix: loading skeletons.** The loading-skeleton
   containers in both `product-list` and `product-detail` had no
   `role`/`aria-live`, so screen-reader users got no indication content was
   loading. Fixed with `role="status" aria-live="polite" aria-label="..."`
   on the wrapping `<div>`s.

q. **`@angular/animations` deprecation warning (accepted).** `npm install`
   prints a deprecation notice for `@angular/animations`, recommending
   `animate.enter`/`animate.leave`. The package is still a required peer
   of `provideAnimationsAsync()` (used in `app.config.ts`) and of PrimeNG's
   overlay/toast animations. Build, lint, and tests are all green with no
   functional impact; migrating to the newer API is an Angular 22+ concern
   and is deliberately out of scope here.

r. **Route guard added for `:id` validation (reverses decision a).** A
   functional `CanActivateFn` (`validProductIdGuard`, in
   `core/guards/valid-product-id.guard.ts`) now validates that `:id` is a
   non-empty, finite-numeric string **before** `/products/:id` activates,
   redirecting to `/products` otherwise. This is more idiomatic Angular
   Router usage than validating inside the component, and it makes the
   invalid-id path fully unreachable inside `ProductDetailComponent` — so
   the `'invalid-id'` branch in its `effect()` and the `'invalid-id'` member
   of `AppErrorKind` were deleted as dead code. The guard injects the same
   `MessageService` used elsewhere in the app and shows a "Product not
   found" toast before redirecting, so the redirect isn't silent. Behavior
   change from the original decision: a malformed `:id` now navigates away
   to `/products` (with a toast) instead of showing the inline "Product not
   found" message on the same URL; a *well-formed* id that doesn't exist on
   the server still shows that inline message via a real 404 (unchanged,
   see item m).

s. **Folder restructure — followed the required hierarchy, kept the
   extra folders Angular needs.** Part B's instructions mandate
   `components/`, `pages/`, `services/`, `store/` directly under
   `src/app/`, and the project now follows that exactly (see the
   migration map in `ARCHITECTURE-PART2.md` §1.1). That mandated tree is
   the list of *required* top-level folders, not a closed/exhaustive
   list of everything allowed under `src/app/` — an Angular app still
   needs a home for cross-cutting pieces that aren't a page, a service,
   or the store. `models/`, `guards/`, `interceptors/`, and `constants/`
   (previously nested under a `core/` wrapper, which no longer exists)
   were kept as their own flat folders directly under `src/app/`, rather
   than force-fit into `components/`/`pages/`/`services/`/`store/`,
   where they don't semantically belong. `shared/` (the
   `discontinued-tag` component) was left in place for the same reason.

t. **`DataTableComponent` is a generic, reusable table component
   (`components/data-table/`), independent of any product-specific
   logic — the product list's table is powered by it, and it can be
   reused anywhere else in the app that needs a table. It also has zero
   imports from `models/`, `services/`, or `store/`.** Sorting is
   visual-only inside the component — it toggles the header's sort-arrow
   state and emits `sortChange`, but never reorders its own `data`
   input. The actual reordering still happens in
   `ProductStore.filteredProducts`, exactly as before Part B. Per-column
   custom rendering is done by projecting an
   `<ng-template appCellTemplate="columnKey" let-row>` (e.g. the ₪ price
   format on the product list); columns without one fall back to an
   optional `formatter` function, then to the raw value.
</content>
