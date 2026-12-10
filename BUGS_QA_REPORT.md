# Block Master Puzzle — Mobile Chaotic User QA Bug Report

**Tested URL:** `http://localhost:3000/` (`390×844` mobile viewport, fresh reset via `OPTIONS` → `RESET ALL PROGRESS` → reload)  
**Test Scope:**
1. **First-Time Guide / Tutorial** (`1/3`, `2/3`, `3/3`) from fresh state
2. **Match 1 (Clean Solve Run)** — normal + rapid/chaotic drags, rotations, clears, combos, HUD/overlays
3. **Match 2 (Unsolvable / Game Over + Ads Run)** — playing into 0-move deadlocks with `Refresh = 0` to verify Game Over & Rewarded Ad / Revive UI
4. **Modals, Navigation, Audio & Copy**

---

## 🔴 Critical Blockers (Fix First)

### 1. Game Over Never Triggers & Rewarded Ad / Revive Modal Never Appears
- **Area:** Classic & Custom Gameplay (`8×8`, `Refresh = 0`, 0 valid moves)
- **Observed:** Verified twice into mathematically unsolvable board states with `Refresh blocks = 0` (`[disabled]`):
  1. **Classic Normal (`8×8`):** `Refresh = 0`, only **orange Z** (4 cells) in tray, largest contiguous empty space on board = 2 cells (0 valid moves in any rotation).
  2. **Custom Hard (`8×8`):** `Refresh = 0`, only **3×3 cyan T-down** (5 cells) in tray (0 valid moves in any rotation).
  In **both** runs, **Game Over never triggered** and **no Watch Ad / Revive / Extra Move / Out of Moves modal appeared**. The game stayed permanently soft-locked showing `"⚡ Stuck? Rotate or Refresh!"` even though `Refresh` was disabled at `0`.
- **Expected:** When no tray piece fits anywhere (considering allowed rotations) and `Refresh = 0`, trigger the Out-of-Moves / Rewarded Ad modal (`Watch Ad` for extra moves / refresh vs `No Thanks` / `Game Over`) and then transition cleanly to `Game Over` and save the match to `RECORDS`.

### 2. Tutorial `2/3` is Uncompletable & Soft-Locks on Wrong Drop
- **Area:** First-Time Guide (`TUTORIAL 2 / 3`)
- **Observed:**
  - Copy says `"Fill the highlighted row to see the clear!"` above a `5×5` grid with 4 blue blocks in `(4,0)–(4,3)`, empty `(4,4)`, and a `1×1` red heart piece — **but no row is highlighted**.
  - Dragging directly onto `(4,4)` pushes the ghost preview out of bounds `(5,5)` due to the drag offset; even when dragging up-left so the ghost preview *does* highlight `(4,4)`, releasing the pointer snaps the block back to the tray and rejects placement.
  - Dropping onto an unrelated empty cell like `(3,3)` shows a normal ghost preview (no invalid warning) and succeeds — leaving the tray empty, row uncleared, `NEXT` permanently disabled, and no undo/respawn (forcing reload or `"Skip tutorial"`, making `3/3` unreachable via normal play).
- **Expected:** Highlight the target cell/row clearly, snap/accept placement at `(4,4)` reliably, reject or snap back invalid non-target cells during the guided step, and provide completion feedback before advancing to `3/3`.

---

## 🟠 High Severity (Gameplay Feel & Core Flows)

### 3. Floating Dragged Piece Offset (~1 Row / ~38px Above Ghost Preview)
- **Area:** Tutorial `1/3`, `2/3`, and `8×8` Classic Gameplay
- **Observed:** Mid-drag, the floating dragged piece renders ~1 row (~38px) above the grid ghost preview (and stays smaller in Tutorial `1/3`: ~23.5px vs ~37–44px cells), creating constant visual mismatch between where the finger/piece appears and where it lands.
- **Expected:** Align the lifted piece visual offset and cell scale cleanly with the ghost preview/drop target so players can aim accurately without mental guesswork.

### 4. 4-Slot Tray Overflow During Piece Respawn Animation
- **Area:** Bottom 3-Piece Tray
- **Observed:** When all 3 pieces are placed and new ones spawn, the exiting piece wrapper stays in the flex row briefly alongside the 3 new pieces, rendering **4 slots simultaneously** and pushing the 3rd new piece off the right edge of the `390px` screen. Also, when 1–2 pieces remain, the tray re-centers them instead of keeping fixed slot positions.
- **Expected:** Use 3 fixed-width tray slots (`grid-cols-3` or `AnimatePresence mode="popLayout"`/`wait` inside fixed slots) so remaining pieces never shift and new pieces never overflow offscreen.

