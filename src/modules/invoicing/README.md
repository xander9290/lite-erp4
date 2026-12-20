# Facturación

Módulo `invoicing`. Registra lo que se debe por lo comprado. Depende de Compras,
Productos, Directorio y Sucursales; **Compras no depende de Facturación**. Sólo MXN.
No es un CFDI: no lee XML, no timbra ni genera asientos.

## Facturas de proveedor, fase 1 (2026-12-20)

**Estado:** migración `20261220215110_sync_invoicing` aplicada por el usuario en
desarrollo Mac; prueba de integración y navegador confirmados por el usuario
(«listo, funciona», en general). No asumir otras bases.

Flujo: Borrador → Confirmada, o Cancelada.

- **Desde la orden.** En una orden Parcial o Recibida aparece la pestaña
  **Facturas**, con sus facturas y el botón **Registrar factura**. La pestaña la
  agrega Facturación mediante una extensión de presentación de `purchase.order`
  (sin tabla ni campos nuevos).
- **Copia de la orden.** Sucursal, proveedor, impuestos aplicables, términos y
  días de crédito vienen de la orden. El servidor los vuelve a copiar en cada
  guardado de Borrador, aunque el navegador envíe otros.
- **Datos capturados:** folio del proveedor, fecha de la factura, folio fiscal
  (UUID, opcional, formato 8-4-4-4-12) y total según la factura. Los folios se
  guardan sin espacios exteriores y en mayúsculas.
- **Traer lo recibido** agrega cada línea con algo recibido y no facturado, en la
  UdM del producto, al precio de la orden por unidad (precio del empaque ÷ su
  contenido, 6 decimales) y con su descuento. Los servicios cuentan lo recibido
  en su línea.
- **Límite.** La suma de facturas no canceladas de una línea nunca supera lo
  recibido. Se revisa al guardar y al confirmar, bajo un bloqueo de la orden, así
  que dos facturas simultáneas no pueden tomar la misma cantidad.
- **Cada línea de la orden va una vez por factura.** Cantidad y precio se pueden
  corregir; producto, UdM e impuestos son los de la orden.
- **Importes.** El servidor calcula subtotal, impuestos, retenciones y total con el
  mismo cálculo de Compras. La diferencia es «total según factura − total calculado».
- **Confirmar** (sólo Administrador): exige productos y fecha; con diferencia
  distinta de cero exige corregir o escribir el motivo. Calcula el vencimiento:
  fecha de la factura + días de crédito de la orden. Desde ahí sólo se editan las
  notas.
- **Un precio facturado distinto no cambia el costo del inventario ya recibido.**
  La diferencia queda registrada en la factura.
- **Únicos:** proveedor + folio, y folio fiscal, entre facturas no canceladas.
  Cancelar libera el folio y las cantidades.
- **Cancelar:** Auxiliar o Administrador en Borrador; sólo Administrador una
  confirmada, siempre con motivo. Sin pagos todavía (fase 2).
- **Permisos:** Auxiliar captura; Administrador confirma y cancela confirmadas;
  Consulta ve las facturas sin importes ni precios. Sólo la sucursal activa,
  también para superusuarios. No se eliminan: se cancelan.

Fuera de esta fase: pagos, saldos y cuentas por pagar (fase 2), lectura opcional
del XML (fase 3), notas de crédito, otras monedas y asientos contables.

### Pruebas

`npm run test:invoicing:integration` usa un esquema temporal propio y lo borra al
terminar.
