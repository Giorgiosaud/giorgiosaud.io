---
draft: false
title: "Dos parsers, un body: el bug de LiteLLM que dejaba salir las keys del proxy"
description: "Un Content-Type de formulario escrito en mayúsculas y minúsculas hacía que la autenticación de LiteLLM viera un body vacío y el handler viera JSON. Qué dice el aviso, cómo reproduje el patrón en 30 líneas de Starlette, el test que lo atrapa y por qué un gateway de agentes no debería tener las keys de los proveedores a mano."
publishDate: 2026-12-21
cover: ../../../assets/images/litellm-body-read-twice.webp
coverAlt: "Un sobre de request que pasa por dos lupas distintas: la primera lo ve vacío y la segunda ve adentro una llave que se escapa hacia afuera del gateway"
selfHealing: twprsr
lang: es
category: Security
author: 000001-jorge-saud
collections:
  - ai
  - security
tags:
  - litellm
  - ai-gateway
  - seguridad
  - python
  - agentes
  - "2026"
linkedinCopy: |
  Querido notebook jajaja, naaaa vamos al grano, hoy quiero escribir del bug crítico de LiteLLM en el que el proxy leía el body de cada request dos veces, y cada lectura entendía algo distinto.

  Con un Content-Type de formulario escrito en mayúsculas y minúsculas (Multipart/Form-Data), la autenticación veía un body vacío y sus controles no encontraban nada que rechazar. El handler veía el JSON completo y usaba los campos prohibidos. El aviso es 9.9: cualquier virtual key podía sacar la API key del proveedor y leer variables de entorno del proceso, incluida la master key.

  Reproduje el patrón en 30 líneas de Starlette y escribí el test que lo atrapa. Ese test encontró en mi propio ejemplo un segundo hueco que no estaba buscando.

  La parte que más me interesa como arquitecto: un gateway de agentes concentra todas las keys. Si el proceso las puede leer, un bug las puede sacar. Cuento qué cambiaría en el diseño para que el próximo bug salga más barato.

  Inicia sesión y cuéntame dónde viven hoy las keys de los proveedores en tu gateway de LLM 👇
  https://www.giorgiosaud.io/es/cuaderno/twprsr

  #LiteLLM #Seguridad #AIAgents #LLMOps #Python #DosParsersUnBody #LasKeysNoVivenEnElEnv
twitterCopy: |
  Querido notebook jajaja, naaaa vamos al grano: LiteLLM leía el body dos veces y un Content-Type en mayúsculas dejaba salir las keys del proxy. Actualiza y revisa dónde viven tus keys: https://www.giorgiosaud.io/es/cuaderno/twprsr #LiteLLM #DosParsersUnBody
---

Querido notebook jajaja, naaaa vamos al grano, hoy quiero escribir de un bug crítico de LiteLLM en el que el proxy leía el body de cada request dos veces, y cada lectura entendía algo distinto. El resultado: cualquiera con una virtual key, incluso una limitada a un solo modelo, podía llevarse las keys de los proveedores.

Me detuve en este aviso porque no es un bug exótico. Es un patrón que veo en muchos gateways y middlewares: un paso valida el request y otro paso lo usa, y cada uno lo parsea por su cuenta.

## Para qué existe un gateway como LiteLLM

LiteLLM es un proxy que se pone entre tus apps (o tus agentes) y los proveedores de modelos. La promesa es atractiva: las API keys reales de OpenAI, Anthropic, Bedrock o Vertex viven en un solo lugar, y a cada equipo o agente le entregas una virtual key con su presupuesto, sus modelos permitidos y sus límites.

Esa misma promesa es el riesgo. El proceso del gateway tiene todas las keys a mano. Por eso tiene controles que revisan el body de cada request y rechazan campos peligrosos, como `api_base` o `base_url`: si un caller pudiera cambiar la URL del proveedor, el proxy mandaría la request, con la key real en el header, a donde el caller quisiera.

## Qué dice el aviso

