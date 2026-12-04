# Habitat AI: explorar una compra con datos y supuestos visibles

Proyecto independiente de portafolio, documentado el 3 de diciembre de 2026. [Aplicación pública](https://habitat-ai-diegonps.vercel.app) · [Repositorio](https://github.com/DiegoNPS/habitat-ai) · [Plan previo a implementación](../PROJECT_PLAN.md) · [Decisiones técnicas](DECISIONS.md).

## Problema y alcance comercial

La hipótesis de producto es que un comprador inicial necesita conectar preferencias, distribución del espacio, entorno y costo mensual antes de solicitar información. Una tarjeta con precio y fotografías deja parte de esa decisión sin explicar. Habitat reúne esas preguntas en un recorrido: buscar, revisar una ficha, explorar un modelo 3D, comparar costos y registrar una solicitud de demostración.

El público propuesto son compradores de primera vivienda en Santiago. Una operación inmobiliaria podría utilizar un recorrido semejante para recibir consultas asociadas a una propiedad y revisar su estado. Aquí esa utilidad es una hipótesis: no se entrevistó a compradores, no se incorporaron vendedores, no se midió conversión ni se atribuyen mejoras de ventas al producto. No hay ofertas comerciales ni afiliación con Macal u otra inmobiliaria.

El entregable es una aplicación navegable y un backend preparado y probado localmente. La demo pública funciona sin cuenta ni credenciales, con datos ficticios y persistencia del navegador. Registrar una solicitud no envía correos, reserva horas ni confirma visitas reales.

## Recorrido implementado

El catálogo combina comuna, presupuesto, dormitorios y características. La búsqueda en español produce filtros visibles y declara criterios pendientes; por ejemplo, puede reconocer dos dormitorios y un presupuesto de 4.500 UF, mientras informa que una vista al mar no está soportada. El usuario puede retirar filtros y recuperar un resultado vacío.

Cada ficha muestra superficies, gastos supuestos, características y entorno. Un único departamento incluye un GLB original navegable con plano vinculado: 70 m² interiores y 9 m² adicionales de terraza. El resto no anuncia un recorrido inexistente. Favoritos y comparación de hasta tres inmuebles conservan la selección en el navegador. El simulador permite cambiar UF, tasa, pie, plazo y costos mensuales. Las solicitudes tienen un seguimiento de demostración y el laboratorio comercial modifica únicamente el sandbox local.

## Arquitectura y datos

El [plan](../PROJECT_PLAN.md#3-arquitectura) define un monolito modular en Next.js 16 y TypeScript estricto. `src/lib` concentra funciones puras de búsqueda, geografía y finanzas; los componentes presentan resultados; `src/server` y las rutas HTTP validan entradas, identidad y autorización. Supabase es un adaptador opcional, separado del estado local de la demo. El [ER implementado y los cambios respecto al plan](DECISIONS.md#modelo-relacional-implementado) evitan presentar como existentes entidades que solo se propusieron inicialmente.

El catálogo contiene 21 departamentos sintéticos, tres por comuna, con UUID y slugs estables. Ubicaciones, precios, superficies y políticas de mascotas son datos de demostración. Las fotografías son referenciales y no corresponden a esas propiedades. La UF base es ilustrativa: $40.000, fechada el 3 de diciembre de 2026, editable en el simulador.

El entorno usa un snapshot trazable de OpenStreetMap: 174 puntos normalizados con ID, URL, coordenadas, fecha y licencia. Incluye entradas de Metro, supermercados y parques; no garantiza cobertura completa ni estaciones únicas. `verified` indica procedencia OSM consultada, sin inspección en terreno. La distancia se calcula por Haversine desde coordenadas ficticias al punto más cercano de la muestra; no constituye una ruta ni un tiempo de viaje. La [documentación del entorno](ENVIRONMENT.md) conserva estos límites y el proceso de reproducción.

Las analíticas describen la muestra: media de precio por comuna con n visible, dispersión de superficie frente a UF y conteo por dormitorios. No se extrapolan al mercado ni se presenta un historial de plusvalía. El dividendo usa amortización francesa y convierte una tasa anual efectiva a mensual. La rentabilidad bruta, cuando existe arriendo supuesto, es arriendo mensual × 12 / precio; no descuenta vacancia, mantención, impuestos u otros costos no aportados.

## Validación realizada

| Evidencia | Resultado y alcance |
|---|---|
| [Dominio](../tests/unit/domain.test.ts) | 20 pruebas aprobadas: integridad del catálogo, interpretación, negaciones/contradicciones, amortización contrastada contra saldo, tasa cero, pie total, inválidos y distancias. |
| [Recorrido comprador](../tests/e2e/buyer.spec.ts) | Cinco escenarios verificados localmente con Chromium. Cuatro pasaron en una ejecución; NLP pasó en una ejecución posterior a corregir la validación de origen HTTP. Incluyen persistencia tras recargar. |
| HTTP y autorización | La [revisión de seguridad](SECURITY.md) registra 15 pruebas de rutas/seguridad aprobadas, con mocks donde corresponde; no equivalen a una sesión Supabase remota. |
| PostgreSQL aislado | La misma revisión registra pruebas SQL reales de RLS, separación de usuarios, roles, transiciones y políticas Storage sobre un harness local. |
| TypeScript | Comprobación estricta aprobada después de integrar analíticas y pruebas de comprador. |
| Evidencia visual | Capturas del [catálogo de escritorio](evidence/catalog-1440x1000.png), [móvil 390](evidence/catalog-390x844.png), [móvil 320](evidence/catalog-320x812.png) y [recorrido](evidence/tour-desktop.png). Una captura no sustituye una prueba funcional. |

Las pruebas encontraron un rechazo de origen en la búsqueda desde loopback y una discrepancia inicial entre las superficies del catálogo y el modelo. Se corrigieron y se repitieron las comprobaciones afectadas. La comparación confirmó el límite de tres y su persistencia; la visita confirmó expresamente que el registro local no era una agenda real. Las ejecuciones paralelas de Playwright se separaron por carpeta de resultados para evitar colisiones de evidencia.

El repositorio incluye comandos y workflow de CI para repetir lint, tipos, pruebas y build. La existencia del workflow no demuestra por sí sola un pipeline remoto aprobado. Las comprobaciones descritas aquí son locales; no se presentan como una auditoría independiente ni como pruebas de carga.

## Límites y siguiente entrega

La cuota gratuita impidió crear el proyecto Supabase dedicado. Auth y Storage HTTP remotos siguen pendientes; ninguna base de otro proyecto se utilizó para suplirlo. PostgreSQL local prueba contratos y políticas, sin sustituir esos servicios. PostGIS no está instalado y no se afirma que haya consultas o índices geográficos activos.

La demo no requiere un proveedor generativo. AI SDK admite un adaptador opcional con esquema Zod, presupuesto por proceso y fallback a reglas; no se realizaron llamadas reales al proveedor para validar este caso. Activarlo públicamente requiere cuotas de gasto y límites distribuidos. El 3D representa una escena ilustrativa, no un levantamiento arquitectónico; existe plano alternativo cuando WebGL falla y no hay panorama 360 publicado.

La próxima entrega conectada exige un Supabase Habitat dedicado, aplicar migraciones y semilla, comprobar registro/login/expiración reales, subir recursos como administrador y probar aislamiento y publicación a través de HTTP. La siguiente validación de producto debería observar a compradores usando búsqueda, comparación y simulador antes de decidir qué información adicional merece incorporarse.
