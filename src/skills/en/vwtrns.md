---
name: view-transitions-mpa
description: Add smooth page transitions to a multi-page site with the CSS @view-transition rule, plus element morphing via view-transition-name and custom animations, without JavaScript. Use when a multi-page site needs SPA-like navigation, page crossfades, or an element that moves between two pages.
---

# Page transitions with one CSS rule (View Transitions API)

Based on the note "Smooth Page Transitions with One CSS Rule: View Transitions".

## When this fits

- A multi-page site where each navigation loads a new document.
- You want native transitions without an animation library or SPA overhead.
- Instant navigation is an acceptable fallback where the browser ignores the rule.

## Steps

1. **Turn it on.** Add the rule to the CSS shared by the pages. This alone gives
   a crossfade between pages:

   ```css
   @view-transition {
     navigation: auto;
   }
   ```

2. **Respect your layers.** If the project uses cascade layers, wrap the rule in
   one, as the note does:

   ```css
   @layer root {
     @view-transition {
       navigation: auto;
     }
   }
   ```

3. **Customize the animation (optional).** Target the outgoing snapshot with
   `::view-transition-old(root)` and the incoming one with
   `::view-transition-new(root)`:

   ```css
   ::view-transition-old(root) {
     animation: 300ms ease-out both fade-out;
   }

   ::view-transition-new(root) {
     animation: 300ms ease-in both fade-in;
   }

   @keyframes fade-out {
     from { opacity: 1; transform: scale(1); }
     to { opacity: 0; transform: scale(0.95); }
   }

   @keyframes fade-in {
     from { opacity: 0; transform: scale(1.05); }
     to { opacity: 1; transform: scale(1); }
   }
   ```

4. **Morph elements (optional).** Give the matching element on both pages the
   same name, and the browser animates it from one position to the other:

   ```html
   <!-- Listing page and detail page -->
   <img src="product.jpg" style="view-transition-name: product-image;" />
   ```

5. **Anchor the header (optional).** Name it so it stays in place during the
   transition:

   ```css
   .header {
     view-transition-name: header;
   }
   ```

## Pitfalls

- **Duplicate names.** Each `view-transition-name` must be unique on the page,
  otherwise the browser does not know what to animate. Watch for lists where
  every card would get the same name.
- **Names that do not match.** Morphing needs the same name on both pages.
- **Assuming every browser animates.** The note says Chrome, Edge, Firefox and
  Safari support it as of early 2026, and older browsers ignore the rule. Check
  current support for cross-document transitions (navigation between pages) on
  MDN or Can I Use before promising it in a given browser.

## Verify

- Navigate between two pages: you see a crossfade or your custom animation.
- A named element moves from its old position to its new one.
- Each `view-transition-name` appears only once per page.
- In a browser without support, navigation is instant and nothing breaks.

## Ask the user before

- Applying transitions site-wide: it changes how every navigation looks.
- Replacing an existing transition setup or animation library.
- Changing the global cascade layer order or shared layout styles.
