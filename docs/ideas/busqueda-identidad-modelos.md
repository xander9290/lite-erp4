# Búsqueda de la identidad de modelos

Estado: pendiente de implementación, primera prioridad acordada el 2026-11-30.

## Problema y comportamiento actual

Product muestra `[SKU] Nombre` mediante displayName, pero el filtro de la columna
Nombre consulta sólo name. Por tanto, Nombre contiene `-001` no encuentra un
producto cuyo SKU contiene ese texto. Esta diferencia entre presentación y
consulta está confirmada por código y por capturas del usuario.

Product ya declara searchable:true en name y sku. La búsqueda general y el
lookup del servicio consumen searchFields; esto no convierte el filtro de una
columna en una búsqueda por ambos campos ni permite consultar el formateador.
Las pruebas completas de búsqueda general/selector por SKU siguen pendientes.

## Objetivo y primer alcance

Capacidad reutilizable del framework, opt-in por modelo, con Product como piloto.
Buscar productos por SKU o nombre desde un mismo control, mostrando siempre
su identidad canónica. Prioridad motivada por la selección rápida de productos
en futuras cotizaciones/facturas; no crear esos módulos para probar la capacidad.

1. Declarar explícitamente los campos persistentes Text locales consultables
   para la identidad, junto al contrato de displayName. La sintaxis concreta
   queda por diseñar; no inferirla del cuerpo del método ni adoptar todas las
   dependencias de displayFields automáticamente.
2. Conectar el filtro de la columna que presenta esa identidad con dichos
   campos. Primera operación: Contiene, combinada por OR entre sku/name.
   Los demás filtros de columna mantienen su campo propio; no ampliar filtros
   que presentan explícitamente el valor local con displayName:false.
3. Verificar búsqueda general y lookup Many2one con la misma política explícita
   de campos. Reutilizar la infraestructura actual; revisar si hace falta ajustar
   contratos sin introducir dos configuraciones contradictorias para el modelo.
4. Definir cómo la UI publica los operadores válidos para ese filtro. No mantener
   operadores habilitados sin semántica implementada. Igualdad, negaciones,
   vacío/no vacío y búsqueda de múltiples palabras necesitan definición y
   pruebas antes de incorporarse a esta nueva capacidad.
5. Actualizar contratos, pruebas y documentación; comprobar Product antes de
   proponer activarlo en Uom/Category.

## Autorización, compatibilidad y límites

- Configuración fijada y validada en servidor. El navegador no elige campos,
  expresiones SQL ni la función de presentación.
- Campos publicados, no sensibles y legibles para el actor. Definir el rechazo
  o deshabilitación de filtros con dependencias restringidas sin permitir inferir
  valores ocultos ni omitir autorización por campo.
- Predicados dentro de la consulta autorizada, combinados con reglas, dominios
  y otros filtros. Conteos y paginación deben corresponder al mismo predicado;
  no descargar todos los registros para filtrar en React.
- Sin opt-in, conservar el contrato anterior, URL y comportamiento de consultas
  existentes. Revisar validación de URLs/estado de filtros y exportación por
  filtros para evitar discrepancias entre clientes y servidor.
- No requiere cambios físicos de base de datos. Revisar qué artefactos generados
  deben actualizarse al modificar el contrato; no editar bindings/hashes a mano.
- Fuera del primer alcance: buscar exactamente la cadena concatenada
  `[TAL-001] Taladro eléctrico`, evaluar JavaScript de displayName en SQL, rutas
  relacionales arbitrarias y ordenar/agrupar por el texto calculado.

## Criterios de aceptación

- Product: Contiene `TAL-001`, `001` o `Taladro` en la columna de identidad
  encuentra el producto correcto; una búsqueda sin coincidencias devuelve cero.
- El filtro explícito de SKU sigue consultando sólo sku; la presentación local
  de Nombre con displayName:false conserva su filtro original.
- Búsqueda general y selector Many2one encuentran por SKU/nombre sin elegir
  manualmente un campo y muestran `[SKU] Nombre`. Probar coincidencias parciales,
  mayúsculas/minúsculas y resolución por ID al reabrir.
- Filtros combinados, reglas, permisos por campo, conteos, paginación y retorno
  desde formulario permanecen correctos. Peticiones manipuladas no amplían campos.
- Modelo sin opt-in y otras presentaciones conservan su comportamiento.
- Pruebas focalizadas de contrato/compilación de filtros/servicio y una integración
  aislada del selector con fixtures, sin introducir cotizaciones ni facturación.
  TypeScript y ESLint pertinentes aprobados. Comprobación visual con datos de
  prueba para reproducir y cerrar el caso aportado por el usuario.

## Punto de entrada al retomar

Leer este plan y el estado vigente; confirmar Git/fuentes antes de modificar.
Revisar src/lib/modules/define.ts, config.ts, collection.ts y registry.ts;
src/lib/orm/service.ts y su lookup; src/lib/list/types.ts, query.ts, filters.ts
y los controles de filtros de ListView. Verificar los contratos generados y
proveedores que reutilizan esos tipos. Priorizar un diseño mínimo antes de editar.

Contrato vigente: [Nombres de presentación](../nombres-presentacion.md).
Continuidad: [Estado del proyecto](../estado-proyecto.md).
