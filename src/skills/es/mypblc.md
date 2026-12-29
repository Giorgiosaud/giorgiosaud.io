---
name: private-connector-worker
description: Haz que una página pública use una API con login sin que la credencial llegue al navegador, con un Worker conector privado de Cloudflare que consigue el JWT y expone operaciones cerradas. Úsalo cuando el frontend llame a una API con token, cuando un backend para frontend reenvíe respuestas o errores tal cual, o cuando preguntes cómo limitar una API a tu propio sitio.
---

# Conector privado: usar una API con login sin mostrar la credencial

Basado en la nota "Mi web pide datos a una API con login y en Network no sale ni un token".
La nota lo probó en local con un issuer y un Turnstile simulados. `oidc_tokens` está
en beta: revisa la documentación actual de Cloudflare antes de fiarte de los detalles.

## Cuándo aplica

- Una página pública necesita datos de una API que valida un JWT.
- La API no es AWS, Google Cloud, Anthropic ni OpenAI. Para esas usa
  `federated_credentials`, que no le entrega el token al Worker.
- Los datos podrían ser públicos. Si son de una persona, hace falta login real.

## Pasos

1. **Separa tres piezas.** Una puerta pública (sesión y límites), un conector
   privado (credencial) y la API. Quien firma y quien llama es el mismo Worker, y
   nunca el público.
2. **Deja el conector sin URL:** `"workers_dev": false`, `"preview_urls": false` y
   ninguna ruta. La puerta lo llama por service binding.
3. **Pide el JWT solo en el conector:**

   ```jsonc
   "oidc_tokens": [{ "binding": "API_TOKEN", "audience": "https://api.example.com" }]
   ```

4. **Expone operaciones cerradas por RPC,** no un `fetch()` genérico. Valida cada
   argumento, copia campo por campo la respuesta y nunca devuelvas el token, el
   binding ni el body de la API.
5. **Llama con `redirect: 'manual'` y un timeout.** En los logs, solo el status y
   el nombre del error.
6. **Valida en la API** la firma, `iss`, `aud`, `exp`, el `sub` completo
   (`worker:<WORKER_ID>`) y `execution === 'deployed'`, con el algoritmo fijo.
7. **Protege la puerta pública.** Turnstile, validado en el servidor con `hostname`
   y `action`, y una cookie firmada, corta, `HttpOnly`, `Secure` y
   `SameSite=Strict`. Rate limit por sesión.
8. **Separa por costo.** Lecturas baratas con la cookie. Operaciones caras o
   sensibles, además, con un token de Turnstile nuevo por petición.
9. **Despliega de adentro hacia afuera:** API, conector, puerta. La API parte sin
   `sub` configurado y rechaza todo hasta que lo agregues.

## Errores comunes

- **Usar CORS u `Origin` como llave.** Fuera del navegador se escriben a mano. Solo
  sirven contra otro sitio que use la cookie del visitante.
- **Comparar `sub` por prefijo.** Un Preview firma como
  `worker:<WORKER_ID>:preview:<PREVIEW_ID>` y pasaría como producción.
- **Reenviar el error de la API.** Puede repetir el header `Authorization`.
- **Prometer que la petición copiada no funciona.** Con la cookie copiada sí
  funciona hasta que vence. Solo el token de un uso la frena.
- **Creer que el token de Turnstile es de un solo uso estricto.** La detección es
  eventualmente consistente. Si un duplicado cuesta plata, guarda los usados en un
  Durable Object.
- **Decir "cero secretos".** El secret de Turnstile y la clave de la cookie quedan
  en la puerta pública.
- **Dejar una subscription key obligatoria en APIM.** El conector vuelve a guardar
  un secreto. Desactívala solo con `validate-jwt` ya puesto.

## Verificar

- Sin cookie, 401, también con `Origin` falsificado.
- La API rechaza un token vencido, de otra audiencia, otro issuer, otro Worker, un
  Preview, otra llave y sin firma.
- Haz que la API de prueba repita el header en un error y en un campo extra: ni la
  respuesta ni los logs deben contener `eyJ`.
- Captura el Network de la página y busca `Bearer` y `eyJ`.

## Pregúntale al usuario antes de

- Desplegar Workers, agregar rutas o cambiar los permisos de deploy del conector:
  quien puede desplegarlo puede sacar el token.
- Crear o rotar secretos.
- Desactivar la subscription key o cambiar políticas en APIM.
- Usar este patrón con datos de una persona.
