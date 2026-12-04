# Progreso

## 2026-12-03 - Inicio

- Workspace inspeccionado; aplicación nueva en habitat-ai, sin modificar proyectos existentes.
- Plan, modelo ER, arquitectura, contrato visual y aceptación de ocho fases escritos antes del código funcional.
- Revisión PM/Arquitectura/Desarrollo/QA: priorizar recorrido de comprador, reglas explícitas de datos, transacciones/RLS, 3D propio y estados de error.
- Decisión: costos mensuales separan dividendo, gastos comunes, seguros y otros. Solicitudes demo persistidas solo en navegador hasta configurar backend dedicado.
- Supabase: usuario autorizó un proyecto independiente en CLC únicamente si costo $0. La plataforma rechazó la creación por cuota gratuita completa; no se aceptó un plan pago ni se pausaron otros proyectos.

## 2026-12-03 - MVP publicado y verificado

- Fase1: arquitectura, ER, identidad y contratos implementados; plan original conservado y diferencias registradas en docs/DECISIONS.md.
- Fase2: catálogo de21 propiedades, filtros, fichas y favoritos persistentes en demo; adaptadores de cuenta preparados.
- Fase3: MapLibre con marcadores agrupados y snapshotOSM174puntos trazables, distancias Haversine y cobertura incompleta explícita. Worker local desde dependencia fijada.
- Fase4: GLB propio navegable, habitaciones/plano/hotspots, colisiones y alternativa sinWebGL. Primer inmueble70m²útiles/79m²totales alineado conmodelo.
- Fase5: intérprete local de preferencias y respuestas apoyadas en ficha; adaptador generativo opcional implementado y probado con mocks. IA de proveedor no activada.
- Fase6: comparación hasta3, analíticas de muestra con tablas y simulador de amortización con supuestos editables. Sin historia de mercado inventada.
- Fase7: solicitudes y transiciones, inventario y laboratorio local; rutas admin verificadas en servidor y RLS. Activación conectada bloqueada por cuota gratuita; no hay Auth/Storage remotos ni cuenta real de reclutador.
- Fase8: lint/tipos/build aprobados,42pruebasVitest y suiteSQL aislada;14/14E2E aprobadas contra producción. Capturas móviles/escritorio, revisiónECC y caso de estudio en docs.
- Publicado: https://habitat-ai-diegonps.vercel.app y https://github.com/DiegoNPS/habitat-ai . Portafolio actualizado a cinco proyectos y verificado públicamente.
- Detalle de validación y límites: docs/RELEASE.md. Siguiente dependencia: proyectoSupabase dedicado gratuito disponible; luego aplicar migración/semilla y comprobar Auth, Storage y permisos porHTTP antes de declararlos operativos.
