# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

El dueño del proyecto y su familia o pareja: pocas personas conocidas, cada una con su propia cuenta. Los datos no se comparten entre cuentas.

Dos situaciones de uso confirmadas:

1. **Al momento de pagar**, desde el celular y con prisa: registrar un gasto con el mínimo de toques.
2. **En una revisión semanal o mensual**, con calma: mirar en qué se fue la plata, cómo van los presupuestos y las metas.

## Product Purpose

Registrar gastos, ingresos, cuentas, bolsillos y deudas, y usar esos datos para decidir. Funciona bien cuando registrar toma segundos y la revisión responde "¿en qué se me va?" y "¿cuánto me queda?".

## Operating Context

- Registro manual. No hay conexión con bancos.
- La persona compara los saldos con la app de su banco (Bancolombia, Nu, efectivo, tarjetas).
- Se instala en la pantalla de inicio del celular.

## Capabilities and Constraints

- Next.js, Supabase (planes gratuitos) y next-intl. Español e inglés.
- Cada persona sólo ve sus propios datos (RLS).
- Las migraciones de base de datos se ejecutan a mano en el SQL Editor de Supabase.
- Vocabulario: cuenta, bolsillo o cajita, mover plata, abono, movimiento.
- Una sola moneda por persona. Pesos sin centavos.

## Brand Commitments

Nombre "Cuadre", sin traducir. Identidad y sistema visual en `DESIGN.md`. Voz cercana y directa, también en avisos de presupuesto y metas: dice el dato sin regañar ("Te pasaste $40.000 en Comida fuera").

## Product Principles

1. Registrar es lo más frecuente: cada toque cuenta.
2. Las cifras deben cuadrar con el banco. Todo estimado se presenta como estimado.
3. Avisar sin juzgar.
4. Mostrar lo que sirve para decidir, no todo lo que se puede calcular.

## Accessibility & Inclusion

Contraste mínimo 4.5:1 en texto, uso completo con teclado, y el color nunca es la única señal.
