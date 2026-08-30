# Onirc — Continuidad Editorial Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Convert Onirc into the approved three-act Continuidad Editorial experience while preserving the private-memory, Firebase, Cloudflare and GitHub Pages contracts.

**Architecture:** Keep `DreamStoreProvider` as the client source of truth, the canonical calendar URL as the navigation state, and the existing Firebase/Worker boundaries as service contracts. Improve reliability with explicit operation sequencing and recoverable UI states, then refine the landing, calendar, motion and composer in separate testable slices. The public archive remains gated until privacy and service evidence passes.

**Tech Stack:** Next.js 16 static export, TypeScript, React, Tailwind CSS, Motion for React, Firebase Auth/Firestore, Cloudflare Worker, Vitest, Playwright, axe-core, Lighthouse CI.

**Spec:** `docs/superpowers/specs/2026-08-30-onirc-continuidad-editorial-design.md`

## Global Constraints

- Keep the Spanish product language and visible brand `Onirc`.
- Use the approved direction `B · Continuidad Editorial`: three compact acts, not six long scenes.
- Keep `/calendar?month=YYYY-MM&dream={id}&compose={new|id}` as the canonical calendar state.
- Keep dreams private by default and keep the public archive frozen until every privacy gate passes.
- Never expose UID, email, `ownerId`, `sourceDreamId`, private routes or neuro links in `publicDreams`.
- Use only `transform` and `opacity` for frequent motion; avoid continuous large-surface blur and unbounded RAF loops.
- Respect `prefers-reduced-motion`; preserve hierarchy, focus and feedback when motion is reduced.
- Keep touch targets at least 44 px and test 320×568, 390×844, 768×1024, 1366×768, 1440×900 and 1920×1080.
- Do not add authentication providers, backend services, analytics, AI, profiles, followers, ranking, WebGL, Three.js, GSAP or runtime dependencies.
- Every task ends with its focused test command and an atomic commit.

---

## File map

| File | Responsibility in this plan |
| --- | --- |
| `.github/workflows/deploy-pages.yml` | Verify static artifacts and smoke routes before Pages deployment. |
| `src/app/globals.css` | Semantic material, layer and motion tokens; responsive/reduced-motion rules. |
| `src/components/home-experience.tsx` | Three-act landing composition and accessible path discovery. |
| `src/components/landing/electric-trail.tsx` | Bounded line-of-memory interaction tied to meaningful input. |
| `src/components/dream-calendar.tsx` | Calendar URL state, collection, focus and return continuity. |
| `src/components/dream-pearl.tsx` | Pearl default/hover/focus/selected/multiple states. |
| `src/components/dream-focus.tsx` | Focused memory surface, secondary actions and return path. |
| `src/components/dream-composer.tsx` | Progressive writing flow, privacy choice and recoverable publish errors. |
| `src/lib/dreams-store.tsx` | Local/cloud mutation ordering and safe delete/undo/public state. |
| `src/lib/cloud-dreams.ts` | Private serialization, sync ordering and corruption-safe merge. |
| `src/lib/public-archive.ts` | Trusted archive boundary and explicit error contract. |
| `src/lib/motion/tokens.ts` | Semantic durations/easings for Motion components. |
| `src/lib/motion/variants.ts` | Intent-based page, reveal, pearl and memory variants. |
| `tests/unit/cloud-dreams.test.ts` | Serialization and sync regressions. |
| `tests/unit/dreams-store.test.ts` | Mutation ordering and recovery helpers. |
| `tests/unit/motion.test.ts` | Semantic motion token/variant contracts. |
| `tests/e2e/landing.spec.ts` | First-pliegue discovery, reduced motion and no-overflow behavior. |
| `tests/e2e/onirc.spec.ts` | Create/edit/focus/return/delete/privacy flows. |
| `tests/e2e/release.spec.ts` | Static route, recovery, keyboard and visual release gates. |
| `docs/MOTION-AUDIT.md` | Post-implementation motion audit. |
| `docs/MOTION-SYSTEM.md` | Final motion principles and API. |
| `docs/QA-SCORECARD.md` | Evidence matrix and thresholds. |
| `docs/QA-ISSUES.md` | Remaining issues with severity and reproducibility. |

---

### Task 1: Lock the static release contract before visual work