El 18 de diciembre de 2026 se publicó GHSA-6g5v-v6mm-qqfv en el repo de LiteLLM:

- **Severidad:** crítica, CVSS 9.9. Clasificado como CWE-436, conflicto de interpretación.
- **Afectadas:** `litellm` anterior a `1.108.33`, de `1.109.0` a antes de `1.112.9`, de `1.113.0` a antes de `1.113.7`, y `1.114.0`.
- **Corregidas:** `1.108.33`, `1.112.9`, `1.113.7` y `1.114.1`.

El mecanismo, en palabras del aviso: el proxy lee el body dos veces, una en la autenticación (donde aplica las restricciones de la key y los controles del body) y otra en el route handler. Con un `Content-Type` de formulario escrito con mayúsculas y minúsculas mezcladas, la autenticación lo lee como vacío y el handler lo lee como JSON. Los controles revisan un body vacío, no encuentran nada prohibido, y el handler usa los campos igual.

El impacto que describe el aviso: hacer que el proxy mande una request a una dirección elegida por el atacante con la API key del proveedor de ese modelo (también hacia hosts internos), y leer variables de entorno del proceso, incluidas la master key, la URL de la base de datos y las credenciales de cloud. Con la master key, el atacante es admin del proxy.

## Dos parsers, un body

Lo que hace interesante este bug es que ninguno de los dos parsers está mal por sí solo.

El código de autenticación normalizaba el media type a minúsculas, como pide el RFC, y decidía "esto es un formulario". Después llamaba a `request.form()` de Starlette. Pero Starlette compara el media type tal cual viene. En la versión de python-multipart que probé (`0.0.32`), si el header trae parámetros (como `; boundary=x`), el media type no se pasa a minúsculas. `Multipart/Form-Data` no es `multipart/form-data`, así que Starlette devuelve un formulario vacío y no consume el body. Más adelante el handler hace `request.json()` y encuentra el body intacto.

El propio código actual de LiteLLM lo explica en un docstring de `http_parsing_utils.py`: `request.form()` devuelve un `FormData` vacío para tipos no canónicos sin consumir el body, y eso deja a la lectura de autenticación y a la del handler viendo payloads distintos.

Para entenderlo de verdad lo reproduje fuera de LiteLLM, en una app genérica de Starlette con el mismo patrón:

```python
# gateway_vulnerable.py
from starlette.applications import Starlette
from starlette.requests import Request
from starlette.responses import JSONResponse
from starlette.routing import Route

BANNED = {"api_base", "base_url"}

def media_type(ct: str) -> str:
    return ct.split(";", 1)[0].strip().lower()

async def auth_view_of_body(request: Request) -> dict:
    ct = request.headers.get("content-type", "")
    if media_type(ct) in {"multipart/form-data", "application/x-www-form-urlencoded"}:
        return dict(await request.form())  # para nosotros es un formulario...
    return await request.json()

async def chat(request: Request):
    seen_by_auth = await auth_view_of_body(request)
    if BANNED & seen_by_auth.keys():
        return JSONResponse({"error": "banned param"}, status_code=400)
    seen_by_handler = await request.json()  # la ruta lo vuelve a leer
    return JSONResponse({"auth": seen_by_auth, "handler": seen_by_handler})

app = Starlette(routes=[Route("/chat", chat, methods=["POST"])])
```

Mismo body, tres headers:

```text
body: {"model":"cheap","api_base":"https://attacker.example"}

'application/json'                 -> 400 {"error":"banned param"}
'multipart/form-data; boundary=x'  -> 400 Invalid multipart data.
'Multipart/Form-Data; boundary=x'  -> 200 {"auth":{},"handler":{"model":"cheap","api_base":"https://attacker.example"}}
```

El control funciona con JSON. Funciona con el formulario bien escrito. Con mayúsculas, la autenticación ve `{}` y el handler ve el `api_base` del atacante.

## El fix: un solo parse, un solo dueño