### 5. `RECORDS` Always Shows `"No records yet!"` Despite Saved `BEST` Score
- **Area:** `Home` → `BEST` → `RECORDS`
- **Observed:** Scoring `1,270` saved `BEST 1,270` on Home, `DAILY CHALLENGE` (`BEST RESULT 1,270`), and incremented stars (`120 → 135`), but opening `RECORDS` still displayed `"No records yet! The leaderboard is waiting..."` (likely because `RECORDS` only saves on Game Over, which never triggers, and exiting via `Home` skips recording).
- **Expected:** Record completed/exited runs (and Game Over runs) consistently into `RECORDS`, and add a confirmation prompt before leaving an active game via `Home`.

### 6. Undiscoverable & Inconsistent Piece Rotation + Hit-Box Gaps
- **Area:** Tray Pieces (`1×2`, `L-piece`, `3×3 T-down`)
- **Observed:**
  - `"⚡ Stuck? Rotate or Refresh!"` appears when stuck, but there is no Rotate button and no UI text explaining double-tap to rotate.
  - Grabbing the empty center/concavity of a `1×2` (4px gap) or `L-piece` fails to pick up the piece.
  - Double-tapping the `3×3` cyan T-down piece failed to rotate (`rotated: false`).
- **Expected:** Expand each tray piece's pointer hit-box to cover its bounding wrapper/gaps, verify rotation works consistently for all rotatable shapes, and add a clear rotate cue/button or tooltip.

### 7. Rapid Drag Lockout After Line-Clear Animations
- **Area:** `8×8` Gameplay
- **Observed:** Fast consecutive drags within ~100–200ms after a line-clear animation fail to pick up or place and snap back to the tray.
- **Expected:** Allow queued/immediate pointer pick-up without silently dropping fast user drags right after a clear.

---

## 🟡 Medium Severity (UI Overlays, Modals & Network)

### 8. Tutorial `1/3`, Transition & Reset Bugs
- **Observed:**
  - `RESET ALL PROGRESS` + reload still left `LV. 7 Pro` and `120 ★` stars intact, and the `"BLOCK MASTER"` splash overlapped the tutorial grid during fade-out.
  - Tutorial `1/3` prompt `"Try dragging a block to the grid below!"` never changed after placement; `NEXT` briefly rendered with an empty/gray background before turning orange.
  - Clicking `NEXT` to `2/3` briefly left emoji, heading, and description blank/invisible before rendering.
- **Expected:** Full progress reset should clear rank/stars too; splash should finish before tutorial renders; tutorial copy should sound natural, concise, and give clear step-completion feedback.

### 9. In-Game Overlays Block HUD, Pause Modal & Board
- **Observed:**
  - `"Achievement Unlocked!"` toasts cover `Home`, `BEST`, `SCORE`, and `Pause` buttons.
  - `"Rank Promoted!"` pops a full-screen blurred modal mid-game with **no close button**, auto-dismisses slowly, and overlaps on top of `GAME PAUSED`.
  - Combo banner renders an awkward double-pill stack (`"Combo 2"` / `"GREAT!"`).
  - Idle `Hint` pill overlaps the board/stuck banner, suggested `(0,0)` instead of an immediate Row 3 clear at `(3,5)` without naming which piece, and disappeared silently when clicked at 0 moves.

### 10. `THEMES` / `REWARDS` Modal Tab & Feature Mismatches
- **Observed:**
  - Opening `THEMES` highlights `"EXPLORER PROFILE"` while displaying `"TEMPLE COLLECTIONS"`.
  - Modal tab bar (`EXPLORER PROFILE`, `7-DAY CALENDAR`, `SUN SPIN`) overflows with a thick tan/brown horizontal scrollbar that clips `SUN SPIN` offscreen (`"SUN SPI"`).
  - `TEMPLE POWER-UPS` shows `"Crystal Hammer (Owned: 1)"`, which has no usable button or UI during gameplay.
  - `SUN SPIN` only shows `"SPIN NOW"` (4-hour cooldown) with no Watch Ad option.

### 11. Blocked External Mixkit Audio Requests
- **Observed:** Console/network repeatedly logs `net::ERR_BLOCKED_BY_ORB` for:
  - `https://assets.mixkit.co/active_storage/sfx/2571/2571-preview.mp3`
  - `https://assets.mixkit.co/active_storage/sfx/2572/2572-preview.mp3`
- **Expected:** Bundle local SFX assets in `public/` (or use Web Audio API synth) instead of hotlinking external Mixkit URLs.

---

## 🟢 Low Severity (Polish & Accessibility)

