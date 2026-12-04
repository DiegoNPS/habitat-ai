# Límites y controles

Habitat usa datos inmobiliarios sintéticos. La cuota gratuita impidió crear proyecto Supabase remoto; no existe verificación remota de Auth/Storage y no se modificaron bases de otros proyectos. El esquema y pruebas locales son preparación verificable, no una afirmación de backend comercial activo.

Todas las tablas de dominio tienen RLS. El catálogo anónimo muestra únicamente publicados, con vista `security_invoker`. Favoritos y solicitudes requieren `auth.uid()` igual al propietario; favoritos no se comparten con admins. Solicitudes incluyen lectura de admin y modificación de estado solo admin. Column grants impiden insertar estados, timestamps o ids de solicitud arbitrarios desde la API de datos. No se confía en `user_metadata`.

Roles viven en `habitat_private.user_roles`, sin privilegios de lectura/escritura para visitantes ni usuarios. Dos funciones de rol acotadas devuelven únicamente un booleano para `auth.uid()`, con search_path vacío; el helper SECURITY DEFINER es necesario para consultar la tabla privada y no recibe identificador arbitrario. EXECUTE se revoca de PUBLIC; solo authenticated accede al helper. Administradores se provisionan mediante una intervención privilegiada auditada fuera de UI; nunca desde registro ni metadatos editables.

Triggers acotados, sin EXECUTE público, registran eventos y cambios de precio dentro de la transacción. Transiciones: new→contacted/closed; contacted→scheduled/closed; scheduled→contacted/closed; closed terminal. El cambio de contenido/propietario de una solicitud se rechaza. No hay envío de correos ni confirmación externa.

Storage usa bucket privado `habitat-media`. Lectura anónima solo cuando `property_media.url` coincide exactamente con el nombre del objeto y su inmueble está publicado. Registrar ahí el path del objeto para recursos Storage y resolver URL firmada en la integración; los ejemplos externos siguen como URLs completas. CRUD del bucket solo admin, incluidas políticas de lectura/update requeridas por upsert. No hacer público el bucket: eso eludiría la restricción de publicación.

Sesiones se verifican con `getUser`, no con un objeto de sesión local. API aplica rol en servidor y PostgreSQL vuelve a verificarlo mediante RLS. Cliente público usa publishable key; no service_role ni claves secretas en bundle. No se registran JWT, mensajes privados ni claves. Respuestas autenticadas son no-store.

Entrada JSON limitada a 16 KiB de bytes durante lectura por streaming; un cuerpo que supera el máximo se cancela antes de acumularlo completo. Las mutaciones autenticadas rechazan Origin distinto al origen de la ruta y Sec-Fetch-Site cross-site. No se publica CORS permisivo. Búsqueda no ejecuta SQL ni herramientas generadas. Salida de modelo se valida, explica filtros conocidos y declara fallback. Un presupuesto por proceso permite hasta 10 intentos generativos por minuto y luego vuelve a reglas. El rate limiting distribuido y el límite de gasto en proveedor deben configurarse antes de habilitar el modelo en un despliegue público; el presupuesto local no se declara equivalente.

La comprobación de origen utiliza Host como destino efectivo cuando Next normaliza internamente la URL. X-Forwarded-Host solo se admite si coincide con Host o el host de la URL; nunca incorpora un origen arbitrario. X-Forwarded-Proto admite el esquema HTTPS del proxy conservando el host comprobado. En desarrollo se normalizan exclusivamente los alias loopback localhost/127.0.0.1/::1 y se exige el mismo puerto; producción no aplica esa equivalencia. Sec-Fetch-Site cross-site se rechaza incluso con otras cabeceras coincidentes.

PostgreSQL 18 local usa latitud/longitud con checks e índice B-tree. PostGIS no está instalado en este entorno; no se ejecuta ni se simula una migración geoespacial. Haversine de la app mantiene la semántica de distancia recta, no rutas.

Verificación mínima de release conectado: aplicar migración a Habitat dedicado, sembrar catálogo, probar login real y expiración de sesión, cargar objeto como admin, confirmar lectura publicada y denegación de borradores, verificar aislamiento mediante REST y ejecutar advisors. Pruebas locales de SQL no sustituyen estas verificaciones remotas pendientes.

Referencias: [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [SSR](https://supabase.com/docs/guides/auth/server-side/creating-a-client), [Storage](https://supabase.com/docs/guides/storage/security/access-control).

## Auditoría final local — 3 diciembre 2026

Revisión guiada por ECC security-review: secretos, validación, SQL, autorización, sesiones, XSS, CSRF, abuso, datos sensibles y dependencias. Las consultas de aplicación usan el query builder de Supabase; la semilla SQL se genera únicamente desde el dataset versionado y escapa literales. No se ejecuta texto de usuario como SQL. No se encontraron usos de `dangerouslySetInnerHTML` ni inserción manual de HTML en la aplicación. Los errores HTTP no incluyen stack, respuestas del proveedor ni secretos.

Correcciones aplicadas: límite de cuerpo por bytes antes de acumulación completa; guardia de origen en mutaciones; presupuesto generativo por instancia; consulta admin con rol del servidor, máximo 200 registros y respuesta no-store; DTO común con eventos ordenados.

Evidencia: suite SQL real sobre PostgreSQL 18 aislado pasa con denegación anónima, catálogo de borradores oculto, separación de usuarios, rechazo de promoción de rol por tabla/metadatos, transiciones y políticas de Storage. Quince pruebas HTTP/seguridad de ruta pasan, incluidas las regresiones Host/URL y forwarded headers; usan mocks para las ramas admin y del proveedor y no se representan como una sesión de Supabase remoto. TypeScript estricto y lint del backend pasan. `npm audit --json` y `npm audit --omit=dev --json` devolvieron cero vulnerabilidades conocidas en dependencias completas y de producción durante esta revisión. No significa ausencia de vulnerabilidades desconocidas ni auditoría independiente.

Alcance pendiente explícito: Auth/Storage HTTP remotos por cuota gratuita; renovación SSR en proxy antes de incorporar páginas SSR protegidas; rate limiting distribuido y cuota de gasto si se activa modelo; CSP con nonce compatible con Next/WebGL antes de afirmar una política estricta. La sesión de navegador usa cookies de `@supabase/ssr` accesibles al cliente para Auth; no se presenta como un esquema de sesión exclusivamente HttpOnly. Ninguna clave privilegiada se usa para compensar permisos.
