/** SAT catalogs for the receiver of an invoice. Values start with a letter because Selection requires it; `satKey` returns the SAT's. */
export const fiscalRegimes = [
  { value: "r601", label: "601 · General de Ley Personas Morales" },
  { value: "r603", label: "603 · Personas Morales con Fines no Lucrativos" },
  { value: "r605", label: "605 · Sueldos y Salarios" },
  { value: "r606", label: "606 · Arrendamiento" },
  { value: "r607", label: "607 · Enajenación o Adquisición de Bienes" },
  { value: "r608", label: "608 · Demás ingresos" },
  { value: "r610", label: "610 · Residentes en el Extranjero" },
  { value: "r611", label: "611 · Ingresos por Dividendos" },
  { value: "r612", label: "612 · Actividades Empresariales y Profesionales" },
  { value: "r614", label: "614 · Ingresos por intereses" },
  { value: "r615", label: "615 · Ingresos por obtención de premios" },
  { value: "r616", label: "616 · Sin obligaciones fiscales" },
  { value: "r620", label: "620 · Sociedades Cooperativas de Producción" },
  { value: "r621", label: "621 · Incorporación Fiscal" },
  { value: "r622", label: "622 · Actividades Agrícolas, Ganaderas, Silvícolas y Pesqueras" },
  { value: "r623", label: "623 · Opcional para Grupos de Sociedades" },
  { value: "r624", label: "624 · Coordinados" },
  { value: "r625", label: "625 · Plataformas Tecnológicas" },
  { value: "r626", label: "626 · Régimen Simplificado de Confianza" },
] as const;

export const cfdiUses = [
  { value: "G01", label: "G01 · Adquisición de mercancías" },
  { value: "G02", label: "G02 · Devoluciones, descuentos o bonificaciones" },
  { value: "G03", label: "G03 · Gastos en general" },
  { value: "I01", label: "I01 · Construcciones" },
  { value: "I02", label: "I02 · Mobiliario y equipo de oficina" },
  { value: "I03", label: "I03 · Equipo de transporte" },
  { value: "I04", label: "I04 · Equipo de cómputo" },
  { value: "I05", label: "I05 · Dados, troqueles, moldes y herramental" },
  { value: "I06", label: "I06 · Comunicaciones telefónicas" },
  { value: "I07", label: "I07 · Comunicaciones satelitales" },
  { value: "I08", label: "I08 · Otra maquinaria y equipo" },
  { value: "D01", label: "D01 · Honorarios médicos, dentales y hospitalarios" },
  { value: "D02", label: "D02 · Gastos médicos por incapacidad" },
  { value: "D03", label: "D03 · Gastos funerales" },
  { value: "D04", label: "D04 · Donativos" },
  { value: "D05", label: "D05 · Intereses de créditos hipotecarios" },
  { value: "D06", label: "D06 · Aportaciones voluntarias al SAR" },
  { value: "D07", label: "D07 · Primas de seguros de gastos médicos" },
  { value: "D08", label: "D08 · Transportación escolar" },
  { value: "D09", label: "D09 · Depósitos para el ahorro y pensiones" },
  { value: "D10", label: "D10 · Servicios educativos (colegiaturas)" },
  { value: "S01", label: "S01 · Sin efectos fiscales" },
] as const;

const companyRegimes = ["601", "603", "620", "622", "623", "624"];
const personRegimes = ["605", "606", "607", "608", "611", "612", "614", "615", "616", "621", "625"];
/** A company's RFC has 12 characters and a person's 13. Null when the regime fits (610 and 626 fit both) or is unknown. */
export function regimeMismatch(rfc: string, regime: string): string | null {
  if (rfc.length === 13 && companyRegimes.includes(regime)) return `el ${regime} es de persona moral y el RFC ${rfc} es de persona física`;
  if (rfc.length === 12 && personRegimes.includes(regime)) return `el ${regime} es de persona física y el RFC ${rfc} es de persona moral`;
  return null;
}

/** `r601` → `601`; keys that already are the SAT's stay the same. */
export const satKey = (value: string) => value.replace(/^[a-z]/, "");
