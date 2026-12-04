"use client";
import { useState } from "react";
import { calculateMortgage, type MortgageInput } from "@/lib/finance";
import { UF_REFERENCE } from "@/lib/data";
import type { Property } from "@/lib/types";
import { money, number } from "./property-card";
import { ArrowUpRight, Info } from "lucide-react";
export function MortgageCalculator({ property: p }: { property: Property }) {
  const [values, setValues] = useState({
    priceUf: String(p.priceUf),
    ufValue: String(UF_REFERENCE.value),
    downPaymentPercent: "20",
    annualRatePercent: "4.5",
    years: "25",
    commonExpensesClp: String(p.commonExpensesClp),
    insuranceClp: "25000",
    otherMonthlyCostsClp: "0",
    monthlyRentClp: String(p.suggestedRentClp ?? 0),
  });
  let result: ReturnType<typeof calculateMortgage> | null = null,
    error = "";
  try {
    const input = Object.fromEntries(
      Object.entries(values).map(([k, v]) => [
        k,
        v.trim() === "" ? NaN : Number(v),
      ]),
    ) as unknown as MortgageInput;
    result = calculateMortgage(input);
  } catch (e) {
    error =
      e instanceof Error ? e.message : "Revisa los valores del simulador.";
  }
  const fields: [
    keyof typeof values,
    string,
    string,
    number,
    number,
    number,
  ][] = [
    ["priceUf", "Precio de compra", "UF", 1, 1000000, 1],
    ["ufValue", "Valor UF ilustrativo", "CLP", 1, 1000000, 1],
    ["downPaymentPercent", "Pie inicial", "%", 0, 100, 1],
    ["annualRatePercent", "Tasa anual efectiva", "%", 0, 100, 0.1],
    ["years", "Plazo del crédito", "años", 1, 40, 1],
    ["commonExpensesClp", "Gastos comunes", "CLP", 0, 100000000, 1000],
    ["insuranceClp", "Seguros estimados", "CLP", 0, 100000000, 1000],
    [
      "otherMonthlyCostsClp",
      "Otros costos mensuales",
      "CLP",
      0,
      100000000,
      1000,
    ],
    ["monthlyRentClp", "Arriendo mensual supuesto", "CLP", 0, 100000000, 1000],
  ];
  return (
    <div className="mortgage-calculator">
      <div className="section-heading">
        <div>
          <p className="eyebrow">PON LOS NÚMEROS SOBRE LA MESA</p>
          <h2>Tu compra, en perspectiva.</h2>
          <p>Ajusta los supuestos y conoce el costo mensual estimado.</p>
        </div>
        <span className="outline-label">Simulación ilustrativa</span>
      </div>
      <div className="calculator-layout">
        <div>
          <div className="calculator-fields">
            {fields.map(([name, label, unit, min, max, step]) => (
              <label key={name}>
                {label}
                <span className="input-unit">
                  <input
                    type="number"
                    name={name}
                    min={min}
                    max={max}
                    step={step}
                    value={values[name]}
                    onChange={(e) =>
                      setValues((v) => ({ ...v, [name]: e.target.value }))
                    }
                  />
                  <span>{unit}</span>
                </span>
              </label>
            ))}
          </div>
          <p className="small-muted uf-caption">
            UF inicial de $40.000: supuesto de demostración, no valor vigente.
            El arriendo es un escenario editable, no una oferta.
          </p>
        </div>
        <div className="calculator-result" aria-live="polite">
          {error ? (
            <div className="inline-error" role="alert">
              {error}
            </div>
          ) : (
            result && (
              <>
                <p>Costo mensual estimado</p>
                <strong className="monthly-total" data-testid="monthly-total">
                  {money(result.monthlyTotalClp)}
                </strong>
                <span className="result-uf">
                  {number(result.monthlyTotalClp / Number(values.ufValue), 2)}{" "}
                  UF por mes, al valor ingresado
                </span>
                <dl>
                  <div>
                    <dt>Dividendo estimado</dt>
                    <dd data-testid="monthly-mortgage">
                      {money(result.monthlyPaymentClp)}
                    </dd>
                  </div>
                  <div>
                    <dt>Gastos comunes</dt>
                    <dd>{money(result.monthlyCosts.commonExpenses)}</dd>
                  </div>
                  <div>
                    <dt>Seguros</dt>
                    <dd>{money(result.monthlyCosts.insurance)}</dd>
                  </div>
                  <div>
                    <dt>Otros costos</dt>
                    <dd>{money(result.monthlyCosts.other)}</dd>
                  </div>
                  <div className="result-separator">
                    <dt>Pie inicial</dt>
                    <dd>{money(result.downPaymentClp)}</dd>
                  </div>
                  <div>
                    <dt>Monto del crédito</dt>
                    <dd>{money(result.principalClp)}</dd>
                  </div>
                  <div>
                    <dt>Intereses totales estimados</dt>
                    <dd>{money(result.totalInterestClp)}</dd>
                  </div>
                  <div>
                    <dt>Rentabilidad bruta supuesta</dt>
                    <dd>
                      {result.grossYieldPercent == null
                        ? "Sin arriendo"
                        : number(result.grossYieldPercent, 2) + "% anual"}
                    </dd>
                  </div>
                </dl>
              </>
            )
          )}
        </div>
      </div>
      <details className="formula-details">
        <summary>
          <Info size={16} />
          Fórmulas y supuestos del cálculo
        </summary>
        <div>
          <p>
            <strong>Amortización francesa:</strong> cuota = P × r / (1 − (1 + r)
            <sup>−n</sup>), donde P es el principal, n el número de meses y r =
            (1 + tasa anual efectiva)<sup>1/12</sup> − 1. A tasa cero, cuota = P
            / n.
          </p>
          <p>
            <strong>Costo mensual:</strong> dividendo + gastos comunes + seguros
            + otros costos. <strong>Rentabilidad bruta:</strong> arriendo
            mensual × 12 / precio de compra × 100; no descuenta vacancia,
            mantención, impuestos ni gastos de adquisición.
          </p>
          <p>
            El valor futuro de la UF puede variar. No se incluyen
            automáticamente impuestos, notaría, tasación ni estudio de títulos.
            No es una cotización bancaria, tasación ni aprobación de crédito.
          </p>
          <a
            href="https://www.cmfchile.cl/educa/621/w3-article-27374.html"
            target="_blank"
            rel="noreferrer"
          >
            Contexto sobre costos hipotecarios - CMF Educa{" "}
            <ArrowUpRight size={13} />
          </a>
        </div>
      </details>
    </div>
  );
}