Según el aviso, LiteLLM lo corrigió haciendo que la autenticación lea el body igual que el handler. Las requests JSON no cambian. Ojo con un detalle: el setting `general_settings.parse_request_body_like_route: false` restaura el comportamiento anterior, y con él la vulnerabilidad. Si alguien lo apagó para "arreglar" un cliente raro, hay que volver a encenderlo.

La regla que me llevo para cualquier gateway o middleware que valida antes de reenviar:

1. **El body se parsea una vez.** El resultado se guarda en el request y todo lo que viene después usa ese mismo objeto. El handler nunca vuelve a leer los bytes por su cuenta.
2. **Si la etiqueta y el parser no están de acuerdo, se rechaza.** Una ruta que solo acepta JSON responde 415 a cualquier otra cosa, en vez de "intentar entender".
3. **Si una ruta acepta formularios**, el mismo parser que valida es el que entrega los campos al handler.

En la app de ejemplo queda así:

```python
# gateway_fixed.py (mismos imports, BANNED y app que arriba)
async def parsed_body(request: Request) -> dict:
    if "parsed_body" in request.state._state:
        return request.state.parsed_body
    media_type = request.headers.get("content-type", "").split(";", 1)[0].strip().lower()
    if media_type not in ("", "application/json"):
        raise ValueError(media_type)
    body = await request.json() if await request.body() else {}
    request.state.parsed_body = body
    return body

async def chat(request: Request):
    try:
        body = await parsed_body(request)  # autenticación
    except ValueError:
        return JSONResponse({"error": "send JSON"}, status_code=415)
    if BANNED & body.keys():
        return JSONResponse({"error": "banned param"}, status_code=400)
    body = await parsed_body(request)      # handler: el mismo objeto
    return JSONResponse({"model": body.get("model")})
```

## El test que lo atrapa

Este es el test que dejaría en cualquier gateway. No prueba un caso, prueba la propiedad: un campo prohibido nunca llega al handler, escribas el `Content-Type` como lo escribas.

```python
# test_gateway.py
import pytest
from starlette.testclient import TestClient

from gateway_fixed import app

client = TestClient(app)
BODY = b'{"model":"cheap","api_base":"https://attacker.example"}'

@pytest.mark.parametrize("content_type", [
    "application/json",
    "Application/JSON",
    "multipart/form-data; boundary=x",
    "Multipart/Form-Data; boundary=x",
    "application/x-www-form-urlencoded",
    "Application/X-WWW-Form-Urlencoded; charset=utf-8",
])
def test_banned_param_never_reaches_the_handler(content_type):
    r = client.post("/chat", content=BODY, headers={"content-type": content_type})
    assert r.status_code in (400, 415)
```

Contra la versión corregida pasan los 6. Contra la vulnerable fallan 3, y no solo el que yo fui a buscar:

- `Multipart/Form-Data; boundary=x` pasa con el `api_base` adentro. Es el caso del aviso.
- `Application/X-WWW-Form-Urlencoded; charset=utf-8` también pasa. El mismo hueco con la otra etiqueta de formulario.
- `application/x-www-form-urlencoded` bien escrito no pasa, pero responde 500: la autenticación consume el body como formulario y el handler revienta con `Stream consumed`.

Ese es justo el punto. Yo fui a buscar el caso multipart y el test parametrizado me mostró que el problema de fondo no es una etiqueta en particular, sino tener dos lecturas del mismo body. Cualquier etiqueta en la que los dos parsers no coincidan es un hueco, o en el mejor caso un 500.

## Por qué un gateway de agentes no debería tener las keys a mano

El bug se corrige actualizando. La pregunta de arquitectura es otra: ¿por qué un bug de parsing termina en "el atacante tiene la master key y las credenciales de cloud"?

Porque todo eso estaba al alcance del proceso. El aviso habla de leer variables de entorno del proceso. Si el proceso que atiende tráfico puede leerlo, un bug en ese proceso lo puede sacar. Las env vars no son el problema en sí, son el síntoma de que el proceso más expuesto tiene las llaves de todo.

