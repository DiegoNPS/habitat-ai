export interface MortgageInput {
  priceUf: number;
  ufValue: number;
  downPaymentPercent: number;
  annualRatePercent: number;
  years: number;
  commonExpensesClp?: number;
  insuranceClp?: number;
  otherMonthlyCostsClp?: number;
  monthlyRentClp?: number;
}

export interface MortgageResult {
  priceClp: number;
  downPaymentClp: number;
  principalClp: number;
  monthlyRate: number;
  months: number;
  monthlyPaymentClp: number;
  monthlyTotalClp: number;
  totalInterestClp: number;
  grossYieldPercent: number | null;
  monthlyCosts: {
    mortgage: number;
    commonExpenses: number;
    insurance: number;
    other: number;
  };
}

function bounded(
  name: string,
  value: number,
  min: number,
  max: number,
): number {
  if (!Number.isFinite(value) || value < min || value > max)
    throw new RangeError(`${name}: valor fuera de rango`);
  return value;
}

/** French amortization; the editable annual rate is effective, not nominal. */
export function calculateMortgage(input: MortgageInput): MortgageResult {
  const priceUf = bounded("Precio UF", input.priceUf, 1, 1_000_000);
  const ufValue = bounded("Valor UF", input.ufValue, 1, 1_000_000);
  const downPercent = bounded("Pie %", input.downPaymentPercent, 0, 100);
  const rate = bounded("Tasa anual %", input.annualRatePercent, 0, 100);
  const years = bounded("Plazo", input.years, 1, 40);
  if (!Number.isInteger(years))
    throw new RangeError("El plazo debe ser un número entero de años");
  const commonExpenses = bounded(
    "Gastos comunes",
    input.commonExpensesClp ?? 0,
    0,
    100_000_000,
  );
  const insurance = bounded("Seguros", input.insuranceClp ?? 0, 0, 100_000_000);
  const other = bounded(
    "Otros costos",
    input.otherMonthlyCostsClp ?? 0,
    0,
    100_000_000,
  );
  const rent =
    input.monthlyRentClp === undefined
      ? null
      : bounded("Arriendo", input.monthlyRentClp, 0, 100_000_000);
  const priceClp = priceUf * ufValue;
  const downPaymentClp = (priceClp * downPercent) / 100;
  const principalClp = priceClp - downPaymentClp;
  const months = years * 12;
  const monthlyRate = Math.expm1(Math.log1p(rate / 100) / 12);
  const monthlyPaymentClp =
    principalClp === 0
      ? 0
      : monthlyRate === 0
        ? principalClp / months
        : (principalClp * monthlyRate) /
          -Math.expm1(-months * Math.log1p(monthlyRate));
  return {
    priceClp,
    downPaymentClp,
    principalClp,
    monthlyRate,
    months,
    monthlyPaymentClp,
    monthlyTotalClp: monthlyPaymentClp + commonExpenses + insurance + other,
    totalInterestClp:
      monthlyRate === 0
        ? 0
        : Math.max(0, monthlyPaymentClp * months - principalClp),
    grossYieldPercent: rent === null ? null : ((rent * 12) / priceClp) * 100,
    monthlyCosts: {
      mortgage: monthlyPaymentClp,
      commonExpenses,
      insurance,
      other,
    },
  };
}