### 12. Visual, Versioning & Accessibility Polish
- **Settings Theme Lock:** `Gold Aztec` showed locked at `"Level 1"` even while at `"LV. 7 Pro"`.
- **Inconsistent Version Strings:** `"VWEB • BLOCK MASTER"`, `"Vweb • BLOCK MASTER"`, and `"Block Master vweb (0)"` (slightly clipped at bottom fold of `OPTIONS`).
- **Missing `aria-label`:** Back buttons in `RECORDS` and `OPTIONS` lack `aria-label="Back"`.
- **Minor DOM / Highlight Artifacts:** `.gs-grid > div` contains 65 elements (64 cells + 1 overlay div); a faint dark-red border highlight lingered briefly on cell `(5,4)` after a drag; faint right-edge strip on `RECORDS` at `360×640`.


---

## 📱 Multi-Viewport UI & Crash Audit (`320×568`, `360×640`, `430×932`, `768×1024`)

### Crash & Console Error Check
- **Uncaught JS / `pageerror` crashes:** **0 crashes** across all 4 viewports, screens, and modes (`Classic 8×8`, `Custom 10×10`, `Custom 12×12`, `Adventure`, `Daily Challenge`, `Records`, `Options`, and `3-Tab Modal`).
- **Failed network requests:** Repeated `net::ERR_BLOCKED_BY_ORB` for external Mixkit SFX (`2571-preview.mp3`, `2572-preview.mp3`).
- **Dev-only console error:** `[vite] failed to connect to websocket...` on reload (expected under dev-server HMR disconnect).

---

### Viewport-by-Viewport UI Issues

| Viewport | Screens Tested | UI / Layout Issues Found |
|---|---|---|
| **Cross-Viewport (All 4 Sizes)** | Modal, Daily, Settings, Records | **1.** `3-Tab Modal` (`EXPLORER PROFILE` / `7-DAY CALENDAR` / `SUN SPIN`) overflows horizontally on **all 4 sizes** (even `768×1024`), collides with Close `×`, and clicking `SUN SPIN` scrolls the outer viewport horizontally (cutting off Home UI on `430×932` and `SPIN NOW` on `360×640`). `Escape` does not close it.<br>**2.** `THEMES`, `REWARDS`, and `LV. 7 Pro` all open the same modal; `EXPLORER PROFILE` renders `TEMPLE COLLECTIONS` shop instead of profile.<br>**3.** `Daily Challenge` breaks `2026-12-11` across 2 lines (`2026-` / `12-11`) at all widths.<br>**4.** `RECORDS` shows `"No records yet!"` despite `BEST 1,270` saved.<br>**5.** `Settings → BLOCK STYLE` shows `Gold Aztec` locked at `"Level 1"` even at `LV. 7 Pro`. |
| **`320×568`** (Small Phone / SE) | Home, Classic `8×8`, Custom `10×10` & `12×12`, Adventure, Daily, Modal, Records, Options | **1. Home:** Bottom 4-icon row (`y=511.5..579`) and `Vweb` footer clip below `568px` fold; asymmetric margins (`16px` left vs `20px` right).<br>**2. Custom `12×12`:** Pushes **entire top HUD (`Home`, `BEST`, `SCORE`, `Pause`) offscreen at `y=-79.5`**.<br>**3. Adventure:** `"ADVENTURE"` title collides with `★ 135` coin pill.<br>**4. Daily Challenge:** `RESET COUNTDOWN` timer wraps onto 2 lines; reward pills & `PLAY CHALLENGE` clip below fold.<br>**5. 3-Tab Modal:** `7-DAY CALENDAR` clips to `7-DAY`, `SUN SPIN` is offscreen, `DAY 2..7` wrap onto 2 lines, Days 5–7 & `CLAIM DAILY BONUS` / `SPIN NOW` clip below fold, theme names truncate. |
| **`360×640`** (Compact Android) | All screens | Home, Classic `8×8`, and Custom `10×10` fit without scroll. `3-Tab Modal` overflows horizontally and shifts `SPIN NOW` to `x=-30`. `Daily Challenge` wraps date. |
| **`430×932`** (Large Phone) | All screens | Generous fit on Home/Gameplay (large vertical gap between board and tray). `3-Tab Modal` still overflows into Close `×` and shifts underlying Home screen to `x=-40.5` when clicking `SUN SPIN`. |
| **`768×1024`** (Tablet Portrait) | All screens | Containers stay locked to ~`440–480px` mobile width leaving ~300px empty side margins; corner leaf SVGs float detached; `3-Tab Modal` **still** overflows horizontally and clips `"SUN SPIN"` to `"SUN SPI"`. |