**Files:**
- Modify: `.github/workflows/deploy-pages.yml: artifact verification and smoke-test steps`
- Modify: `next.config.ts: static export configuration only if current build flags are incomplete`
- Create: `tests/e2e/release.spec.ts`

**Interfaces:**
- Consumes: existing `out/` export and Playwright `baseURL`.
- Produces: a deterministic check that `/`, `/calendar/` and `/explorar/` exist in the Pages artifact before deployment.

- [ ] **Step 1: Write the failing artifact test**

```ts
import { expect, test } from "@playwright/test";

test("las rutas estáticas principales existen en el release", async ({ page }) => {
  for (const path of ["/", "/calendar/", "/explorar/"]) {
    const response = await page.goto(path);
    expect(response?.ok(), path).toBe(true);
    await expect(page.locator("body")).not.toContainText("Application error");
  }
});
```

- [ ] **Step 2: Run the focused test and record the baseline**

Run: `npm run build; npx playwright test tests/e2e/release.spec.ts`

Expected: the test exposes any missing route or artifact before the workflow is changed.

- [ ] **Step 3: Make the workflow fail clearly when an artifact is missing**

Keep explicit checks in `.github/workflows/deploy-pages.yml`:

```yaml
- name: Verify static routes
  run: |
    test -f out/index.html
    test -f out/calendar/index.html
    test -f out/explorar/index.html
```

Keep `ONIRC_BASE_PATH=/ONIRC` only in the build/deploy job and keep the Pages upload pointed at the same `out/` directory.

- [ ] **Step 4: Run the static contract**

Run: `npm run lint; npm run typecheck; npm run build; npx playwright test tests/e2e/release.spec.ts`

Expected: PASS with all three exported routes present.

- [ ] **Step 5: Commit**

```bash
git add .github/workflows/deploy-pages.yml next.config.ts tests/e2e/release.spec.ts
git commit -m "test: lock static release routes"
```

### Task 2: Make private mutations recoverable and ordered

**Files:**
- Create: `src/lib/dream-operation-queue.ts`
- Modify: `src/lib/dreams-store.tsx: removeDream, restoreDream, publishDream, makeDreamPrivate`
- Modify: `src/lib/cloud-dreams.ts: private write/delete helpers`
- Create: `tests/unit/dream-operation-queue.test.ts`
- Modify: `tests/unit/cloud-dreams.test.ts`

**Interfaces:**
- Consumes: current `Dream` type and existing `saveDreamToCloud`, `deleteDreamFromCloud`, `publishDreamThroughArchive`, `unpublishDreamThroughArchive` functions.
- Produces: `createDreamOperationQueue()` with `run<T>(key: string, operation: () => Promise<T>): Promise<T>`; operations for one dream run in order while unrelated dreams remain independent.

- [ ] **Step 1: Write failing queue tests**

```ts
import { describe, expect, it } from "vitest";
import { createDreamOperationQueue } from "@/lib/dream-operation-queue";

it("serializes operations for the same dream", async () => {
  const queue = createDreamOperationQueue();
  const events: string[] = [];

  const first = queue.run("dream-a", async () => {
    events.push("delete:start");
    await Promise.resolve();
    events.push("delete:end");
  });
  const second = queue.run("dream-a", async () => events.push("undo"));

  await Promise.all([first, second]);
  expect(events).toEqual(["delete:start", "delete:end", "undo"]);
});

it("does not block a different dream", async () => {
  const queue = createDreamOperationQueue();
  await expect(Promise.all([
    queue.run("dream-a", async () => "a"),
    queue.run("dream-b", async () => "b"),
  ])).resolves.toEqual(["a", "b"]);
});
```

- [ ] **Step 2: Run the queue tests to verify failure**

Run: `npx vitest run tests/unit/dream-operation-queue.test.ts`

Expected: FAIL because the queue module does not exist.

- [ ] **Step 3: Implement the smallest queue**

```ts
type Pending = Promise<unknown>;

export function createDreamOperationQueue() {
  const pending = new Map<string, Pending>();

  return {
    run<T>(key: string, operation: () => Promise<T>) {
      const previous = pending.get(key) ?? Promise.resolve();
      const next = previous.catch(() => undefined).then(operation);
      pending.set(key, next);
      return next.finally(() => {
        if (pending.get(key) === next) pending.delete(key);
      });
    },
  };
}
```

