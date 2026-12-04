"use client";

import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PROPERTIES } from "@/lib/data";
import { COMMUNES, type Property } from "@/lib/types";

const GREEN = "#263b32";
const COPPER = "#985534";
const GRID = "#dedbd2";
const format = new Intl.NumberFormat("es-CL", { maximumFractionDigits: 0 });
const tooltipValue = (value: unknown) =>
  typeof value === "number" ? format.format(value) : String(value ?? "");
const axisStyle = { fontSize: 11, fill: "#535b55" };

export function CatalogAnalytics({
  properties = PROPERTIES,
}: {
  properties?: readonly Property[];
}) {
  const { communes, bedrooms, points } = useMemo(
    () => ({
      communes: COMMUNES.flatMap((commune) => {
        const sample = properties.filter(
          (property) => property.commune === commune,
        );
        if (!sample.length) return [];
        return [
          {
            commune,
            count: sample.length,
            meanUf:
              sample.reduce((sum, property) => sum + property.priceUf, 0) /
              sample.length,
          },
        ];
      }),
      bedrooms: [...new Set(properties.map((property) => property.bedrooms))]
        .sort((a, b) => a - b)
        .map((count) => ({
          label: `${count} dorm.`,
          count: properties.filter((property) => property.bedrooms === count)
            .length,
        })),
      points: properties.map((property) => ({
        area: property.usableM2,
        price: property.priceUf,
        name: `${property.title} · ${property.commune}`,
      })),
    }),
    [properties],
  );

  if (!properties.length)
    return (
      <section className="chart-panel" aria-label="Analíticas del catálogo">
        <h2>Sin datos para analizar.</h2>
        <p>
          Amplía la selección para consultar las distribuciones del catálogo.
        </p>
      </section>
    );

  return (
    <section aria-labelledby="catalog-analytics-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow">LECTURA DEL CATÁLOGO / DATOS FICTICIOS</p>
          <h2 id="catalog-analytics-title">La muestra, en perspectiva.</h2>
          <p>
            {properties.length} departamentos sintéticos. Estas cifras describen
            esta selección; no representan el mercado inmobiliario.
          </p>
        </div>
      </div>
      <div className="analytics-grid">
        <article className="chart-panel" aria-labelledby="mean-price-title">
          <h3 id="mean-price-title">Precio medio por comuna</h3>
          <p>
            Media aritmética del precio declarado en UF. Cada comuna muestra su
            tamaño de muestra (n).
          </p>
          <div
            style={{ height: 320, width: "100%", minWidth: 0 }}
            role="img"
            aria-label={`Precios medios en UF para ${communes.length} comunas. Datos completos en la tabla siguiente.`}
          >
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart
                data={communes}
                layout="vertical"
                margin={{ top: 8, right: 24, left: 0, bottom: 10 }}
              >
                <CartesianGrid stroke={GRID} horizontal={false} />
                <XAxis
                  type="number"
                  tick={axisStyle}
                  tickFormatter={(value) => format.format(value)}
                  unit=" UF"
                />
                <YAxis
                  type="category"
                  dataKey="commune"
                  width={108}
                  tick={axisStyle}
                />
                <Tooltip formatter={tooltipValue} />
                <Bar
                  dataKey="meanUf"
                  name="Precio medio (UF)"
                  fill={GREEN}
                  radius={[0, 3, 3, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div style={{ overflowX: "auto" }}>
            <table>
              <caption>Precio medio y tamaño de muestra por comuna</caption>
              <thead>
                <tr>
                  <th scope="col">Comuna</th>
                  <th scope="col">Media UF</th>
                  <th scope="col">n</th>
                </tr>
              </thead>
              <tbody>
                {communes.map((row) => (
                  <tr key={row.commune}>
                    <th scope="row">{row.commune}</th>
                    <td>{format.format(row.meanUf)}</td>
                    <td>{row.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
        <article className="chart-panel" aria-labelledby="scatter-price-title">
          <h3 id="scatter-price-title">Superficie útil y precio</h3>
          <p>
            Cada punto representa un departamento: superficie útil en m² y
            precio en UF. No se calcula una tendencia ni plusvalía.
          </p>
          <div
            style={{ height: 320, width: "100%", minWidth: 0 }}
            role="img"
            aria-label={`Dispersión de ${points.length} departamentos por superficie y precio. Rangos y datos disponibles debajo.`}
          >
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <ScatterChart
                margin={{ top: 16, right: 20, left: 8, bottom: 15 }}
              >
                <CartesianGrid stroke={GRID} strokeDasharray="3 3" />
                <XAxis
                  type="number"
                  dataKey="area"
                  name="Superficie útil"
                  unit=" m²"
                  tick={axisStyle}
                />
                <YAxis
                  type="number"
                  dataKey="price"
                  name="Precio"
                  unit=" UF"
                  tick={axisStyle}
                  width={70}
                  tickFormatter={(value) => format.format(value)}
                />
                <Tooltip
                  formatter={tooltipValue}
                  cursor={{ strokeDasharray: "3 3" }}
                />
                <Scatter
                  data={points}
                  name="Departamentos ficticios"
                  fill={COPPER}
                  fillOpacity={0.8}
                />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
          <p>
            {Math.min(...points.map((point) => point.area))}–
            {Math.max(...points.map((point) => point.area))} m² útiles ·{" "}
            {format.format(Math.min(...points.map((point) => point.price)))}–
            {format.format(Math.max(...points.map((point) => point.price)))} UF.
          </p>
          <details>
            <summary>Consultar datos de la dispersión</summary>
            <div style={{ overflowX: "auto" }}>
              <table>
                <caption>Superficies y precios de la selección</caption>
                <thead>
                  <tr>
                    <th scope="col">Departamento</th>
                    <th scope="col">m² útiles</th>
                    <th scope="col">UF</th>
                  </tr>
                </thead>
                <tbody>
                  {points.map((point, index) => (
                    <tr key={properties[index].id}>
                      <th scope="row">{point.name}</th>
                      <td>{point.area}</td>
                      <td>{format.format(point.price)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </article>
        <article className="chart-panel" aria-labelledby="bedrooms-count-title">
          <h3 id="bedrooms-count-title">Distribución de dormitorios</h3>
          <p>
            Conteo de departamentos por número de dormitorios; incluye todos los
            estados de la selección recibida.
          </p>
          <div
            style={{ height: 260, width: "100%", minWidth: 0 }}
            role="img"
            aria-label={bedrooms
              .map((row) => `${row.label}: ${row.count} departamentos`)
              .join("; ")}
          >
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart
                data={bedrooms}
                margin={{ top: 12, right: 20, left: 0, bottom: 10 }}
              >
                <CartesianGrid stroke={GRID} vertical={false} />
                <XAxis dataKey="label" tick={axisStyle} />
                <YAxis allowDecimals={false} tick={axisStyle} width={30} />
                <Tooltip formatter={tooltipValue} />
                <Bar
                  dataKey="count"
                  name="Departamentos"
                  fill={COPPER}
                  radius={[3, 3, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p>
            {bedrooms
              .map(
                (row) =>
                  `${row.label}: ${row.count} (${format.format((row.count / properties.length) * 100)} %)`,
              )
              .join(" · ")}
          </p>
        </article>
      </div>
      <p className="small-muted">
        Método: un registro por departamento de la selección recibida; precios
        sin ponderar por superficie y sin ajuste por estado. n = número de
        registros. Las diferencias responden al diseño de datos sintéticos. No
        hay serie histórica, tasación ni estimación de rentabilidad en estos
        gráficos.
      </p>
    </section>
  );
}
