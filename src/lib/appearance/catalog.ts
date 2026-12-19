export const appearances = [
  { id: "litera", name: "Litera", description: "Superficies limpias, azul vivo y botones redondeados.", light: "corporate", dark: "dark", reference: "https://bootswatch.com/litera/" },
  { id: "spacelab", name: "Spacelab", description: "Azul acero, grises suaves, bordes rectos y degradados discretos.", light: "spacelab", dark: "spacelab-dark", reference: "https://bootswatch.com/spacelab/" },
  { id: "versa", name: "Versa", description: "Blancos y grises neutros, acentos monocromáticos y superficies sin degradados.", light: "versa", dark: "versa-dark", reference: "https://bootswatch.com/versa/" },
  { id: "darkly", name: "Darkly", description: "Grises carbón, azul y acentos verde turquesa. Disponible únicamente en modo oscuro.", light: null, dark: "darkly", reference: "https://bootswatch.com/darkly/" },
  { id: "superhero", name: "Superhero", description: "Azul nocturno, acentos naranja y controles de bordes rectos. Disponible únicamente en modo oscuro.", light: null, dark: "superhero", reference: "https://bootswatch.com/superhero/" },
  { id: "flatly", name: "Flatly", description: "Azul pizarra, verde turquesa y superficies planas. Modo oscuro adaptado al ERP.", light: "flatly", dark: "flatly-dark", reference: "https://bootswatch.com/flatly/" },
  { id: "cyborg", name: "Cyborg", description: "Azul eléctrico y grises, con superficies claras u oscuras.", light: "cyborg-light", dark: "cyborg", reference: "https://bootswatch.com/cyborg/" },
  { id: "zephyr", name: "Zephyr", description: "Barra azul índigo, hojas elevadas, iconos de color y sombras suaves. Transforma también cabecera, menús, tablas y formularios.", light: "zephyr", dark: "zephyr-dark", reference: "https://bootswatch.com/zephyr/" },
] as const;
export type Appearance = (typeof appearances)[number]["id"];
export function appearanceId(value: unknown): Appearance { return appearances.find(entry => entry.id === value)?.id ?? "litera"; }
export function appearanceTheme(appearance: Appearance, darkMode: boolean) {
  const entry = appearances.find(item => item.id === appearance)!;
  return darkMode || entry.light === null ? entry.dark : entry.light;
}
export function appearanceCanToggleMode(appearance: Appearance) { return appearances.find(entry => entry.id === appearance)!.light !== null; }