- [ ] **Step 4: Route store side effects through the queue**

For delete/undo/private/public transitions, keep the local snapshot update immediate but enqueue the remote side effect by dream ID. A delete followed by undo must never let an older delete response remove the restored private source. Keep the existing public snapshot rule: restoring a deleted public dream makes it private and requires an explicit new publication.

- [ ] **Step 5: Add serialization regression coverage**

Extend `tests/unit/cloud-dreams.test.ts` to assert no serialized object contains `undefined`, and add a store-side test double that resolves delete after restore; assert the final local and remote intent is restored/private.

- [ ] **Step 6: Run focused and full unit tests**

Run: `npx vitest run tests/unit/dream-operation-queue.test.ts tests/unit/cloud-dreams.test.ts; npm test`

Expected: PASS with no regression in current merge semantics.

- [ ] **Step 7: Commit**

```bash
git add src/lib/dream-operation-queue.ts src/lib/dreams-store.tsx src/lib/cloud-dreams.ts tests/unit/dream-operation-queue.test.ts tests/unit/cloud-dreams.test.ts
git commit -m "fix: serialize dream recovery mutations"
```

### Task 3: Preserve composer content and surface publication failures

**Files:**
- Modify: `src/components/dream-composer.tsx: handleSubmit and status region`
- Modify: `src/components/dream-focus.tsx: publish/private action feedback`
- Modify: `src/lib/public-archive.ts: typed error normalization`
- Modify: `tests/e2e/onirc.spec.ts: publication failure and retry coverage`
- Create: `tests/unit/public-archive-errors.test.ts`

**Interfaces:**
- Consumes: `publishDream()` and `makeDreamPrivate()` Promise contracts.
- Produces: user-visible inline errors with preserved form values and a retry action; no success callback after an unsuccessful public transition.

- [ ] **Step 1: Write the failing error contract test**

```ts
import { expect, it } from "vitest";
import { toArchiveErrorMessage } from "@/lib/public-archive";

it("normaliza un fallo de publicación sin filtrar detalles privados", () => {
  expect(toArchiveErrorMessage(new Error("internal uid users/123")))
    .toBe("No se pudo publicar el sueño. Sigue siendo privado.");
});
```

- [ ] **Step 2: Run the focused test to verify failure**

Run: `npx vitest run tests/unit/public-archive-errors.test.ts`

Expected: FAIL because the normalizer is not exported.

- [ ] **Step 3: Implement typed normalization and composer state**

Keep the private save successful even when public publication fails. In `handleSubmit`, do not call `clearLocalDraft`, `setIsDirty(false)` or `onSaved` after a failed public/private transition. Set an inline error and keep `saving` false so the user can retry without retyping.

```ts
try {
  if (visibility === "public" && saved.visibility !== "public") {
    await publishDream(saved.id, cleanPseudonym);
  }
  if (visibility === "private" && saved.visibility === "public") {
    await makeDreamPrivate(saved.id);
  }
} catch {
  setError("No se pudo publicar el sueño. Sigue siendo privado.");
  setSaving(false);
  return;
}

clearLocalDraft();
setIsDirty(false);
setSaving(false);
onSaved(saved);
```

The exact implementation may preserve an already-saved private draft, but it must keep the user in context and expose a retry.

- [ ] **Step 4: Add Playwright failure injection**

In `tests/e2e/onirc.spec.ts`, intercept the archive publish request with a controlled `503`, select `Hacer público`, submit, and assert:

```ts
await expect(page.getByRole("alert")).toContainText("No se pudo publicar");
await expect(page.locator("#dream-body")).toHaveValue(narrative);
await expect(page.getByRole("button", { name: "Guardar" })).toBeVisible();
```

Then fulfill the retry request successfully and assert the private composer closes only after the successful response.

- [ ] **Step 5: Run focused tests**

Run: `npx vitest run tests/unit/public-archive-errors.test.ts; npm run build; npx playwright test tests/e2e/onirc.spec.ts -g "publicación|privada"`

Expected: PASS; failed publication remains recoverable and private.

- [ ] **Step 6: Commit**

```bash
git add src/components/dream-composer.tsx src/components/dream-focus.tsx src/lib/public-archive.ts tests/unit/public-archive-errors.test.ts tests/e2e/onirc.spec.ts
git commit -m "fix: keep dream publishing recoverable"
```

