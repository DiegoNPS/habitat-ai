# Decisiones de arquitectura de Habitat AI

Estado al 3 de diciembre de 2026. Estas decisiones concretan el [plan inicial](../PROJECT_PLAN.md), con diferencias explícitas entre implementación local y servicios pendientes. [Caso de estudio](CASE_STUDY.md) · [API](API.md) · [Seguridad](SECURITY.md).

## 01 — Monolito modular con lógica pura

**Decisión:** Next.js 16 App Router, React y TypeScript estricto; funciones de dominio en `src/lib`, interfaz en `src/components`, integración en `src/server` y contratos HTTP en `src/app/api`.

```mermaid
flowchart TD
  Browser[Comprador / navegador] --> UI[Next.js: catálogo, ficha, comparación y solicitudes]
  UI --> Domain[Funciones puras: filtros, Haversine y finanzas]
  UI --> Scene[R3F / Drei: GLB y plano compartido]
  UI --> Map[MapLibre + snapshot OSM]
  UI --> Demo[Estado local explícito de demo]
  UI --> HTTP[Route handlers: Zod, origen y autorización]
  HTTP --> Rules[Intérprete local de preferencias]
  HTTP -. configuración opcional .-> Model[AI SDK: filtros estructurados]
  HTTP -. proyecto dedicado pendiente .-> Supabase[Supabase Auth / PostgreSQL / Storage]
  Supabase --> RLS[RLS y roles privados]
```

**Motivo:** el alcance tiene un catálogo pequeño y un único producto. Los cálculos verificables no requieren servicios separados. La separación permite probar el dominio sin navegador ni backend remoto.

**Consecuencia:** el servidor conserva un único despliegue y sus límites por proceso no son distribuidos. Si aumenta el volumen, se medirán las consultas y los cuellos de botella antes de separar servicios.

## 02 — Modos explícitos y proyecto de datos independiente

| Modo | Comportamiento y límite |
|---|---|
| Demo | Catálogo sintético y estado por navegador: favoritos, comparación, solicitudes y cambios sandbox. Sin cuenta obligatoria, correo ni agenda externa. |
| Desarrollo local | La app puede usar demo; además existe un PostgreSQL 18 aislado para migraciones y pruebas SQL. Ese harness no es un servidor Supabase Auth/Storage ni un adaptador automático de la UI a PostgreSQL. |
| Conectado | Configuración Supabase dedicada habilita Auth y rutas de datos. Escrituras requieren identidad y autorización reales. Error remoto no se convierte silenciosamente en persistencia local. Activación remota pendiente por cuota gratuita. |

**Decisión:** no reutilizar TCG, salud u otra base para completar Habitat. El cliente solo recibe una clave publishable; no existe acceso `service_role` desde componentes.

**Consecuencia:** la demo puede publicarse sin dependencia remota, pero no se afirma que login, objetos Storage o solicitudes conectadas estén verificados en producción.

## Modelo relacional implementado

La fuente ejecutable es la [migración versionada](../supabase/migrations/20261203172357_habitat_catalog_security.sql). El plan incluía `PROFILE`; la implementación referencia directamente `auth.users` y no crea una tabla de perfiles que carecería de campos propios.

```mermaid
erDiagram
  COMMUNES ||--o{ PROPERTIES : contiene
  PROPERTIES ||--o{ PROPERTY_MEDIA : recursos
  PROPERTIES ||--o{ PRICE_SNAPSHOTS : cambios
  PROPERTIES ||--o{ PROPERTY_AMENITIES : ofrece
  AMENITIES ||--o{ PROPERTY_AMENITIES : clasifica
  AUTH_USERS ||--o{ FAVORITES : guarda
  PROPERTIES ||--o{ FAVORITES : seleccionada
  AUTH_USERS ||--o{ INQUIRIES : solicita
  PROPERTIES ||--o{ INQUIRIES : recibe
  INQUIRIES ||--o{ INQUIRY_EVENTS : historial
  AUTH_USERS ||--o{ INQUIRY_EVENTS : actor
  AUTH_USERS ||--o| USER_ROLES : rol_privado
```

IDs UUID, FKs, restricciones de superficie/precio/estado y timestamps protegen integridad. Favoritos usa clave compuesta usuario/inmueble. Comuna/precio, publicación/estado y propietario/fecha tienen índices adecuados al catálogo y solicitudes. Atributos secundarios de ficha se conservan en `details` JSONB validado como objeto; no todos son columnas normalizadas. `price_snapshots` registra cambios transaccionales; su presencia no habilita una serie de mercado ni justifica inventar históricos en gráficos.

