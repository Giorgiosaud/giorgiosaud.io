---
name: pnpm-release-age-quarantine
description: Maneja la cuarentena de 24 horas de pnpm 11 sin saltártela en silencio (ver la versión latest real, detectar excepciones automáticas, crear excepciones a conciencia). Úsalo cuando `pnpm outdated` parece no mostrar una versión publicada, cuando un bump de dependencias cambia `pnpm-workspace.yaml` o cuando revisas `minimumReleaseAgeExclude`.
---

# Cuarentena de pnpm 11 sin excepciones accidentales

Basado en la nota "La cuarentena de pnpm 11: por qué `pnpm outdated` esconde
versiones y forzar una abre agujeros".

## Cuándo aplica

- El proyecto usa pnpm 11 o posterior, donde `minimumReleaseAge` tiene por
  defecto `1440` minutos: no se resuelven versiones de menos de un día.
- Una versión nueva "no aparece" en `pnpm outdated`.
- Un bump de dependencias agregó líneas a `pnpm-workspace.yaml`, o
  `minimumReleaseAgeExclude` tiene entradas que nadie sabe explicar.

La cuarentena protege contra ataques de supply chain en los que se publica una
versión maliciosa que se retira en cuestión de horas. Mantenla activa.

## Pasos

1. **Mira la latest real.** `pnpm outdated` solo reporta versiones instalables
   bajo la política actual, así que pregúntale al registry:

   ```bash
   pnpm view <paquete> version
   pnpm view <paquete> time --json | tail -5   # fechas de publicación
   ```

   Si `pnpm view` muestra una versión más nueva que `pnpm outdated` y tiene menos
   de un día, es la cuarentena, no un caché viejo ni un lockfile roto.
2. **En upgrades rutinarios, espera.** No fuerces una versión fresca. Repite el
   bump al día siguiente.
3. **Revisa el diff después de cada bump.** Si `pnpm-workspace.yaml` ganó
   entradas en `minimumReleaseAgeExclude`, retrocede: deja de forzar la versión
   y quita las entradas agregadas en vez de commitearlas.
4. **Crea excepciones solo a propósito.** El caso real es un fix de seguridad
   que necesitas ya. `pnpm audit --fix` agrega la versión parcheada mínima a la
   lista. Fija la entrada a la versión exacta, explica el porqué en el mensaje
   del commit y quítala cuando la versión salga de la cuarentena.
5. **Audita la lista existente.**

   ```bash
   grep -A50 minimumReleaseAgeExclude pnpm-workspace.yaml
   ```

   Por cada entrada, averigua quién la agregó y por qué (`git log`).
6. **Limpia las accidentales.** Una entrada cuya versión ya tiene días no
   protege ni salta nada. Es ruido que esconde la próxima excepción deliberada.
7. **Cuídalo en el review.** Un PR de "bump dependencies" no debería tocar
   `minimumReleaseAgeExclude`. Si lo hace, pregunta por qué.

## Errores comunes

- **Creer que `pnpm outdated` muestra la "latest".** Esconde las versiones en
  cuarentena y no avisa.
- **Forzar con `pnpm up <paquete>@<versión>`.** Funciona, y pnpm escribe en
  silencio una excepción por cada paquete fresco que dejó pasar.
- **Subestimar el alcance.** Un SDK modular publica todos sus paquetes juntos:
  en la nota, un solo bump generó dieciséis excepciones.
- **Aprobar el diff de YAML sin leerlo.** Es el único rastro del bypass.
- **Asumir que las entradas existentes son deliberadas.** En la nota, todas
  venían del commit que subió a pnpm v11, escritas automáticamente.

## Verificar

- Un bump rutinario deja `minimumReleaseAgeExclude` sin cambios.
- Cada entrada que queda está fijada a una versión exacta y tiene autor y motivo
  conocidos.

## Pregúntale al usuario antes de

- Forzar una versión que sigue en cuarentena.
- Correr `pnpm audit --fix` o agregar cualquier excepción.
- Quitar entradas existentes de la lista.
- Revertir cambios en `pnpm-workspace.yaml` (puede tener otras ediciones).
- Reducir o desactivar `minimumReleaseAge`.
