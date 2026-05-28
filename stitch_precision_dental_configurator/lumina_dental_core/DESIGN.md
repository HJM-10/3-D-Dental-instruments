# Design System Documentation: The Clinical Atelier

## 1. Overview & Creative North Star
This design system is engineered to elevate the DNF Trading platform from a utility tool to a premium medical-tech experience. We move beyond the "standard SaaS" aesthetic by adopting a philosophy of **The Clinical Atelier**: a blend of surgical precision and high-end editorial clarity.

The experience is defined by **intentional breathability**. We reject the cluttered "dashboard" look in favor of a workspace that feels like a sterile, high-tech laboratory. The UI does not compete with the 3D dental models; it frames them. By utilizing wide tracking in headers, aggressive whitespace, and tonal layering, we create an environment that feels both authoritative and effortless.

---

## 2. Colors & Tonal Architecture
Our palette is rooted in medical sterility, using cold neutrals and high-performance blues to instill trust and focus.

### The "No-Line" Rule
Traditional UI relies on 1px borders to separate content. **In this system, 1px solid borders are prohibited for sectioning.** 
Boundaries must be defined solely through background color shifts. For example, a `surface-container-low` section should sit on a `surface` background. If you feel the need to draw a line, instead use an 8px or 16px gap of a different tonal value.

### Surface Hierarchy & Nesting
Treat the UI as a series of physical layers—like stacked sheets of frosted glass.
*   **Layer 0 (Base):** `surface` (#f8f9fa) – The foundation of the workspace.
*   **Layer 1 (Containers):** `surface-container-low` (#f3f4f5) – Used for primary content zones.
*   **Layer 2 (Elevated):** `surface-container-lowest` (#ffffff) – Used for cards and interactive elements.
*   **Nesting:** To create depth, place a `surface-container-lowest` card inside a `surface-container-high` section. This creates a natural "lift" without the visual noise of borders.

### The "Glass & Gradient" Rule
To ensure the interface feels "high-end," utilize Glassmorphism for floating panels (e.g., 3D tool overlays).
*   **Tokens:** Use `surface-container-lowest` at 70% opacity with a `20px` backdrop-blur.
*   **Signature Textures:** For primary CTAs and hero states, use a subtle linear gradient: `primary` (#004ac6) to `primary-container` (#2563eb) at a 135-degree angle. This adds a "jewel" quality to high-priority interactions.

---

## 3. Typography
We use **Inter** exclusively. It is the bridge between technical legibility and modern elegance.

*   **Display & Headlines:** Use `display-md` for high-impact data points. Apply `-0.02em` letter spacing to headlines to give them a "custom-set" editorial feel.
*   **Titles:** Use `title-lg` for section headers. Ensure there is ample `64px` (8 units) top margin to separate major thoughts.
*   **Body:** `body-md` is our workhorse. Use `on-surface-variant` (#434655) for secondary body text to reduce visual weight.
*   **Labels:** `label-md` should be used for technical dental specs, often set in `Uppercase` with `+0.05em` tracking to mimic medical equipment labeling.

---

## 4. Elevation & Depth
Depth is a functional tool, not a decoration. We convey hierarchy through **Tonal Layering** rather than structural lines.

### Ambient Shadows
When an element must float (e.g., a modal or a 3D customization pop-over), use "Ambient Shadows."
*   **Blur:** 32px to 64px.
*   **Opacity:** 4% to 6%.
*   **Color:** Use a tinted version of `on-surface` (dark blue-grey) rather than pure black to keep the "sterile" look intact.

### The "Ghost Border" Fallback
If a boundary is absolutely necessary for accessibility, use a **Ghost Border**.
*   **Spec:** `outline-variant` (#c3c6d7) at **15% opacity**. It should be felt, not seen.

---

## 5. Components

### Layout Strategy
*   **Sidebar (260px):** Fixed. Use `surface-container-low`. No border. The separation from the main stage is created by the shift to `surface` background.
*   **Navbar (70px):** Fixed. Use `surface-container-lowest` with a 70% opacity and backdrop blur to allow the 3D viewport to bleed through slightly.

### Buttons & Inputs
*   **Primary Button:** `primary` to `primary-container` gradient. 8px (`DEFAULT`) or 16px (`lg`) rounding. Use `on-primary` for text.
*   **Secondary Button:** Outlined using the **Ghost Border** spec. On hover, transition to a 5% opacity `primary` fill.
*   **Input Fields:** `surface-container-lowest` fill. No border. On focus, a subtle `2px` glow of `primary` at 20% opacity.

### Cards & Lists
*   **The Card Rule:** Forbid divider lines. Use `16px` of vertical whitespace to separate list items.
*   **Glass Cards:** Use 16px (`lg`) rounded corners. Apply a `surface-container-lowest` 80% opacity fill with a `blur-xl`.

### Specialized SaaS Components
*   **3D Tool HUD:** Small, floating glass panels using `surface-container-highest` at 60% opacity. These should feel like they are hovering 50mm above the dental model.
*   **Status Chips:** Use `secondary-container` for neutral states and `error-container` for alerts. Keep the text `on-secondary-container` for a low-contrast, premium feel.

---

## 6. Do’s and Don’ts

### Do:
*   **Do** use asymmetrical layouts for 3D model viewing—allow the model to take 60% of the screen while the UI occupies a refined 40% offset.
*   **Do** use `surface-dim` for empty states to create a sense of "inactive" space.
*   **Do** ensure all micro-interactions (hover, toggle) use a `200ms` cubic-bezier(0.4, 0, 0.2, 1) transition for a "fluid" feel.

### Don’t:
*   **Don’t** use pure black (#000000). It breaks the medical-tech atmosphere. Use `on-surface` for maximum contrast.
*   **Don’t** use 100% opaque borders to separate content sections. Use tonal stepping.
*   **Don’t** crowd the 8px grid. If a section feels tight, double the padding. In this system, "too much space" is rarely a problem; "too little space" is a failure.
*   **Don’t** use drop shadows on buttons. Use color and scale transitions to indicate interactivity.