## 03 — Autorización en servidor y PostgreSQL

**Decisión:** RLS en tablas expuestas, vista del catálogo con `security_invoker`, favoritos propios y solicitudes propias con acceso administrativo acotado. Roles en `habitat_private.user_roles`, fuera de metadatos editables por el usuario. La API valida con Auth y PostgreSQL verifica nuevamente el acceso.

Los cambios de estado generan eventos en la misma transacción y respetan transiciones: `new → contacted/closed`, `contacted → scheduled/closed`, `scheduled → contacted/closed`; `closed` es terminal. Column grants y triggers impiden que el cliente elija propietario, estados o timestamps arbitrarios de una solicitud.

**Cambio respecto al esquema general del plan:** Storage usa un bucket **privado**, con lectura de objetos vinculada a propiedades publicadas. No se convierte el bucket completo en público. La integración de URLs firmadas y los servicios HTTP remotos necesitan verificación al activar el proyecto; las pruebas locales cubren políticas SQL y no suplantan ese servicio.

## 04 — Procedencia separada de veracidad comercial

**Decisión:** 21 propiedades ficticias identificadas como tales; imágenes referenciales y UF ilustrativa editable. UUID/slugs estables unen dominio, rutas y semilla SQL. El primer inmueble coincide con el modelo: 70 m² interiores y 9 m² de terraza.

POIs provienen de un snapshot OSM versionado y acotado, con trazabilidad por elemento y licencia ODbL. `verified` significa fuente recuperada, no inspección física. La aplicación no consulta Overpass durante la visita. Distancias Haversine parten de ubicaciones ficticias, pueden estar condicionadas por cobertura y no representan rutas.

**PostGIS:** quedó como tecnología prevista, sin implementación activa en el PostgreSQL disponible. La migración usa coordenadas con checks e índice B-tree. No se denomina espacial a ese índice. Una migración PostGIS futura deberá ser independiente, explícita y verificada en el destino dedicado.

## 05 — IA para interpretar filtros, con resultados verificables

**Decisión:** el intérprete determinista funciona sin proveedor ni costo. La salida contiene filtros, explicación, criterios no resueltos y motor. Rechaza contradicciones o requisitos incompatibles en vez de escoger una interpretación silenciosa. La consulta final utiliza campos conocidos del catálogo.

AI SDK es un adaptador opcional de extracción estructurada validada con Zod; no genera SQL ni ejecuta herramientas. Tiene límites de longitud, tokens, tiempo e intentos, y declara el fallback. No se probó con llamadas pagadas. El límite por proceso requiere complementarse con cuotas y control distribuido antes de activar un proveedor público.

## 06 — Costos reproducibles y analítica de muestra

**Decisión:** amortización francesa, `r_m = (1 + r_anual)^(1/12) − 1`, con rama explícita para tasa cero y principal cero. Se separan pie, capital financiado, dividendo, gastos comunes, seguros y otros costos; entradas no finitas o fuera de límites se rechazan.

Rentabilidad bruta = arriendo mensual × 12 / precio. No presupone vacancia, plusvalía ni costos desconocidos. Las analíticas calculan medias sin ponderar, dispersión y conteos del dataset recibido, con n y método visibles. No son tasación ni una muestra representativa del mercado.

## 07 — Escena 3D propia con alternativa funcional

**Decisión:** un GLB generado desde medidas compartidas con el plano SVG, cargado bajo demanda con R3F/Drei. Controles de ambiente, desplazamiento y mirada modifican la cámara; el plano sigue disponible si falla WebGL. Modelo y asociación con la ficha son ilustrativos.

**Consecuencia:** el alcance mantiene un recorrido demostrable y reproducible. No incluye interpretación automática de planos, modelos de cada inmueble ni panorama 360: no hay un panorama real de la escena para respaldarlo. El [README del modelo](../public/models/README.md) documenta generación, unidades y controles.

## 08 — Evidencia con alcance delimitado

**Decisión:** pruebas de dominio, contratos HTTP, SQL/RLS y recorridos de navegador cubren capas distintas. Los mocks HTTP no se presentan como Auth remoto y una captura no sustituye un flujo ejecutado. Las ejecuciones Playwright paralelas requieren carpetas de salida separadas.

El [caso de estudio](CASE_STUDY.md#validación-realizada) recoge resultados locales concretos. El pipeline versionado permite repetición, sin inferir éxito remoto por su mera existencia. Antes de habilitar el modo conectado deben verificarse Auth, Storage, publicación, aislamiento HTTP y advisors del proyecto dedicado; antes de afirmar endurecimiento completo faltan, entre otros, límites distribuidos y una CSP compatible revisada.
