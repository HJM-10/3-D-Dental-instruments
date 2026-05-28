# Design System Specification: The Clinical Curator

## 1. Overview & Creative North Star
This design system is built upon the North Star of **"The Clinical Curator."** In the high-stakes world of medical technology and global trading, we move beyond the generic "SaaS dashboard" look. We aim for a visual language that feels as precise as a surgical instrument and as authoritative as a medical journal. 

The system rejects the "boxed-in" nature of traditional grids. Instead, it utilizes **intentional asymmetry** and **high-contrast typography scales** to guide the eye. We use breathing room (negative space) as a functional tool to reduce cognitive load, ensuring that data-heavy environments feel light, premium, and calm.

---

## 2. Colors: Tonal Architecture
The palette is rooted in clinical whites and deep, trustworthy blues, but its sophistication comes from how we layer these tones.

### Surface Hierarchy & Nesting
We do not use flat planes. The UI is a series of stacked, physical layers. Use the `surface-container` tiers to define "importance" through depth:
*   **The Foundation:** Use `surface` (#f8f9fa) for the main canvas.
*   **The Content Blocks:** Use `surface-container-low` (#f3f4f5) for large sectioning.
*   **The Interactive Layer:** Use `surface-container-lowest` (#ffffff) for cards and primary interaction zones to make them "pop" against the background.

### The "No-Line" Rule
**Explicit Instruction:** Prohibit the use of 1px solid borders for sectioning or layout. 
Boundaries must be defined solely through background color shifts. For example, the **260px Sidebar** should be `surface-container-low`, while the **70px Navbar** sits on the `surface` background. The separation is achieved by the shift in tone, not a line.

### The "Glass & Gradient" Rule
To elevate the "medical-tech" aesthetic, utilize Glassmorphism for floating elements (modals, dropdowns). 
*   **Values:** Use `surface-container-lowest` at 70% opacity with a `24px` backdrop-blur.
*   **Signature Textures:** For primary CTAs, use a subtle linear gradient from `primary` (#004ac6) to `primary_container` (#2563eb). This creates a "pulse" of light that flat hex codes cannot replicate.

---

## 3. Typography: Editorial Authority
We use **Inter** not just for legibility, but as a brand signifier. 

*   **Display & Headline:** Use `display-md` (2.75rem) for high-level data points. The large scale conveys confidence and mimics the layout of a premium editorial.
*   **The Meta-Data Layer:** Use `label-md` and `label-sm` for technical specs, timestamps, and secondary medical data. These should use `on-surface-variant` (#434655) to recede visually.
*   **Hierarchy Rule:** Never place two text elements of the same size next to each other. Every piece of information must have a clear "Parent/Child" relationship defined by the Typography Scale.

---

## 4. Elevation & Depth: Tonal Layering
Traditional drop shadows are too "heavy" for a medical-tech system. We achieve lift through **Tonal Layering** and **Ambient Shadows**.

*   **The Layering Principle:** Place a `surface-container-lowest` card on a `surface-container-low` background. The natural contrast creates a "soft lift."
*   **Ambient Shadows:** For "floating" items (cards, hover states), use an extra-diffused shadow:
    *   *Blur:* 32px
    *   *Opacity:* 4%–6% 
    *   *Color:* Tinted with `primary` (#004ac6) rather than pure black to keep the UI feeling "clinical" and clean.
*   **The Ghost Border Fallback:** If a border is required for accessibility, use the "Ghost Border": `outline-variant` (#c3c6d7) at **15% opacity**. High-contrast, 100% opaque borders are forbidden.

---

## 5. Components: Precision Primitives

### Cards
*   **Style:** `lg` rounded corners (1rem / 16px).
*   **Fill:** `surface-container-lowest` (#ffffff).
*   **Separation:** Forbidden to use divider lines. Separate content groups using `24px` or `32px` of vertical white space or a subtle background shift to `surface-container-high`.

### Buttons
*   **Primary:** Filled with the `primary` (#004ac6) to `primary-container` gradient. Use `lg` (1rem) rounding.
*   **Secondary:** Outlined using the Ghost Border technique (`outline-variant` at 20%). Text color must be `primary`.
*   **Hover State:** Apply a subtle elevation by shifting the background to `primary_fixed_variant` and increasing the Ambient Shadow spread.

### Input Fields
*   **Style:** Minimalist. No heavy boxes. Use `surface-container-low` as the background fill with a bottom-only Ghost Border. 
*   **Focus State:** Transition the border to `primary` (#004ac6) and apply a subtle `surface-tint` glow.

### Sidebar (260px) & Navbar (70px)
*   **Sidebar:** Fixed `surface-container-low`. Use `body-md` for navigation items. Active states should use a vertical "pill" indicator in `primary`.
*   **Navbar:** Fixed `surface`. Keep items sparse. Use `title-md` for page titles to maintain an editorial feel.

---

## 6. Do’s and Don’ts

### Do:
*   **Do** use the 8px grid religiously to maintain medical precision.
*   **Do** allow for "Deep Breath" whitespace. If a section feels crowded, double the padding.
*   **Do** use `tertiary` (#943700) sparingly for high-alert or specialized trading indicators to provide contrast against the blue/white core.

### Don’t:
*   **Don’t** use pure black (#000000) for text. Use `on-surface` (#191c1d) to maintain a premium, softer look.
*   **Don’t** use standard 1px borders. If you feel you need a line, try using a 1px tonal shift instead.
*   **Don’t** use sharp corners. Everything must adhere to the `lg` (16px) or `md` (12px) rounding scale to feel approachable and modern.