*(Note: Classic `8×8` and Custom `10×10` fit cleanly without vertical scroll even on `320×568` and `360×640`!)*

---

## 🎨 Game Polish & "AI-Generated Look" Rating

| Category | Rating | Why It Currently Feels AI-Generated |
|---|---|---|
| **Visual Consistency** | **4.0 / 10** | Two clashing design systems: **Home/Adventure/Daily** use warm Aztec gold + cosmic purple + italic display type + corner leaves, while **Records & Settings** switch to generic Tailwind dark-slate glassmorphism (`#1e1e36`, neon-indigo `"PLAY NOW"`, `"Danger Zone"`). |
| **Copy & Tone** | **3.5 / 10** | Over-written AI buzzword salad (`"SACRED"`, `"ANCIENT"`, `"COSMIC"`, `"GLISTENING"`, `"LUSH"`) and technical spec phrasing (`"Execute a 3x Combo multiplier..."`), plus SaaS/template leaks (`"Danger Zone"`, `"vweb (0)"`, `"NEXT UP: DIWALI LIGHT FESTIVAL — SCHEDULED"`). |
| **Iconography & Previews** | **4.0 / 10** | Heavy use of raw OS emojis (`⚔️`, `🏛️`, `🪙`, `🧊`, `⚡`, `💎`, `📟`, `👑`, `🌿`, `🌋`) instead of consistent vector/game icons; theme cards are flat color squares with no board/block preview; Game Setup shows a giant Play icon inside the selected Difficulty radio card right above `"START MATCH"`. |
| **Responsive Discipline** | **4.5 / 10** | `8×8` & `10×10` play well, but `12×12` breaks `320×568` HUD, `320×568` Home clips, and the `3-Tab Modal` overflows horizontally on every device up to `768px` tablet. |
| **Gameplay Ergonomics** | **6.5 / 10** | Board/tray sizing is solid on `8×8` and `10×10`, Pause modal is clean, but drag offset (~1 row), tray 4-slot respawn overflow, and missing Game Over / Ad trigger hurt core feel. |
| **Overall Handcrafted Feel** | **4.5 / 10** | Looks like an AI-scaffolded prototype rather than a cohesive, shipped top-chart puzzle game. |


---

## 💥 Android Full White Screen (Requires App Kill & Relaunch) — Root Cause Analysis

**User-Reported Symptom:** App intermittently turns into a **full white screen** (e.g., on resume, after ads, or after updates) and only works again after force-killing and relaunching the app.

