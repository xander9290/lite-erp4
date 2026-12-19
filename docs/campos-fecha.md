# Fechas de calendario sin hora

`Fields.Date` se incorpora el 2026-12-04 por la fecha documental de Inventario.
Representa un día de calendario, separado de los instantes de `Fields.DateTime`.
No se añadió aún documentDate a Operation ni se ejecutaron migraciones del ERP.

```ts
documentDate = Fields.Date({
  label: "Fecha del documento",
  tracking: true,
});
```

## Contrato

Modelos, Zod, DTO, RHF, acciones, entorno e historial reciben cadenas YYYY-MM-DD,
con calendario válido y años de 0001 a 9999. Se rechazan timestamps, objetos Date
y números. Vacío/null producen null si es opcional; required los rechaza.
Admite opciones comunes, tracking, unique y default literal válido. No admite
min/max temporal, compute, related, uniqueTogether ni agrupación en esta fase.

Prisma declara DateTime @db.Date (opcional con ?): una columna SQL DATE. Sólo
en la frontera del repositorio se convierte a/desde Date a medianoche UTC.
Esa representación interna no es la hora del documento ni la del navegador.
Adaptadores declarativos, extensiones y bindings generados comparten conversión;
no modificar artefactos/hashes a mano. DateTime conserva ISO UTC y TIMESTAMPTZ:
fecha prevista y confirmación de inventario siguen utilizando ese tipo.

## Presentación y archivos

ModelForm, One2many, parámetros de acciones, eject:view y scaffold reutilizan
FieldDate type=date con valor de calendario por defecto. No usar valueFormat=iso
con Fields.Date. Conservar RHF/Zod, autocomplete off y restricciones de acceso.
Demo funcional: `/sample#calendar-date`. Los usos previos con DateTime permanecen.

Listas publican el tipo calendar: filtros YYYY-MM-DD, comparaciones, rangos
inclusivos y vacío, sin agrupación. El formato usa UTC explícito para conservar
el día. Los tipos históricos date/datetime de listas mantienen sus filtros de
instantes/días locales. Dominios del servidor comparan fechas SQL desde YYYY-MM-DD.

Transfer, sólo donde ya esté habilitado, importa/exporta texto YYYY-MM-DD en
CSV/XLSX. Rechaza fechas nativas de Excel, seriales numéricos y timestamps para
Date: usar celdas de texto. DateTime mantiene su contrato anterior. No se habilitó
transfer en modelos adicionales ni se convirtió ninguna columna existente.

## Calendario del ERP (2026-12-18)

`DateInput` sustituye el calendario del navegador en FieldDate (fecha, fecha con hora y
rangos) y en los filtros de listas. Conserva el input nativo para escribir, por lo que
formatos, zona horaria, límites y validación no cambian. `CalendarPanel` usa los colores y
radios de la plantilla activa y la capa superior del navegador (popover), de modo que
tablas, scroll y diálogos no lo recortan. La aritmética está en `calendar.ts`.

- Abrir: clic en el campo o su icono, Alt+↓, F4 o espacio. Escape cierra sólo el calendario.
- Días desde domingo; el título cambia a meses y años. Hoy/Ahora, y Limpiar si es opcional.
- Fecha cierra al elegir. Fecha y hora permite ajustar hora y minutos (cada cinco, más el
  ya capturado) y cierra con Listo; el minuto exacto puede escribirse en el campo.
- Teclado: flechas, Inicio/Fin, Re Pág/Av Pág y Mayús para saltar un año.
- Los días fuera de min/max se muestran tachados y no se pueden elegir.

No añadir `type="date"` directamente en vistas: usar FieldDate, o DateInput fuera de RHF.
Firefox puede conservar su propio icono y los teléfonos su selector al tocar el campo.

## Verificación y límites

Pruebas locales del 2026-12-04: calendario/bisiestos/límites, null, entradas
inválidas, zonas UTC/México/Kiritimati/Apia, dos fechas proyectadas en la misma
relación, filtros, dominios, transferencia, historial, @db.Date generado,
repositorio declarativo y ejecución del binding generado con delegados simulados.
Formularios: metadata, type=date, obligatoriedad, autocomplete off, No leer y
No escribir. Resultados y comandos en [estado](estado-proyecto.md).

No se conectaron estas pruebas a una BD real. Persistencia real PostgreSQL y
revisión visual de la demo quedan pendientes. Agregar un Date sigue el flujo de
revisión de orm:sync; no se aplicó DDL ni se adelantó el ejercicio de Operation.

Simplificación pendiente: servicio, presentación y scaffold repiten el mapeo de
FieldMetadata a tipo de columna. Una fuente común reduciría omisiones al añadir
tipos; criterio de aceptación: mismas políticas y artefactos para los modelos
existentes, sin introducir dependencias de servidor en el cliente.
