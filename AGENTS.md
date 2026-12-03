# Reglas de Habitat AI

Leer PROJECT_PLAN.md y PROGRESS.md antes de continuar. Proyecto independiente: nunca modificar bases ni repositorios de TCG, salud, DAR, ServiceWatch o DataRetail para resolver una dependencia de Habitat.

- TypeScript estricto. Contratos de dominio en src/lib; UI en src/components; adaptadores de servidor en src/server. No SQL ni secretos en componentes cliente.
- Datos ficticios, fotos referenciales, UF ilustrativa y estimaciones siempre etiquetados. No afirmar oferta comercial, visitas confirmadas, envío de correos o IA generativa sin evidencia.
- Todas las acciones visibles deben funcionar o explicar la dependencia pendiente. No botones decorativos ni éxito simulado silencioso.
- RLS en tablas expuestas; roles no editables por el usuario; claves publishable en cliente y privilegios mínimos. No copiar secretos a documentación ni logs.
- 3D y plano comparten medidas; carga diferida, controles móviles y fallback accesible.
- No crear recursos pagos ni modificar protecciones de cuentas. Nuevo Supabase remoto autorizado en CLC únicamente a $0.
- Probar lógica pura, contratos de API, transiciones y aislamiento; ejecutar tipo/build y E2E relevantes. Inspeccionar capturas móviles y escritorio; guardar evidencia veraz.
- Trabajar por módulos y registrar progreso. Los agentes pueden colaborar en tareas acotadas con archivos asignados y contratos comunes; no sobrescribir trabajo concurrente.
- Antes de publicar: verificar origen de recursos, revisar secretos, README/env/CI y comprobar la URL pública. Mantener pendientes explícitos.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
