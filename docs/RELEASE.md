# Verificación de la demo pública

Fecha: 3 de diciembre de 2026. [Demo](https://habitat-ai-diegonps.vercel.app) · [Código](https://github.com/DiegoNPS/habitat-ai) · [Portafolio](https://diegonps-portfolio.vercel.app).

- Build de producción y TypeScript: aprobados. Webpack usado localmente por bloqueo de sockets de Turbopack en el entorno Windows restringido.
- ESLint: aprobado, sin advertencias. Versiones fijadas y lockfile; worker MapLibre generado desde la dependencia instalada, con licencia conservada.
- Vitest: 42 pruebas aprobadas (dominio, geometría, API y seguridad).
- PostgreSQL18 aislado en puerto55441: suite SQL/RLS aprobada; usuarios separados, rol privado, transiciones, auditoría y políticas Storage. No se tocaron bases ajenas.
- Playwright: **14 de 14 aprobadas contra la URL pública** en un único runner. Búsqueda y criterios no soportados, filtros/vacío, favoritos, límite de comparación, persistencia, solicitudes, inventario demo, costo financiero, estados parciales/error, mapa y recorrido real.
- Recorrido: GLB200, caminar cambia posición, girar cambia yaw, selección de habitación y plano cambian ubicación. Sin WebGL mantiene plano accesible. Capturas `docs/evidence/tour-*.png`.
- Mapa: popup, agrupación por comuna y fuenteOSM; worker y licencia devuelven200 desde el dominio público. No se presentan rutas ni tiempos de viaje.
- Catálogo: capturas públicas a1440x1000,390x844,320x812; sin desbordamiento. Foco de salto, etiquetas y Escape del diálogo comprobados.
- Portafolio: los cinco casos, filtros e índice pasan en producción; sin estrellas superpuestas en los tres tamaños. Evidencia adicional en el workspace padre `evidence/portfolio-habitat-checks.json`.

La ejecución local inicial encontró el rechazo de origen loopback, un enlace OSM roto, discordancia de superficies y popups cerrados por propagación del clic. Se corrigieron. Los ensayos durante HMR tuvieron carreras de hidratación; la suite completa se repitió sobre producción y pasó sin reintentos.

## Dependencias aún pendientes

No pudo crearse Supabase Habitat a costo$0 porque se alcanzó la cuota de dos proyectos gratuitos. Auth y Storage HTTP remotos, cuentas persistentes de reclutador y administración conectada no se marcan como terminados. La demo se explora sin cuenta y sus cambios son locales. Migración, semilla, adaptadores y políticas quedan preparados; no equivalen a un backend remoto activo.

La búsqueda pública usa reglas locales explícitas. El adaptador AI SDK opcional tiene pruebas simuladas, sin llamadas reales ni gasto de proveedor. Antes de activarlo requiere clave y límites distribuidos. No hay precios históricos, panorama360ni métricas comerciales inventadas.
