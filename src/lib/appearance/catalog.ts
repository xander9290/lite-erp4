export const appearances = [
  { id: "litera", name: "Litera", description: "Estilo editorial: barra blanca con filete azul, títulos con serif, hojas con sombra suave, pestañas e iconos redondos.", light: "corporate", dark: "dark", reference: "https://bootswatch.com/litera/" },
  { id: "spacelab", name: "Spacelab", description: "Metálico: barra de acero con degradado, botones brillantes, pestañas clásicas e iconos con relieve.", light: "spacelab", dark: "spacelab-dark", reference: "https://bootswatch.com/spacelab/" },
  { id: "versa", name: "Versa", description: "Monocromo de alto contraste: filete de tinta, marcos finos, pestañas segmentadas, sombras duras y controles que se invierten.", light: "versa", dark: "versa-dark", reference: "https://bootswatch.com/versa/" },
  { id: "darkly", name: "Darkly", description: "Oscuro plano: barra azul acero, acentos verde turquesa, hojas sin sombra e iconos de color. Disponible únicamente en modo oscuro.", light: null, dark: "darkly", reference: "https://bootswatch.com/darkly/" },
  { id: "superhero", name: "Superhero", description: "Angular: todo en ángulo recto, filetes naranjas, títulos en mayúsculas y pestañas tipo carpeta. Disponible únicamente en modo oscuro.", light: null, dark: "superhero", reference: "https://bootswatch.com/superhero/" },
  { id: "flatly", name: "Flatly", description: "Flat UI: barra pizarra, sin sombras, controles de borde grueso, encabezados de tabla rellenos y bloques de color.", light: "flatly", dark: "flatly-dark", reference: "https://bootswatch.com/flatly/" },
  { id: "cyborg", name: "Cyborg", description: "Tecnológico: líneas y focos con brillo azul eléctrico, etiquetas espaciadas e iconos de neón; brillo suave en claro.", light: "cyborg-light", dark: "cyborg", reference: "https://bootswatch.com/cyborg/" },
  { id: "zephyr", name: "Zephyr", description: "Barra azul índigo, hojas elevadas, iconos de color y sombras suaves. Transforma también cabecera, menús, tablas y formularios.", light: "zephyr", dark: "zephyr-dark", reference: "https://bootswatch.com/zephyr/" },
] as const;
export type Appearance = (typeof appearances)[number]["id"];
export function appearanceId(value: unknown): Appearance { return appearances.find(entry => entry.id === value)?.id ?? "litera"; }
export function appearanceTheme(appearance: Appearance, darkMode: boolean) {
  const entry = appearances.find(item => item.id === appearance)!;
  return darkMode || entry.light === null ? entry.dark : entry.light;
}
export function appearanceCanToggleMode(appearance: Appearance) { return appearances.find(entry => entry.id === appearance)!.light !== null; }
