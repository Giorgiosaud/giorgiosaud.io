---
name: view-transitions-mpa
description: Agrega transiciones suaves entre páginas en un sitio multipágina con la regla CSS @view-transition, además de morphing de elementos con view-transition-name y animaciones propias, sin JavaScript. Úsalo cuando un sitio multipágina necesite navegación tipo SPA, crossfades entre páginas o un elemento que se mueva entre dos páginas.
---

# Transiciones entre páginas con una regla CSS (View Transitions API)

Basado en la nota "Transiciones entre páginas con una regla CSS: View Transitions".

## Cuándo aplica

- Un sitio multipágina donde cada navegación carga un documento nuevo.
- Quieres transiciones nativas sin librería de animaciones ni el overhead de una SPA.
- Te sirve la navegación instantánea como fallback donde el browser ignore la regla.

## Pasos

1. **Actívalo.** Agrega la regla al CSS que comparten las páginas. Solo con esto
   obtienes un crossfade entre páginas:

   ```css
   @view-transition {
     navigation: auto;
   }
   ```

2. **Respeta tus layers.** Si el proyecto usa cascade layers, envuelve la regla
   en uno, como hace la nota:

   ```css
   @layer root {
     @view-transition {
       navigation: auto;
     }
   }
   ```

3. **Personaliza la animación (opcional).** Apunta al snapshot saliente con
   `::view-transition-old(root)` y al entrante con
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

4. **Haz morphing de elementos (opcional).** Ponle el mismo nombre al elemento
   equivalente en ambas páginas y el browser lo anima de una posición a la otra:

   ```html
   <!-- Página de listado y página de detalle -->
   <img src="product.jpg" alt="Producto" style="view-transition-name: product-image;" />
   ```

5. **Ancla el header (opcional).** Dale un nombre para que se quede fijo durante
   la transición:

   ```css
   .header {
     view-transition-name: header;
   }
   ```

## Errores comunes

- **Nombres duplicados.** Cada `view-transition-name` debe ser único en la
  página, o el browser no sabrá qué animar. Ojo con listados donde cada card
  quedaría con el mismo nombre.
- **Nombres que no coinciden.** El morphing necesita el mismo nombre en ambas páginas.
- **Asumir que todos los browsers animan.** A comienzos de 2026 las
  transiciones cross-document funcionan en Chrome, Edge y Safari; Firefox
  soporta las de un mismo documento pero las cross-document solo en parte, y
  los browsers antiguos ignoran la regla. Revisa MDN o Can I Use antes de
  prometerlo en un browser.

## Verificar

- Navega entre dos páginas: ves un crossfade o tu animación propia.
- Un elemento con nombre se mueve desde su posición anterior a la nueva.
- Cada `view-transition-name` aparece una sola vez por página.
- En un browser sin soporte, la navegación es instantánea y nada se rompe.

## Pregúntale al usuario antes de

- Aplicar transiciones a todo el sitio: cambia cómo se ve cada navegación.
- Reemplazar un setup de transiciones o una librería de animaciones existente.
- Cambiar el orden global de cascade layers o los estilos compartidos del layout.