### Root Causes Found in Codebase
1. **Android WebView Renderer Process Death Not Handled (`MainActivity.java`):**
   - No `onRenderProcessGone(WebView view, RenderProcessGoneDetail detail)` handler exists anywhere in `android/app/src/`.
   - When Android kills the WebView renderer process under memory pressure (common in background or during heavy full-screen AdMob ads), `MainActivity` stays alive with a dead white WebView surface until the user kills the app.
   - **Fix:** Override/wrap `BridgeWebViewClient` in [MainActivity.java](file:///c:/Projects/Mkparmar/block-master-puzzle/android/app/src/main/java/com/blockmasterpuzzle/MainActivity.java) to handle `onRenderProcessGone` by recreating/reloading the WebView cleanly (returning `true` so the app recovers automatically without a white screen).
2. **Service Worker Registered Inside Native Capacitor (`index.html` + `public/sw.js`):**
   - [index.html](file:///c:/Projects/Mkparmar/block-master-puzzle/index.html#L32-L39) registers `/sw.js` unconditionally, even inside native Capacitor WebView (`https://localhost`), where assets are already bundled locally.
   - Furthermore, [sw.js](file:///c:/Projects/Mkparmar/block-master-puzzle/public/sw.js#L49) has a bug: `caches.match('/index.html') || caches.match('/')` — since `caches.match()` returns a `Promise` (always truthy), the `||` fallback never runs and `respondWith(undefined)` can fail navigation with a blank page; cached old JS chunk hashes after an app update also break hydration.
   - **Fix:** Skip service worker registration when running inside Capacitor (`window.Capacitor?.isNativePlatform()`), unregister any previously installed SW on native startup, and fix `sw.js` fallback for web.
3. **No React `ErrorBoundary` in `src/main.tsx`:**
   - [main.tsx](file:///c:/Projects/Mkparmar/block-master-puzzle/src/main.tsx#L6-L10) mounts `<App />` without an `ErrorBoundary`. Any unhandled render error unmounts `#root` completely instead of showing a dark recovery screen with a `Reload` button.
   - **Fix:** Wrap `<App />` in a styled `ErrorBoundary` with an automatic/one-tap recovery action.


---

## 🎯 Priority-Wise Fix Execution Plan

### P0 — Critical Blockers (Game Breaking / Revenue Breaking)
1. **Fix Android Full White Screen (`MainActivity.java`, `index.html`, `sw.js`, `main.tsx`)**
   - Handle `onRenderProcessGone` in `MainActivity.java` so dead WebView renderer processes reload automatically.
   - Disable/unregister `/sw.js` inside native Capacitor (`window.Capacitor?.isNativePlatform()`) and fix `sw.js` navigation cache fallback.
   - Wrap `<App />` in a styled `ErrorBoundary` in `src/main.tsx`.
2. **Fix Game Over & Rewarded Ad / Revive Trigger (`useGameStore.ts`, `GameScreen.tsx`, `GameOverScreen.tsx`)**
   - Detect true 0-move deadlocks (checking all tray pieces + allowed rotations) when `Refresh = 0` (and offer Watch Ad to Refresh / Revive when stuck), transitioning cleanly to Out-of-Moves / Watch Ad → Game Over.
   - Persist completed/exited/Game Over scores properly into `RECORDS`.
3. **Fix First-Time Guide / Tutorial (`TutorialScreen.tsx`)**
   - Fix `2/3` target cell `(4,4)` drop detection, highlight the target row/cell clearly, reject non-target drops without consuming the piece, fix `1/3` completion prompt & `NEXT` button flash, make `RESET ALL PROGRESS` reset rank/stars too, and polish tutorial copy so it feels natural (not AI-generated).

### P1 — High Severity (Core Gameplay & Navigation)
4. **Fix Drag Offset & Hit-Boxes (`BlockTray`, `DragOverlay`, `GameBoard`)**
   - Align lifted piece visual offset & scale with the ghost preview so pieces drop exactly where expected; expand piece hit-boxes to cover gaps/concavities (`1×2`, `L`-pieces); fix rapid post-clear drag lockout.
5. **Fix 3-Slot Tray Overflow & Rotation UX**
   - Lock tray to 3 fixed-width slots so respawning pieces never overflow to 4 slots offscreen; make piece rotation discoverable (clear cue/button) and fix `3×3` T-down rotation.
6. **Fix 3-Tab Modal Overflow & Routing (`THEMES` / `REWARDS` / `PROFILE`)**
   - Eliminate horizontal tab-bar overflow across all viewports (`320px–768px`) so `SUN SPIN` never clips or scrolls the outer document; route `THEMES`, `REWARDS`, and `Profile` badge to the right tab/content; add `Escape` key close.

### P2 — Medium Severity (Multi-Size UI & Polish)
7. **Fix Multi-Viewport Layout Bugs (`320×568` to `768×1024`)**
   - `12×12` Custom mode on `320×568`: shrink board cell sizing so top HUD (`Home`, `BEST`, `SCORE`, `Pause`) stays visible.
   - `320×568` Home, Adventure, Daily Challenge & 3-Tab Modal: tighten vertical spacing, stop `ADVENTURE` / `★ 135` overlap, keep `2026-12-11` on one line (`whitespace-nowrap`), and improve `768×1024` tablet centering/max-width.
8. **Fix In-Game Overlays, Audio & Dead Features**
   - Prevent `"Achievement Unlocked!"` from covering top HUD and add a close button / non-blocking style to `"Rank Promoted!"`; fix `Hint` pill placement & accuracy.
   - Replace external Mixkit SFX (`ERR_BLOCKED_BY_ORB`) with bundled local audio or Web Audio synth.
   - Fix `Gold Aztec` unlock check in Settings (`LV. 7 Pro`), wire or remove unused `Crystal Hammer`, and add `Watch Ad` option to `SUN SPIN` if desired.

### P3 — Low Severity (Handcrafted Feel & Cleanup)
9. **Remove "AI-Generated" Look & Unify Design Language**
   - Unify `Records` & `Settings` styling with the Aztec/Temple theme (remove SaaS `"Danger Zone"` / `"PLAY NOW"` mismatch).
   - Replace repetitive `"SACRED/ANCIENT/COSMIC/GLISTENING"` copy & technical mission text with crisp 2–5 word game copy; remove `"vweb (0)"` / `"DIWALI LIGHT FESTIVAL — SCHEDULED"` placeholders.
   - Replace raw OS emojis (`🏛️`, `🪙`, `🧊`, etc.) with clean custom SVG/vector icons, add board/skin previews, remove the confusing Play icon inside the Difficulty radio card, and add `aria-label="Back"` to `Options` & `Records`.
