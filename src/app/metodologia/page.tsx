import Link from "next/link";
export default function Page() {
  return (
    <div className="page-wrap content-page">
      <header className="page-heading">
        <p className="eyebrow">INFORMACIÓN CON RESPALDO / HABITAT</p>
        <h1>
          Lo que ves.
          <br />
          Lo que <em>significa.</em>
        </h1>
        <p>
          Un prototipo funcional para explorar una decisión inmobiliaria.
          Fuentes, supuestos y límites visibles desde el comienzo.
        </p>
      </header>
      <div className="method-grid">
        <section>
          <h2>Un proyecto independiente</h2>
          <p>
            Habitat AI es un producto de portafolio de Diego Peña. Explora
            problemas de búsqueda, evaluación y seguimiento inmobiliario; no
            pertenece ni está afiliado a Macal. No ofrece propiedades,
            financiamiento, tasaciones ni visitas reales.
          </p>
          <p>
            El catálogo tiene 21 departamentos ficticios en siete comunas de
            Santiago. Precio, dirección, estado, dimensiones, atributos, gastos
            y arriendos son escenarios sintéticos, no antecedentes comerciales.
          </p>
        </section>
        <section>
          <h2>Fotografías y modelo 3D</h2>
          <p>
            Fotografías referenciales de Unsplash, sin correspondencia con las
            ubicaciones ni el modelo 3D. Se usan bajo su{" "}
            <a
              href="https://unsplash.com/license"
              target="_blank"
              rel="noreferrer"
            >
              licencia
            </a>
            .
          </p>
          <p>
            El departamento navegable es un modelo GLB original de demostración.
            Incluye plano, habitaciones, controles y puntos informativos. No es
            un escaneo ni una reconstrucción certificada de una propiedad. No se
            ofrece un panorama 360° sin recursos panorámicos reales.
          </p>
        </section>
        <section>
          <h2>Entorno y distancias</h2>
          <p>
            La muestra descargada de{" "}
            <a
              href="https://www.openstreetmap.org/copyright"
              target="_blank"
              rel="noreferrer"
            >
              OpenStreetMap, © sus colaboradores
            </a>
            , contiene 174 puntos: 86 de Metro, 85 supermercados y tres parques.
            No hay cobertura de colegios ni hospitales en este snapshot; no
            equivale a ausencia en el barrio.
          </p>
          <p>
            Distancias Haversine en línea recta desde coordenadas ficticias. No
            son rutas ni tiempos de traslado. Los puntos provienen de OSM y no
            se verificaron en terreno. Los mapas requieren conexión a los
            servicios de teselas de OSM.
          </p>
        </section>
        <section>
          <h2>UF y financiamiento</h2>
          <p>
            UF inicial ilustrativa de $40.000 CLP y tasa anual efectiva inicial
            de 4,5%, editables. No se consultan como indicadores vigentes.
            Amortización francesa, convirtiendo la tasa anual efectiva a
            mensual; a tasa cero se divide el principal por los meses.
          </p>
          <p>
            El total mensual suma dividendo, gastos comunes, seguros y otros
            costos. La rentabilidad bruta usa arriendo supuesto × 12 / precio;
            omite vacancia e impuestos. Los gastos de adquisición no se incluyen
            automáticamente.{" "}
            <a
              href="https://www.cmfchile.cl/educa/621/w3-article-27374.html"
              target="_blank"
              rel="noreferrer"
            >
              Contexto de CMF Educa
            </a>
            .
          </p>
        </section>
        <section>
          <h2>Búsqueda y respuestas</h2>
          <p>
            Por defecto, la búsqueda traduce lenguaje natural a filtros con
            reglas locales. Expone criterios aplicados y lo que no pudo
            entender. Las respuestas sobre una ficha salen de sus atributos, con
            incertidumbre explícita.
          </p>
          <p>
            Hay un adaptador opcional de IA generativa con salida validada por
            Zod, activado solo al configurar proveedor y modelo. La demo sin
            claves no presenta ese servicio como conectado.
          </p>
        </section>
        <section>
          <h2>Persistencia y permisos</h2>
          <p>
            El modo demo guarda favoritos, comparación, solicitudes y ediciones
            de laboratorio solo en este navegador. El laboratorio modifica
            exclusivamente ese escenario local. No crea usuarios, reservas ni
            correos reales.
          </p>
          <p>
            La integración Supabase contempla Auth, tablas, políticas por
            usuario y administración verificada en servidor. La cuota de
            proyectos gratuitos impidió crear el backend remoto independiente;
            su migración y pruebas de RLS se verificaron en PostgreSQL local
            aislado. Auth y Storage remotos quedan pendientes de conexión y
            comprobación.
          </p>
          <Link className="text-button" href="/admin">
            Explorar el laboratorio comercial ↗
          </Link>
        </section>
      </div>
    </div>
  );
}