### Task 4: Refine the landing into three editorial acts

**Files:**
- Modify: `src/components/home-experience.tsx`
- Modify: `src/components/landing/electric-trail.tsx`
- Modify: `tests/e2e/landing.spec.ts`
- Modify: `src/app/globals.css`

**Interfaces:**
- Consumes: existing `PageTransition`, `HoldPublicCalendar`, `ViewTransitionLink` and `ElectricTrail` contracts.
- Produces: three named acts with both essential destinations discoverable above the first fold; the public destination remains visibly frozen if unavailable.

- [ ] **Step 1: Update failing landing assertions**

Replace the six-scene assertions with three-act behavior:

```ts
await expect(page.getByRole("heading", { name: "Tus sueños para siempre." })).toBeVisible();
await expect(page.getByRole("link", { name: /calendario privado/i })).toBeVisible();
await expect(page.getByRole("link", { name: /archivo público/i })).toBeVisible();
await expect(page.getByRole("heading", { name: /Escribir/i })).toBeVisible();
await expect(page.getByRole("heading", { name: /Recorrer/i })).toBeVisible();
```

Add a mobile assertion that both destination controls are reachable without scrolling beyond one viewport.

- [ ] **Step 2: Run the landing tests to expose the old structure**

Run: `npm run build; npx playwright test tests/e2e/landing.spec.ts`

Expected: FAIL against the existing six-chapter structure or hidden first-action controls.

- [ ] **Step 3: Implement the three acts**

Use three semantic sections, each with one responsibility:

```tsx
<section aria-labelledby="act-register-title">...</section>
<section aria-labelledby="act-write-title">...</section>
<section aria-labelledby="act-roam-title">...</section>
```

The first section includes the primary private-calendar link and the public-archive link/state. Keep copy short and direct. Do not move essential choices to a sixth scene. Preserve the existing `/calendar` and `/explorar` destinations and the static base-path behavior.

- [ ] **Step 4: Add only meaningful scroll progression**

Keep Motion scroll transforms for act transitions, but remove independent animation from decorative children. The scroll path must not exceed three compact scene heights on mobile. Provide a visible static reading order when reduced motion is enabled.

- [ ] **Step 5: Run visual and accessibility assertions**

Run: `npx playwright test tests/e2e/landing.spec.ts; npm run qa:lighthouse`

Expected: no horizontal overflow, zero axe violations, and both first actions visible on mobile.

- [ ] **Step 6: Commit**

```bash
git add src/components/home-experience.tsx src/components/landing/electric-trail.tsx src/app/globals.css tests/e2e/landing.spec.ts
git commit -m "feat: compress landing into three editorial acts"
```

### Task 5: Establish semantic motion tokens and bound the electric line

**Files:**
- Modify: `src/lib/motion/tokens.ts`
- Modify: `src/lib/motion/variants.ts`
- Modify: `src/components/landing/electric-trail.tsx`
- Modify: `src/app/globals.css`
- Create: `tests/unit/motion.test.ts`

**Interfaces:**
- Consumes: Motion for React and `useReducedMotion`.
- Produces: named variants `pageEnter`, `pageExit`, `softReveal`, `dreamReveal`, `pearlHover`, `pearlSelected`, `memoryReturn`, `ambientFloat`, plus durations `instant`, `fast`, `standard`, `expressive`, `dream`.

- [ ] **Step 1: Write the token/variant contract**

```ts
import { expect, it } from "vitest";
import { motionDurations, motionEasings } from "@/lib/motion/tokens";
import { motionVariants } from "@/lib/motion/variants";

it("expone ritmos semánticos ordenados", () => {
  expect(motionDurations.instant).toBe(0.1);
  expect(motionDurations.fast).toBeGreaterThan(motionDurations.instant);
  expect(motionDurations.dream).toBeGreaterThan(motionDurations.expressive);
  expect(motionEasings.standard).toBeDefined();
  expect(motionVariants.dreamReveal).toHaveProperty("initial");
  expect(motionVariants.dreamReveal).toHaveProperty("animate");
});
```

- [ ] **Step 2: Run the test to verify the new semantic surface is incomplete**

Run: `npx vitest run tests/unit/motion.test.ts`

Expected: FAIL until the semantic exports are complete.

- [ ] **Step 3: Implement tokens and variants without hardcoded component durations**

