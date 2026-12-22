# Condiciones comerciales de clientes y proveedores

Políticas aprobadas por el usuario el 2026-12-18. Primer bloque implementado y
confirmado por el usuario en Mac el 2026-12-19 (confirmación general).
Desde el 2026-12-19, por decisión del usuario, se capturan **directamente en el contacto**
(Contacto → Venta y compra) y se guardan con él: sin registro, lista ni ventana aparte.

## Generales

1. Un contacto puede ser Cliente, Proveedor o ambos, con condiciones por perfil. Al estar en el
   contacto son comunes a todas las matrices, como el resto de sus datos (antes, por matriz).
2. Sin condiciones definidas, el trato es de contado, sin crédito ni descuentos.
3. Sólo Administrador las cambia; Auxiliar las consulta y usa; Consulta no las ve. Con historial.
4. Los documentos copian lo pactado. Un cambio afecta a documentos nuevos, o a borradores que
   se actualicen expresamente.
5. Un contacto con documentos no se elimina. No se desactiva ni pierde su perfil con órdenes
   en curso. «Activo» debe poder editarse en el formulario, donde hoy está oculto.

## Clientes

6. Crédito con días y límite en MXN. Vencimiento: fecha de factura más días.
7. Límite excedido o facturas vencidas: la venta a crédito se detiene; sólo Administrador la
   autoriza, con motivo. La venta de contado sigue permitida.
8. Administrador suspende el crédito con motivo; sólo contado hasta reactivarlo.

## Proveedores

9. Días y límite que nos otorgan. Superar el límite avisa, no bloquea.
10. Pedido mínimo: avisa por debajo. Días de entrega: proponen la fecha esperada de la orden.

Desde el 2026-12-21 Ventas aplica 6 a 8 al confirmar pedidos a crédito, contando los pedidos
confirmados del cliente; las facturas vencidas se comprobarán cuando existan facturas de
cliente. [Contrato](../../src/modules/sales/README.md#crédito).

## Descuentos

11. Habitual: se propone en cada línea y puede cambiarse; 0 si el precio del proveedor es neto.
12. Condiciones de pago (ajuste del usuario, 2026-12-19; sustituye al pronto pago único): se
    capturan a mano, una línea por opción, con concepto, días de plazo, descuento y
    observaciones. No bajan el precio de la orden. Se copian a la orden, se calculan al
    confirmarla como presupuesto y se recalcularán con la fecha de la factura del proveedor.
    Orden y factura las muestran en la pestaña «Condiciones de pago» para decidir cómo pagar.

## Alcance por etapa

- Bloque de condiciones: políticas 1 a 5, 10 y 11; captura de todos los datos y copia del
  trato y de las condiciones de pago en la orden.
- Con Ventas y Facturación: 6, 7, 8 y los avisos de 9, porque requieren saldos y
  vencimientos. Hasta entonces los datos no bloquean operaciones; la interfaz debe decirlo.
- Después: razón social, régimen fiscal, uso de CFDI, aviso de RFC repetido y persona de
  contacto por área.
- Diferido: datos bancarios (Cuentas por pagar), listas de precios (Ventas), anticipos,
  parcialidades, calificaciones de riesgo y aprobaciones por niveles.

## Decisiones de implementación

- **Términos de pago** (pedido del usuario, 2026-12-19): catálogo `DirectoryPaymentterm` en
  Directorio → Configuración, con nombre único, días después de la fecha de factura y activo.
  Proveedor y cliente eligen cada uno el suyo; sin término, de contado. Sustituyen los días de
  crédito escritos en el contacto, para no tener dos datos distintos. Sólo Administrador los
  edita. La orden copia nombre y días. No reemplazan las líneas de condiciones de pago.
- Datos en `DirectoryPartner`; líneas en `DirectoryPartnerpayment`, hasta 20.
- Cliente con un término de más de 0 días exige límite, y suspendido exige motivo.
- Una línea nueva toma el perfil del contacto si sólo tiene uno; con ambos se elige. No se
  desmarca un perfil que conserva líneas.
- Las condiciones de pago son alternativas: cada una cubre el documento completo. Anticipos y
  parcialidades siguen diferidos. El descuento se calcula sobre el total con impuestos.
- Si varias matrices llegaran a pactar distinto con el mismo contacto, habrá que volver a
  separar por matriz; hoy sólo existe una.

## Pendiente: retirar datos sin uso

`DirectoryCommercialterm`, `DirectoryCommercialtermline`,
`Partner.supplierCreditDays`, `Partner.customerCreditDays`, `Order.paymentTermId` y `earlyDiscount`/`earlyDays` de órdenes
quedan ocultos y sin uso. En Mac sólo `DirectoryCommercialterm` tenía un
registro el 2026-12-19, que la migración `20261219120000_partner_conditions` copia al contacto. El instalador sólo
retira escalares sin índices ni relaciones, así que retirarlos requiere ampliar esa
herramienta con las mismas comprobaciones, sin editar hashes a mano, y una migración nueva
aprobada aparte. Aceptación: datos contados antes, SQL limitado a esas tablas y columnas, y
pruebas del instalador. No modificar la migración aplicada `20261218220000_payment_terms`.