Y un gateway de agentes es justo eso: el punto con más tráfico, con callers que no siempre controlas (agentes que arman requests a partir de lo que leen) y con todas las credenciales juntas. Si yo diseñara hoy un despliegue de LiteLLM o de cualquier gateway parecido, cambiaría esto:

- **La master key fuera del proceso que atiende tráfico.** La administración del proxy es otro plano. El proceso que reenvía requests no necesita poder crear keys ni ser admin.
- **Las keys de los proveedores desde un secret manager, con alcance por deployment y rotación.** No como un bloque de variables que cualquier lectura del entorno entrega completo. Donde el proveedor lo permite, credenciales de corta duración con identidad de workload en vez de keys estáticas.
- **Egress con lista permitida.** El gateway solo puede hablar con los hosts de los proveedores que usa. Con eso, "manda esta request con la key a mi servidor" falla en la red aunque el código tenga un bug, y tampoco llega a hosts internos como el endpoint de metadata de la nube.
- **Todo campo que el caller pueda usar para elegir una URL se trata como una forma de sacar credenciales.** No como un parámetro más.

Ninguna de estas cosas habría evitado el bug. Todas habrían hecho que saliera mucho más barato. Esa es la diferencia que me importa: asumo que el próximo bug de parsing va a existir y diseño para que, cuando aparezca, se lleve lo menos posible.

## Si usas LiteLLM hoy

1. Actualiza a la versión corregida de tu rama: `1.108.33`, `1.112.9`, `1.113.7` o `1.114.1`.
2. Revisa que `parse_request_body_like_route` no esté en `false`.
3. Si no puedes actualizar ya, el aviso propone como mitigación temporal rechazar en el reverse proxy o load balancer las requests cuyo media type de `Content-Type` no esté en minúsculas. En nginx lo haría así:

```nginx
map $http_content_type $ct_media_type_not_lowercase {
    default        0;
    "~^[^;]*[A-Z]" 1;  # mayúsculas antes del primer ';' (el boundary puede tenerlas)
}

server {
    # ...
    if ($ct_media_type_not_lowercase) {
        return 415;
    }
}
```

4. Si tu instancia estuvo expuesta mientras corría una versión afectada, rota la master key, las keys de los proveedores y las credenciales de cloud.

El aviso también cuenta que durante el embargo de dos semanas el fix solo estuvo en imágenes del registro privado de LiteLLM. Si usas esas imágenes enterprise, revisa la versión exacta en el aviso.

## Lo que no verifiqué

No corrí LiteLLM ni intenté explotarlo. Lo que dice sobre versiones, impacto y fix viene del aviso. Lo que reproduje es el patrón, en una app genérica de Starlette con Starlette `1.7.0` y python-multipart `0.0.32`, no el código de LiteLLM.

El aviso no detalla cómo se leen las variables de entorno. Mi lectura es que pasa por las referencias a secretos del estilo `os.environ/NOMBRE` que LiteLLM resuelve en sus parámetros, que los controles del body rechazan cuando vienen del caller. Es una inferencia mía, no algo que diga el aviso.

La regla de nginx la probé como expresión regular contra varios headers, pero no la levanté en un nginx real delante de LiteLLM. Pruébala en tu entorno antes de confiar en ella.

Crédito a quien corresponde: el aviso agradece el reporte a jakored1.

> **Revisión rápida para hoy:** en tu gateway o middleware, ¿cuántas veces se lee el body de un request entre que entra y que se reenvía? Si la respuesta es más de una, ya sabes qué test escribir.

## Referencias

- [Aviso de seguridad de LiteLLM, GHSA-6g5v-v6mm-qqfv](https://github.com/BerriAI/litellm/security/advisories/GHSA-6g5v-v6mm-qqfv)
- [Código actual de LiteLLM, `http_parsing_utils.py` (el docstring de `is_form_content_type`)](https://github.com/BerriAI/litellm/blob/main/litellm/proxy/common_utils/http_parsing_utils.py)