Use seconds at the Motion API boundary and keep the source-of-truth values in `src/lib/motion/tokens.ts`:

```ts
export const motionDurations = {
  instant: 0.1,
  fast: 0.18,
  standard: 0.32,
  expressive: 0.56,
  dream: 0.82,
} as const;

export const motionEasings = {
  standard: [0.22, 1, 0.36, 1] as const,
  quiet: [0.4, 0, 0.2, 1] as const,
  dream: [0.16, 1, 0.3, 1] as const,
} as const;
```

Add matching CSS custom properties in `globals.css` for non-Motion transitions. Keep reduced-motion overrides in one media query.

- [ ] **Step 4: Replace the perpetual trail loop with event-bounded rendering**

The electric line may sample pointer/scroll input, but it must not run an unbounded RAF loop while idle. Schedule one frame on meaningful pointer/scroll changes, allow a short settling window for the physical interpolation, and cancel it when the line reaches its target or when the component unmounts. On touch, use scroll/press input only. On reduced motion, render the static seam.

- [ ] **Step 5: Run motion and lint checks**

Run: `npx vitest run tests/unit/motion.test.ts; npm run lint; npm run typecheck`

Expected: PASS with no component-level magic duration added for the new variants.

- [ ] **Step 6: Commit**

```bash
git add src/lib/motion/tokens.ts src/lib/motion/variants.ts src/components/landing/electric-trail.tsx src/app/globals.css tests/unit/motion.test.ts
git commit -m "perf: bound semantic memory motion"
```

### Task 6: Make the calendar and Pearl states read as one temporal landscape

**Files:**
- Modify: `src/components/dream-calendar.tsx`
- Modify: `src/components/dream-pearl.tsx`
- Modify: `src/components/dream-focus.tsx`
- Modify: `src/components/motion/page-transition.tsx`
- Modify: `tests/e2e/onirc.spec.ts`
- Modify: `src/app/globals.css`

**Interfaces:**
- Consumes: calendar query-state helpers, DreamStore, existing `DreamPearl` props and Motion variants.
- Produces: selected/focused state that preserves month and origin focus across forward/back navigation, including one dream, multiple dreams and reduced motion.

- [ ] **Step 1: Add failing continuity assertions**

```ts
await pearl.click();
await expect(page).toHaveURL(/month=\d{4}-\d{2}.*dream=/);
await expect(page.getByRole("heading", { name: title })).toBeVisible();
await page.getByRole("button", { name: "Volver al calendario" }).click();
await expect(page).toHaveURL(/month=\d{4}-\d{2}(?!.*dream=)/);
await expect(pearl).toBeFocused();
```

Add a keyboard-only path with `Tab` and `Enter`; add a reduced-motion path that asserts visible focus without requiring transform values.

- [ ] **Step 2: Run focused tests to capture current behavior**

Run: `npm run build; npx playwright test tests/e2e/onirc.spec.ts -g "origen|colección|reduced motion"`

Expected: current passing cases remain green; any missing URL/focus contract is isolated before visual edits.

- [ ] **Step 3: Implement semantic Pearl states**

Use `aria-label` with date/title/count, `aria-pressed` or `aria-current` for selection, a visible `:focus-visible` treatment, and a restrained scale/opacity response. Do not make an inactive date into a card. Multiple dreams show one contained density mark and an accessible count.

- [ ] **Step 4: Implement focused environment quieting**

When `dream` is present, lower context opacity and expose `DreamFocus` at the focused layer. Keep the month header and a clear return action in the DOM. The focused surface should reveal title, date, narrative and secondary actions in that order.

- [ ] **Step 5: Verify desktop/mobile/reduced motion paths**

Run: `npx playwright test tests/e2e/onirc.spec.ts; npm run qa:lighthouse`

Expected: no horizontal overflow at 320–1920 px, zero axe violations, and origin focus restored after return.

- [ ] **Step 6: Commit**

```bash
git add src/components/dream-calendar.tsx src/components/dream-pearl.tsx src/components/dream-focus.tsx src/components/motion/page-transition.tsx src/app/globals.css tests/e2e/onirc.spec.ts
git commit -m "feat: strengthen pearl memory continuity"
```

### Task 7: Make the composer a calm, private-first writing surface

