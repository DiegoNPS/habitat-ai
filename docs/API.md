# API Habitat AI

Todas las respuestas usan JSON y `Cache-Control: no-store`. Entradas estrictas Zod rechazan campos desconocidos. No hay claves de servicio en estas rutas.

| Método / ruta | Contrato |
|---|---|
| GET /api/config | `{connected:boolean,aiMode:'rules'|'model'}`. Indica configuración, no disponibilidad comprobada. |
| GET /api/session | `{mode,user:{id,email}\|null,admin:boolean}`; usuario verificado con Auth, rol desde tabla privada. |
| GET /api/properties | `{data:Property[],mode:'demo'|'connected'}`. Sin configuración sirve PROPERTIES sintéticas; con backend consulta vista security-invoker y respeta RLS. Error remoto 502, sin fallback silencioso. |
| POST /api/search | `{query:string}` de 1–2000 caracteres → SearchInterpretation con filtros, explicación, criterios pendientes y motor. Local por defecto; proveedor opcional, timeout 12s, sin retries, máximo 600 tokens. Fallo vuelve a reglas y lo declara. |
| GET /api/favorites | Auth requerida, `{data:string[],mode:'connected'}` del usuario. |
| POST /api/favorites | `{propertyId:UUID}`, inserta favorito propio; idempotente. |
| DELETE /api/favorites | `{propertyId:UUID}`, elimina favorito propio; idempotente. |
| GET /api/inquiries | Auth requerida, `{data:Inquiry[],mode:'connected'}`, solo propias, eventos incluidos. |
| GET /api/admin/inquiries | Admin real, `{data:Inquiry[],mode:'connected',limit:200}`, últimas 200 solicitudes de todos los propietarios. |
| POST /api/inquiries | `{propertyId:UUID,kind:'visit'\|'information',preferredDate:'YYYY-MM-DD'\|null,message:string<=2000}`. Actor derivado de Auth. 201 solo tras inserción real; no confirma visita ni envía correo. |
| PATCH /api/admin/inquiries/:id | Admin real, `{status:'new'\|'contacted'\|'scheduled'\|'closed'}`. Transiciones validadas en PostgreSQL y evento atómico. |
| POST /api/admin/properties | Admin real, `{id:UUID,priceUf?:number>0,status?:PropertyStatus,published?:boolean}`. Al menos un cambio. |

Auth admite `Authorization: Bearer <access_token>` de Supabase Auth o cookies SSR. El cliente de login usa `signInWithPassword`; no hay cuenta admin pública ni autenticación simulada. Para SSR, el adaptador usa `@supabase/ssr` y propaga las cookies renovadas desde route handlers. Una futura página SSR debe gestionar renovación en proxy antes de renderizar; el adaptador actual está orientado a rutas.

Errores: 400 JSON/esquema inválido, 401 sesión ausente/inválida, 403 rol insuficiente, 404 recurso inexistente, 422 escritura rechazada, 502 lectura remota fallida, 503 backend sin configurar. En modo demo ninguna ruta de escritura responde éxito. Las solicitudes locales de UI pertenecen a otro almacenamiento y se etiquetan demo.

## Configuración

`NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` deben apuntar únicamente al proyecto independiente Habitat. No configurar service_role. Ejecutar la migración CLI antes de conectar y exponer `public` en Data API. `habitat_private` permanece fuera de esquemas expuestos. Catálogo remoto requiere semilla `supabase/seed.sql` con los 21 inmuebles ficticios. Regenerar desde el contrato de dominio con `node --import tsx supabase/generate-seed.mjs` tras cambios del dataset.

`OPENAI_API_KEY` y `AI_MODEL` habilitan extracción generativa. Sin ambas, reglas locales gratuitas. La opción puede generar costo y no se activa ni prueba con llamadas reales por defecto. Se admiten hasta 10 intentos por minuto por proceso y luego se vuelve a reglas con aviso. El despliegue público con modelo necesita además cuotas/rate limiting distribuidos de plataforma antes de habilitarlo.

## Verificación local

`powershell -File scripts/start-postgres.ps1` inicia PostgreSQL 18 propio en `127.0.0.1:55441`, carpeta `.local-pg`; `npm run db:test` aplica migraciones y prueba RLS con roles simulados. No ejecuta Auth HTTP ni servicio Storage real: prueba políticas SQL sobre un contrato mínimo de esas tablas. El harness verifica marcador de propiedad y `data_directory` antes de toda mutación y nunca lee DATABASE_URL. `HABITAT_PG_BIN` permite indicar binarios locales. El clúster usa trust solo en localhost para pruebas locales; detenerlo con `pg_ctl -D <habitat-ai/.local-pg> stop` cuando no se use.
