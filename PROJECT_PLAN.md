# Habitat AI - plan de construcción

## 1. Estado inspeccionado

Workspace: portafolio estático, DAR, ServiceWatch y TCG en carpetas separadas. No existe repositorio de Habitat. TCG tiene cambios locales y no será modificado. Se inicia `habitat-ai/` como aplicación y repositorio independientes. No se reutilizan las bases de TCG, salud ni la evaluación universitaria DataRetail.

Referencias verificadas: Macal comercializa propiedades y vehículos; este proyecto es independiente y no implica afiliación, integración o uso de sus datos. La propuesta prioriza claridad de información y recorrido de decisión, sin reproducir marca, ofertas o interfaces.

## 2. MVP y decisiones de producto

Público inicial: compradores de primera vivienda en Santiago; inversión es una vista analítica adicional. Recorrido principal: preferencias -> catálogo/mapa -> ficha -> recorrido 3D -> comparar costos -> solicitar visita de demostración -> consultar estado.

El MVP implementa 21 departamentos ficticios en las siete comunas solicitadas; filtros estructurados, búsqueda natural explicada, favoritos, comparación de hasta tres propiedades, entorno, analítica del conjunto y simulador. Un departamento de demostración tendrá escena 3D propia navegable, puntos de interés y plano coherente. El panorama 360 solo se habilitará si se produce un panorama real de esa escena; no se sustituirá por fotografías planas.

Modo demo: sin cuentas ni credenciales, datos propios/sintéticos y persistencia local de preferencias y solicitudes. El panel de demo funciona como sandbox y lo declara. Ningún botón afirma enviar correos, confirmar visitas reales o modificar propiedad comercial.

Modo conectado: Supabase dedicado, Auth, datos y Storage, acceso por propietario y rol. La creación remota está autorizada únicamente a costo cero en la organización CLC. Si la plataforma exige un plan pagado, continuar con local y documentar el bloqueo sin modificar proyectos existentes.

IA: dominio cerrado, salida de filtros validada con Zod y búsqueda sobre catálogo. Motor determinista gratuito y transparente siempre operativo; adaptador AI SDK opcional si existe proveedor configurado. La aplicación distingue intérprete local de modelo generativo y reporta criterios no interpretados. Comparaciones y explicaciones se generan desde atributos conocidos, sin inventar características.

Finanzas: UF ilustrativa editable y fechada, tasas editables, amortización francesa con tasa anual efectiva convertida a mensual. Separar pie, principal, dividendo, gastos comunes, seguros y otros costos. Rentabilidad bruta = arriendo mensual por 12 / precio; no incluir plusvalía inventada. No son tasación ni aprobación crediticia.

## 3. Arquitectura

Monolito modular Next.js 16 App Router + React/TypeScript estricto. UI y rutas por dominio; funciones puras para filtros, geografía, comparaciones y finanzas. Adaptadores de repositorio para datos sintéticos o Supabase, sin claves privilegiadas en cliente. Route handlers validan entradas y permisos. Evitar microservicios, colas y dependencias sin uso concreto.

```mermaid
flowchart LR
  U[Web móvil / escritorio] --> N[Next.js App Router]
  N --> C[Catálogo y filtros Zod]
  N --> V[Visor R3F / GLB / plano]
  N --> M[MapLibre y entorno]
  N --> F[Finanzas y analítica]
  N --> A[Interpretación de preferencias]
  A --> R[Reglas locales o AI SDK]
  C --> D[Repositorio de datos]
  D --> S[Supabase dedicado / PostgreSQL]
  N --> AUTH[Supabase Auth]
  S --> RLS[RLS propietario y rol]
  N --> ST[Storage de recursos publicados]
```

Mapa: MapLibre, mapa base con atribución y puntos de interés de origen documentado. Las ubicaciones de departamentos son aproximadas y ficticias. Distancia de línea recta por Haversine; no se inventan rutas ni tiempos de viaje. Estaciones/POI reales solo cuando exista fuente verificada; cualquier ejemplo sintético se etiqueta individualmente.

3D: geometría propia en metros, GLB liviano generado desde definición compartida de espacios; cámara con selección de habitación, rotación, controles táctiles y límites. Carga diferida, DPR limitado, iluminación simple, sin texturas pesadas. Fallo de WebGL mantiene plano funcional y mensaje explícito.

## 4. Modelo de datos

```mermaid
erDiagram
  COMMUNE ||--o{ PROPERTY : contains
  PROPERTY ||--o{ PROPERTY_MEDIA : has
  PROPERTY ||--o{ PRICE_SNAPSHOT : records
  PROPERTY ||--o{ PROPERTY_AMENITY : offers
  AMENITY ||--o{ PROPERTY_AMENITY : categorizes
  PROFILE ||--o{ FAVORITE : owns
  PROPERTY ||--o{ FAVORITE : saved
  PROFILE ||--o{ INQUIRY : submits
  PROPERTY ||--o{ INQUIRY : receives
  INQUIRY ||--o{ INQUIRY_EVENT : tracks
  PROFILE ||--o{ USER_ROLE : assigned
```