**Files:**
- Modify: `src/components/dream-composer.tsx`
- Modify: `src/components/dream-calendar.tsx`
- Modify: `tests/e2e/onirc.spec.ts`
- Modify: `src/app/globals.css`

**Interfaces:**
- Consumes: DreamStore draft APIs, existing date/title/body/neuro URL fields, visibility controls.
- Produces: progressive disclosure with body first, private-by-default publication choice, preserved draft and calendar return context.

- [ ] **Step 1: Add failing first-use and draft assertions**

```ts
await page.getByRole("button", { name: "Registrar sueño" }).click();
await expect(page.locator("#dream-body")).toBeFocused();
await expect(page.getByRole("button", { name: "Privado" })).toHaveAttribute("aria-pressed", "true");
await page.locator("#dream-body").fill("Una memoria de prueba con suficiente contenido.");
await page.reload();
await expect(page.locator("#dream-body")).toHaveValue("Una memoria de prueba con suficiente contenido.");
```

- [ ] **Step 2: Run the focused test**

Run: `npm run build; npx playwright test tests/e2e/onirc.spec.ts -g "escribe|privada"`

Expected: existing flow identifies any focus or draft regression.

- [ ] **Step 3: Implement progressive disclosure and explicit copy**

Keep narrative as the first visible field. Reveal date/title and then visibility/neuro URL controls. Keep labels persistent. Use `Guardar memoria`, `Volver a leer`, `Privado` and `Hacer público`. Keep the EEG/fMRI link optional and private by construction.

- [ ] **Step 4: Preserve URL context after save/edit**

On save, return to the same `month` and reveal the new or edited Pearl. On cancel, return to the previous focus without losing a saved draft. Do not introduce a second global modal or a server-dependent route.

- [ ] **Step 5: Verify touch and accessibility**

Run: `npx playwright test tests/e2e/onirc.spec.ts; npm run lint; npm run typecheck`

Expected: all controls are keyboard reachable, focus is visible, every touch target is at least 44 px, and axe reports no violations.

- [ ] **Step 6: Commit**

```bash
git add src/components/dream-composer.tsx src/components/dream-calendar.tsx src/app/globals.css tests/e2e/onirc.spec.ts
git commit -m "feat: refine private-first dream writing"
```

### Task 8: Keep the public archive gated and prove the privacy boundary

**Files:**
- Modify: `src/lib/public-archive.ts`
- Modify: `workers/archive/src/schema.ts`
- Modify: `workers/archive/src/index.ts`
- Modify: `workers/archive/src/firestore.ts`
- Modify: `firestore.rules`
- Modify: `tests/rules/firestore.rules.test.ts`
- Modify: `tests/unit/archive-worker-schema.test.ts`
- Modify: `workers/archive/tests/archive-worker-boundary.test.ts`
- Modify: `src/app/explorar/page.tsx`

**Interfaces:**
- Consumes: current trusted Worker publish/unpublish/report boundary.
- Produces: a public projection schema that rejects internal identifiers and a frozen archive UI with an honest status/recovery action until production gates pass.

- [ ] **Step 1: Write failing schema tests for forbidden fields**

```ts
import { expect, it } from "vitest";
import { isSafePublicProjection } from "../../workers/archive/src/schema";

it("rechaza identificadores internos en una proyección pública", () => {
  expect(isSafePublicProjection({
    id: "opaque-1",
    title: "Marea",
    body: "Una memoria.",
    ownerId: "uid-must-not-pass",
  })).toBe(false);
});
```

- [ ] **Step 2: Run Worker and rules tests to confirm the gap**

Run: `npm run worker:test; npm run test:rules`

Expected: the forbidden-field test fails if the current schema accepts it; no rule test should be weakened.

- [ ] **Step 3: Enforce allow-list projection and authenticated ownership**

Build public documents from an allow-list only. The Worker must read the private source after verifying the Firebase session, create an opaque public ID, and write only title, narrative, date, tone, pseudonymous signature and publication timestamp. Unpublish must verify ownership through the private reference and remove only that projection.

- [ ] **Step 4: Keep the UI frozen until deployment evidence exists**

Do not enable publish/explore based only on a client flag. The archive screen must state that publication is unavailable while frozen and provide a safe return to the private calendar. No UID, email, source ID or neuro URL may appear in rendered public content.

- [ ] **Step 5: Verify four access cases**

