# Búsqueda de la identidad de modelos

Estado: implementado el 2026-11-30 en Mac, con Product como piloto. Prioridad
acordada ese mismo día; sustituye el plan inicial guardado en Windows.

Desde 2026-12-18 Product incluye también barcode en identitySearchFields.

## Problema resuelto

Product presenta `[SKU] Nombre`, pero Nombre → Contiene consultaba sólo name.
Por eso `-001` no encontraba un SKU TAL-001. Ahora la columna de identidad busca
por cualquiera de sus componentes, manteniendo la etiqueta canónica del servidor.

## Contrato implementado

```ts
readonly identitySearchFields = ["sku", "name"] as const;
```

- Opt-in del modelo independiente de displayFields. Entre uno y seis Text locales
  persistentes, públicos y consultables, sin repetir. No admite sensibles,
  writeOnly, readOnly, related, compute, searchable:false ni list:false.
- defineModule deriva searchFields de esa declaración y rechaza políticas
  contradictorias. Búsqueda general y lookup comparten exactamente los campos.
- La columna textual name/id que muestra la identidad ofrece sólo Contiene.
  El cliente publica identity:true; el servidor valida el modelo, columna,
  operación y campos fijados por el contrato. No recibe expresiones SQL del cliente.
- Busca el texto literal completo en sku O name, sin distinguir mayúsculas.
  `TAL-001`, `-001`, `001` y `eléctrico` encuentran el mismo producto. Un nombre
  completo con espacios también funciona; no reparte palabras entre componentes.
- SKU conserva su filtro local; name con displayName:false conserva el anterior.
  URLs previas sin identity mantienen la consulta original. Sin opt-in no cambian
  los modelos ni el lookup anterior que separa palabras.
- Si falta lectura de algún componente, la UI deshabilita el filtro y el servidor
  rechaza búsqueda/filtro, sin reducir silenciosamente el conjunto de campos.
- El predicado se combina por AND con permisos, reglas, dominios y demás filtros
  dentro de la consulta autorizada, antes de contar/paginar/agrupar/exportar.
  No se filtran catálogos descargados en React.

Contrato completo en [Nombres de presentación](../nombres-presentacion.md).
No requiere cambios físicos: orm:sync -- product --plan mostró diff SQL vacío.
No se modificaron bindings/hashes a mano ni se habilitó transfer en Product.

## Candidatos de unidad de medida

Product.uomId usa `candidateDomain: d => d.eq("active", true)`. El buscador/modal
sólo ofrecen activas; ID/lote conservan las selecciones históricas legibles.
La constraint existente permite mantener la Uom inactiva previa y rechaza nuevas
asignaciones. Este filtro de candidatos no convierte la inactividad en un dominio
de validez permanente. [Contrato](../dominios-modelos.md#filtro-exclusivo-de-candidatos-many2one).

## Evidencia y límites

Comprobaciones del 2026-11-30 en esta Mac:

- Pruebas focalizadas de identidad y candidateDomain: validación del contrato,
  campos privados/no publicados, operadores y flags manipulados, filtro raw,
  URL, proyección cliente y generación de metadatos.
- `npm run test:product-search:integration`: aprobada en schema PostgreSQL aleatorio
  desechable, generado desde Prisma y retirado al terminar. Fixture no admin,
  regla de registros, general/lookup/filtro por SKU y nombre, etiquetas canónicas,
  resolución por ID, conteos/páginas, filtros combinados y consulta usada por
  exportación. También desactiva una Uom usada: no aparece como candidata, se
  resuelve por ID, permite edición histórica y rechaza una asignación nueva.
  No modifica filas ni migraciones del ERP.
- Navegador en `/sample#identity-search`, datos ficticios: Nombre ofrece sólo
  Contiene; `-001` deja TAL-001, el selector encuentra `tal-001`, la búsqueda de
  Uom ofrece Pieza y reabrir por ID conserva Caja inactiva. Sin sesión ERP ni
  escritura de productos reales. Las comprobaciones SQL corresponden a la
  integración anterior; la demo usa acciones de servidor con datos en memoria.
- TypeScript, ESLint y suites finales: alcance/resultados en
  [continuidad](../estado-proyecto.md).

Fuera del alcance: buscar literalmente la cadena concatenada `[TAL-001] Taladro
eléctrico`, ejecutar el formateador en SQL, igualdad/negaciones/vacío de identidad,
rutas relacionales arbitrarias y ordenar/agrupar por el texto calculado.
No se activó en Uom/Category, ni se crearon cotizaciones/facturas para probarlo.
La política de categorías inactivas se acordó e implementó el 2026-12-01;
ver [dominios](../dominios-modelos.md#filtro-exclusivo-de-candidatos-many2one).
La unicidad de nombres por padre también se aceptó e implementó el 2026-12-01;
[contrato y límites](../../src/modules/product/README.md#unicidad-de-nombres-por-padre).
