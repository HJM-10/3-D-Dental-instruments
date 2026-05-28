```markdown
# Design System Specification: High-Precision Surgical Dental Tech

This document serves as the foundational design philosophy and technical implementation guide for junior designers working on the 3D dental instrument customization platform.

---

## 1. Overview & Creative North Star: "The Clinical Curator"

The Creative North Star for this design system is **"The Clinical Curator."** 

In the medical-tech space, users expect extreme precision (the "Clinical") delivered with a high-end, effortless experience (the "Curator"). We are moving away from the cluttered, dashboard-heavy aesthetics of legacy medical software. Instead, we embrace a "High-End Editorial" approach. 

The goal is to make the 3D dental instrument feel like a piece of art. We achieve this through:
*   **Intentional Asymmetry:** Off-setting 3D viewports with structured sidebar typography.
*   **Breathing Room:** Utilizing aggressive white space to reduce cognitive load during complex customization.
*   **Layered Translucency:** Using glassmorphism to mimic the sterile, clean surfaces of a modern dental lab.

---

## 2. Colors & Surface Logic

Our palette is rooted in a sterile, sophisticated atmosphere. It prioritizes clarity and "lightness" to ensure the 3D product remains the focal point.

### The Color Tokens
*   **Primary (`#0050cb`) & Primary Container (`#0066ff`):** Our signature surgical blue. Use these for high-intent actions.
*   **Background (`#f7f9fb`) & Surface (`#f7f9fb`):** The canvas. These should feel expansive and airy.
*   **Secondary (`#425ca0`):** Used for supportive UI elements that require distinction without the "loudness" of the primary blue.

### The "No-Line" Rule
To maintain a high-end feel, **prohibit the use of 1px solid borders for sectioning.** Boundaries must be defined solely through background color shifts. 
*   *Example:* A navigation sidebar should be `surface-container-low`, sitting on a `surface` background. No border is required; the tonal shift creates the edge.

### Surface Hierarchy & Nesting
Treat the UI as a series of physical layers—stacked sheets of frosted glass.
*   **Level 0 (Base):** `surface` (`#f7f9fb`)
*   **Level 1 (Sub-sections):** `surface-container-low` (`#f2f4f6`)
*   **Level 2 (Active Cards):** `surface-container-lowest` (`#ffffff`)
*   **Level 3 (Popovers/Modals):** Glassmorphism (Surface color + 20px Backdrop Blur).

---

## 3. Typography: Structural Authority

We use a dual-font system to balance technical precision with editorial elegance.

*   **Display & Headlines (Manrope):** Chosen for its geometric clarity and modern "tech" feel. Use `display-lg` (3.5rem) for hero customization titles to create an authoritative, editorial look.
*   **Body & Labels (Inter):** Chosen for its exceptional legibility at small sizes. All technical instrument specifications, measurements, and tooltips must use Inter.

**Hierarchy Tip:** Use `label-md` in all-caps with 0.05em letter spacing for "technical metadata" (e.g., SKU numbers, material types) to give it a precise, engineered feel.

---

## 4. Elevation & Depth: Tonal Layering

Traditional drop shadows are too "heavy" for a medical environment. We use ambient light logic.

*   **The Layering Principle:** Depth is achieved by stacking. Place a `surface-container-lowest` card on a `surface-container-low` section. This creates a "soft lift" that feels architectural rather than digital.
*   **Ambient Shadows:** For floating elements (like the 3D tool selector), use a 4%-8% opacity shadow. 
    *   *Shadow Recipe:* `0px 10px 40px rgba(25, 28, 30, 0.06)`. 
*   **The "Ghost Border" Fallback:** If accessibility requires a border, use `outline-variant` at 15% opacity. Never use a 100% opaque stroke.
*   **Glassmorphism:** For the 3D Viewer UI overlays, use a semi-transparent `surface` with a `backdrop-filter: blur(12px)`. This allows the 3D instrument to be subtly visible beneath the controls.

---

## 5. Components

### 3D Viewer Controls (Signature Component)
Floating glassmorphism panels positioned over the `surface-container-high` 3D viewport. Use `xl` (1.5rem) corner radii for these panels to soften the technical nature of the 3D space.

### Buttons
*   **Primary:** A subtle gradient from `primary` (#0050cb) to `primary-container` (#0066ff). This adds "soul" and depth. Use `lg` (1rem) corner radius.
*   **Secondary:** Ghost style. No background, `outline-variant` (at 20% opacity) border, and `on-surface` text.
*   **Sizing:** 48px height for primary actions to ensure a "medical-grade" touch target.

### Input Fields
*   **Style:** Minimalist. Use `surface-container-highest` as a background fill with no border. 
*   **Focus State:** Transition the background to `primary-fixed` with a subtle `primary` underline (2px).

### Cards & Lists
**Forbid divider lines.** Use vertical white space from our spacing scale (24px, 32px, 48px) to separate list items. For cards, use the "Surface Nesting" logic described in Section 2.

### Chips (Instrument Status)
Use `secondary-container` for selection chips. They should be "pill-shaped" (`full` roundedness) to contrast against the more structured `xl` corners of the cards.

---

## 6. Do’s and Don’ts

### Do:
*   **Use Intentional Asymmetry:** Place the 3D instrument slightly off-center to make room for high-contrast "Display" typography.
*   **Embrace the "Ghost Border":** Only use borders when absolutely necessary, and keep them under 20% opacity.
*   **Prioritize the 3D Viewer:** Every UI element should feel like it is "floating" in the same room as the 3D model.

### Don’t:
*   **Don't use pure black:** Use `on-surface` (#191c1e) for text. Pure black is too harsh for this sterile aesthetic.
*   **Don't use "Standard" Grids:** Avoid the 12-column "blocky" look. Let elements overlap slightly (e.g., a label overlapping the edge of a 3D viewport) to create depth.
*   **Don't use 1px Dividers:** If you feel the need to separate content, increase the padding/margin first. If that fails, use a subtle tonal background shift.

---

## 7. Spacing Scale
Always use multiples of 8px. However, for "Editorial" sections, use 80px or 120px margins to create a high-end, spacious feel that suggests the platform is "premium" and "calm."```