Run: `npm run test:rules; npm run worker:check; npm test`

Expected: visitor denied private access, owner allowed own private access, second account denied cross-account access, public projection contains no forbidden fields.

- [ ] **Step 6: Commit**

```bash
git add src/lib/public-archive.ts workers/archive/src workers/archive/tests firestore.rules tests/rules/firestore.rules.test.ts tests/unit/archive-worker-schema.test.ts
git commit -m "security: keep public archive projections private-safe"
```

### Task 9: Produce evidence, documentation and release-candidate QA

**Files:**
- Modify: `docs/MOTION-AUDIT.md`
- Modify: `docs/MOTION-SYSTEM.md`
- Modify: `docs/QA-SCORECARD.md`
- Modify: `docs/QA-ISSUES.md`
- Modify: `tests/e2e/release.spec.ts`
- Modify: `.github/workflows/deploy-pages.yml` only for missing QA steps

**Interfaces:**
- Consumes: all previous tasks and their focused tests.
- Produces: reproducible evidence for visual, accessibility, reduced-motion, performance, static routes and privacy gates.

- [ ] **Step 1: Add release-flow coverage**

Cover these paths in `tests/e2e/release.spec.ts`:

```ts
test("el recorrido de release conserva foco y no tiene overflow", async ({ page }) => {
  for (const viewport of [
    { width: 320, height: 568 },
    { width: 390, height: 844 },
    { width: 768, height: 1024 },
    { width: 1366, height: 768 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/calendar/");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  }
});
```

Add axe scans for landing, calendar, detail/composer and a reduced-motion run that verifies information remains visible.

- [ ] **Step 2: Run the complete local gate**

Run:

```bash
npm run lint
npm run typecheck
npm test
npm run test:rules
npm run worker:check
npm run test:e2e
npm run qa:lighthouse
npm run build
```

Expected: every command passes; any failed command becomes a documented issue rather than a suppressed error.

- [ ] **Step 3: Capture the required visual matrix**

Inspect screenshots at 320×568, 390×844, 768×1024, 1366×768, 1440×900 and 1920×1080 for landing, calendar, composer, focused memory and frozen archive. Confirm no console errors and no horizontal overflow.

- [ ] **Step 4: Update the audit documents**

`MOTION-AUDIT.md` must compare before/after motion, layers, interaction states, risks and redundant effects. `MOTION-SYSTEM.md` must document the approved tokens, variants, reduced-motion rules and layer hierarchy. `QA-SCORECARD.md` must link each passing command or screenshot. `QA-ISSUES.md` must list remaining issues with severity, route, reproduction and disposition.

- [ ] **Step 5: Run the final review checklist**

Reject release-candidate language if any P0/P1 remains, if the archive privacy evidence is incomplete, if first actions are hidden below the first fold, if a publish failure loses content, or if continuous motion is active while idle.

- [ ] **Step 6: Commit**

```bash
git add docs/MOTION-AUDIT.md docs/MOTION-SYSTEM.md docs/QA-SCORECARD.md docs/QA-ISSUES.md tests/e2e/release.spec.ts .github/workflows/deploy-pages.yml
git commit -m "test: document Onirc release candidate evidence"
```

## Execution order and checkpoints

1. Tasks 1–3 establish release and recovery safety. Stop if static routes, unit tests or publication retry behavior fail.
2. Tasks 4–7 implement the approved visual direction. Stop for a visual review after the landing and again after calendar/composer integration.
3. Task 8 is a security gate, not a feature toggle. Do not activate the archive without its rules/Worker evidence.
4. Task 9 is the release-candidate gate. Only after it passes should the branch be proposed for merge to `main`.

## Self-review against the approved spec

- Thesis and three acts: Tasks 4 and 7.
- URL continuity and return focus: Task 6.
- Materials, typography and layer roles: Tasks 4, 5, 6 and 7.
- Semantic motion and reduced motion: Task 5 plus Tasks 6 and 9.
- Recoverable composer, delete/undo and stale operation protection: Tasks 2, 3 and 7.
- Private-first data and public allow-list: Task 8.
- Responsive, keyboard, axe, Lighthouse and static route evidence: Tasks 1, 6, 7 and 9.
- No new runtime dependencies or out-of-scope product features: Global Constraints.

No placeholder tasks remain; each implementation step names files, interfaces, tests and expected verification.
