# Habitat AI

Una aplicación PropTech de portafolio para explorar departamentos ficticios de Santiago y entender una decisión de compra: buscar, comparar, recorrer una escena 3D y simular costos con supuestos editables.

El catálogo contiene **21 departamentos sintéticos en siete comunas**. Fotografías referenciales, ubicaciones ficticias y UF ilustrativa se identifican en la interfaz. El proyecto es independiente y no está afiliado a una inmobiliaria ni representa ofertas comerciales.

[Explorar la demo pública](https://habitat-ai-diegonps.vercel.app) · [Caso de estudio](docs/CASE_STUDY.md) · [Decisiones de arquitectura y ER](docs/DECISIONS.md)

## Ejecutar

Requiere Node.js 22 o superior; CI utiliza Node 24.

```sh
npm ci
npm run dev
```

Abrir [localhost:4190](http://localhost:4190). La demo funciona sin credenciales. Para una compilación de producción, ejecutar `npm run build` y `npm start`.

`postinstall` copia el worker oficial de MapLibre desde la dependencia fijada al directorio público, con su licencia BSD. No descarga recursos ni usa claves. En entornos Windows que bloqueen sockets entre procesos de Turbopack, usar `npm run dev -- --webpack` y `npm run build -- --webpack`.

## Recorrido

- Catálogo con filtros combinables, búsqueda natural explicada, favoritos y comparación de hasta tres propiedades.
- Mapa MapLibre con ubicaciones ficticias y puntos de entorno de un snapshot OpenStreetMap con fuente trazable; distancias rectas, sin tiempos de viaje inventados.
- Recorrido real con React Three Fiber/Drei, modelo GLB propio, selección de ambientes y plano vinculado. El plano mantiene acceso cuando WebGL no está disponible.
- Simulador con UF y tasa editables; separa pie, principal, dividendo, gastos comunes, seguros y otros costos. Las cifras son ilustrativas y no constituyen aprobación crediticia.
- Solicitudes y administración de demostración guardadas en el navegador y etiquetadas como sandbox. Guardarlas no envía correos ni confirma visitas reales.

## Arquitectura

Next.js 16 App Router, React, TypeScript estricto, Zod, MapLibre y Three.js. Lógica de filtros/finanzas/geografía en `src/lib`, componentes en `src/components`, adaptadores en `src/server` y contratos HTTP en `src/app/api`.

La búsqueda usa reglas locales por defecto. `OPENAI_API_KEY` y `AI_MODEL` habilitan un adaptador opcional de AI SDK: salida estructurada validada, límite de entrada/tokens/tiempo y fallback declarado. No se invoca un proveedor pagado para ejecutar demo, pruebas o CI.

El backend preparado para Supabase usa Auth real, catálogo publicado, RLS por propietario, roles privados, auditoría de cambios y bucket privado con políticas de acceso. Las rutas conectadas requieren el proyecto dedicado y su migración; sin configuración, las escrituras HTTP responden 503 y no simulan persistencia remota. La creación remota quedó bloqueada por la cuota gratuita, por lo que Auth y Storage remotos no se presentan como verificados. No se reutilizó ninguna base de otro proyecto.

## Configuración

Copiar `.env.example` a `.env.local` solo si se necesita conectar servicios. Para Supabase usar `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` del proyecto Habitat dedicado. Nunca colocar una clave service_role en el cliente. La app no necesita DATABASE_URL: las pruebas SQL usan un destino local fijo y verificado.

La migración está en `supabase/migrations`; la semilla se regenera desde el catálogo con `node --import tsx supabase/generate-seed.mjs`. Ver [API y variables](docs/API.md) y [seguridad](docs/SECURITY.md) antes de activar servicios.

## Verificar

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
```

CI ejecuta lint, tipos, pruebas unitarias/API y build, sin secretos. El modelo GLB generado ya está incluido en `public/models`; `npm run model:generate` permite reproducirlo. Las pruebas E2E necesitan los navegadores de Playwright instalados (`npx playwright install chromium`).

En Windows con PostgreSQL 18 local:

```powershell
powershell -File scripts/start-postgres.ps1
npm run db:test
```

El harness crea un clúster exclusivo en `.local-pg`, escucha en `127.0.0.1:55441` y verifica `data_directory` antes de aplicar SQL. Prueba RLS, aislamiento, intentos de promoción de rol, eventos y políticas de Storage; no reemplaza una prueba HTTP del servicio Supabase real.

## Documentación y procedencia

- [Plan y criterios de aceptación](PROJECT_PLAN.md)
- [API y modos de ejecución](docs/API.md)
- [Seguridad y verificación](docs/SECURITY.md)
- [Licencias y recursos](docs/ASSETS.md)
- [Entorno OpenStreetMap](docs/ENVIRONMENT.md)
- [Modelo 3D](public/models/README.md)

La cobertura y los resultados de pruebas corresponden al código verificado localmente; la presencia del workflow no implica que GitHub Actions haya ejecutado todavía un pipeline remoto.
