---
name: astro-server-actions-forms
description: Construye formularios validados y type-safe en Astro con server actions, validación de input con Zod, mapeo de errores y un honeypot contra bots. Úsalo cuando agregues un formulario de contacto o registro a un sitio Astro, reemplaces un endpoint API propio o un servicio de formularios de terceros, o cuando un formulario necesite validación en el servidor y secretos.
---

# Formularios en Astro con server actions

Basado en la nota "Server Actions en Astro: Formularios Bien Hechos". La nota
construye un formulario de contacto que envía un email; el mismo patrón sirve para
otros handlers del servidor. La nota menciona Astro 5 para `astro:env/server`.

## Cuándo aplica

- El formulario necesita validación en el servidor o usa un secreto (una API key).
- Quieres evitar un endpoint API separado, un servicio de formularios de terceros
  o que un `fetch` del cliente sea la única forma de enviar.
- El formulario debe funcionar sin JavaScript.

## Pasos

1. **Declara las variables de entorno.** En `astro.config.mjs`, agrega cada una a
   `env.schema` con `envField.string`: `context: "server"`, y
   `access: "secret"` para keys o `access: "public"` (con un `default` si tiene
   sentido) para lo que no es secreto. Impórtalas desde `astro:env/server`.
2. **Define la action.** Crea un archivo en `src/actions/` con `defineAction` de
   `astro:actions`:

   ```ts
   export const sendEmail = defineAction({
     accept: "form",
     input: z.object({
       name: z.string(),
       email: z.string().email(),
       message: z.string().min(10).max(500),
       botcheck: z.string().optional(), // honeypot
     }),
     handler: async (input) => {
       if (input.botcheck) return { success: true };
       // envío real aquí
     },
   });
   ```

   `accept: "form"` recibe el FormData de un formulario HTML, y `input` se valida
   antes de que corra el handler. Si el handler arma el HTML de un email con el
   input, escápalo primero (`&`, `<`, `>`, `"`, `'`): nunca interpoles input del
   usuario en HTML tal cual. No le pongas `.max(0)` a `botcheck`: un campo lleno
   fallaría la validación y le avisaría al bot que lo pillaron.
3. **Mapea los errores.** Lanza `ActionError` con un mensaje amigable:
   `BAD_REQUEST` para contenido inválido, `TOO_MANY_REQUESTS` para rate limits,
   `INTERNAL_SERVER_ERROR` como fallback. Envuelve la llamada en `try/catch`,
   relanza los `ActionError` existentes y envuelve el resto.
4. **Expórtala.** Agrega la action al objeto `server` en `src/actions/index.ts`.
5. **Arma la página.** Define `export const prerender = false`, lee el resultado
   con `Astro.getActionResult(actions.sendEmail)`, muestra los estados de éxito y
   error, y escribe un `<form method="POST" action={actions.sendEmail}>` simple.
6. **Agrega el campo honeypot.** Un input de texto extra llamado `botcheck`, fuera
   de la pantalla (`position: absolute; left: -9999px`), con `tabindex="-1"` y
   `autocomplete="off"`.
7. **Mejora progresiva (opcional).** Intercepta el `submit` y envía el `FormData`
   con `fetch` a `form.action`. Mantén funcionando el camino sin JavaScript.

## Errores comunes

- **Olvidar `prerender = false`.** La página se genera estática y no puede
  procesar el envío.
- **Olvidar el export** en `src/actions/index.ts`: todas las actions deben estar
  ahí.
- **Restringir el honeypot en el schema** (por ejemplo `.max(0)`): el input se
  valida antes del handler, así que un campo lleno devuelve un error de validación
  y el rechazo silencioso nunca corre. Acepta cualquier string y revísalo en el
  handler.
- **Avisarle al bot que lo detectaste.** Devuelve una respuesta de éxito normal.
- **Tragarte tus propios errores.** Sin el chequeo `instanceof ActionError`, el
  `catch` convierte los códigos específicos en el genérico.
- **Leer secretos fuera del código de servidor.** Déjalos solo en el servidor para
  que nunca lleguen al cliente.

## Verificar

- Un envío válido funciona y muestra el mensaje de éxito.
- Un mensaje de menos de 10 o más de 500 caracteres, o un email mal escrito, se
  rechaza.
- Un envío con `botcheck` lleno devuelve éxito y no envía nada.
- El formulario se envía también con JavaScript desactivado.

## Pregúntale al usuario antes de

- Enviar emails de prueba reales a través del proveedor.
- Crear o cambiar secretos en el entorno de hosting.
- Pasar una página estática a server rendering (`prerender = false`).
- Reemplazar un endpoint o servicio de formularios existente.