UUID/FK, timestamps UTC, CHECK de superficies/precios/estados, índices por comuna/precio/disponibilidad, índice geográfico cuando PostGIS esté disponible y favoritos únicos por usuario/inmueble. Catálogo publicado tiene lectura pública; borradores solo administrador. Favoritos/solicitudes visibles únicamente por propietario o administrador autorizado. Roles en tabla privada, nunca en user_metadata. Cambios de estado validados, usuario no puede promoverse ni modificar campos comerciales. Recursos publicados públicos; cargas autenticadas solo administrador.

## 5. Identidad y contrato visual

Habitat: editorial inmobiliario, fondo marfil, tinta carbón, verde bosque y acento arcilla. Tipografía de interfaz legible con titulares serenos; fotos de interiores referenciales con licencia documentada y aviso de no correspondencia. No hero abstracto: búsqueda y propiedades en primera pantalla. Composición catálogo/mapa, tarjetas con datos comparables, precios destacados y contexto explícito.

390×844, 320×812 y 1440×1000 como viewports de aceptación. Controles táctiles, foco visible, diálogos nativos o primitivos accesibles, movimiento reducido, errores por campo y estados loading/empty/error/partial/success/permission. Privacidad: la demo no solicita datos personales para fingir entrega comercial.

## 6. Roadmap y criterios de aceptación

| Fase | Entrega | Aceptación verificable |
|---|---|---|
| 1 | Plan, contratos, scaffold, datos y diseño | Plan antes del código funcional; versiones fijadas; TS estricto; tipos y semilla coherentes |
| 2 | Catálogo, detalle, favoritos | Filtros combinables; vacío recuperable; precios UF/CLP consistentes; persistencia y enlaces de detalle |
| 3 | Mapa y entorno | Marcadores seleccionables; búsqueda desde mapa; atribución; distancia y procedencia explícitas; manejo de falta de tiles |
| 4 | Recorrido 3D y plano | WebGL real; desplazamiento entre espacios y rotación cambian cámara; hotspots y plano enlazados; fallback 2D probado |
| 5 | Preferencias e IA | Ejemplo dos dormitorios/Metro/mascotas/estacionamiento/4500UF devuelve filtros; negaciones y desconocidos visibles; JSON validado; sin hechos inventados |
| 6 | Comparador, analítica y finanzas | Hasta tres propiedades; métricas recalculadas; fórmula independiente validada; tasa cero, pie total e inválidos cubiertos; sin historia ficticia presentada como mercado |
| 7 | Solicitudes y administración | Persistencia demo explícita; estado consultable; panel sandbox útil; en conectado, Auth/RLS y roles verifican aislamiento |
| 8 | Release y caso de estudio | Tests unitarios, integración y E2E; build; revisión visual y seguridad; README/API/ER/ADR/env/CI; URL pública y GitHub; límites reales documentados |

## 7. Dependencias, riesgos y reversión

- Proyecto Supabase nuevo depende de cuota gratuita y creación saludable. Nunca continuar contra una base ajena como sustituto.
- IA generativa depende de clave/cuota. No prometer IA activada sin verificación. Evitar exponer claves y limitar longitud/costo de consultas.
- Mapa/fotos externos pueden fallar. Mantener datos del catálogo y listado de entorno; recursos 3D son locales. Documentar atribuciones.
- WebGL móvil puede no estar disponible. Plano no debe depender del canvas.
- Auth/cuenta de demo no debe permitir modificar datos de otros visitantes. Administración demo local aislada; cuenta remota limitada a sus propias solicitudes.
- Financiación no incluye gastos operacionales no conocidos. Todos los supuestos son editables y visibles.
- Commits por fase y migraciones versionadas; cambios destructivos nunca automáticos. No publicar credenciales ni bases locales. Volver a despliegue previo si falla la verificación pública.

## 8. Verificación y seguimiento

Comandos objetivo: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run test:e2e`; pruebas SQL de RLS en instancia aislada. Guardar capturas y registro ECC por viewport. PROGRESS.md registra entregas, pruebas, fallos, decisiones y próximos pasos; no se marca una fase terminada por la presencia de un botón.

## Referencias primarias

- https://macal.cl/venta - contexto comercial, sin copiar datos.
- https://nextjs.org/docs/app/getting-started/installation
- https://supabase.com/docs/guides/database/secure-data
- https://r3f.docs.pmnd.rs/getting-started/introduction
- https://maplibre.org/maplibre-gl-js/docs/
- https://ai-sdk.dev/docs/ai-sdk-core/generating-structured-data
- https://unsplash.com/license
