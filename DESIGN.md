# DESIGN.md — Cuadre

Fuente de verdad del diseño. Leer antes de tocar cualquier pantalla y mantener al día.

## Nombre: Cuadre

De "hacer el cuadre" o "cuadrar caja": revisar al final del día si la plata cuadra. Corto, de uso cotidiano en Latinoamérica, y no estorba en inglés. Se escribe siempre "Cuadre" (con mayúscula inicial), sin traducir (`translate="no"`).

## Dirección: "Cuadre reimaginado"

Fondo limpio, cifras muy grandes y un verde profundo con grabado de billete (guilloché). La plata se lee de un vistazo; lo demás se aparta.

Principios:
1. **La cifra manda.** Cada pantalla abre con un número grande y una frase que lo explica ("Hoy salieron $18.000. En el mes vas ganando $2.400.400").
2. **Verde de marca y tarjetas de color.** El Resumen va sobre verde; cada cuenta es una tarjeta de su color. Sólo ahí hay grabado (roseta y ondas), y nunca detrás de textos ni cifras.
3. **Listas sobre el fondo,** separadas por líneas. Las celdas grises (`bg-cell`) agrupan algo que se toca o se configura.
4. **El color no es la única señal.** Lo que entra va en verde y con "+". Lo que sale va en tinta y con "−". Los avisos llevan ícono y texto.
5. **Una mano.** Hojas desde abajo, teclado propio para montos y botón de agregar siempre a la vista.

## Colores

Tokens CSS en `src/app/globals.css`. Nunca hex sueltos en componentes.

| Utilidad | Uso |
|---|---|
| `bg`, `cell`, `cell-hover`, `up` | Fondo, celda, celda al pasar el mouse, opción elegida de un selector |
| `ink`, `ink-soft` | Texto principal y secundario (contraste ≥ 4.5:1) |
| `line`, `rail` | Separadores; bordes de campos y rieles (≥ 3:1) |
| `primary`, `on-primary` | Acción principal, enlaces, foco, avance |
| `income`, `warn`, `danger` y sus `*-tint` | Entra o va bien; cerca del límite; se pasó, venció o elimina |

- `.surface-green`: verde de marca. `.on-green`: vuelve blancos los mismos componentes cuando van sobre verde o sobre una tarjeta.
- `.surface-card` + `.card-{green,blue,purple,red,gold,slate}`: color de cada cuenta. Son iguales en claro y oscuro.
- `.glass`: sólo barra flotante, botones redondos sobre contenido y el control de la curva.

## Tipografía

- **Inter** (`--font-inter`) para todo. `.figure` para cifras grandes (600, tracking −0.045em) y `.num` para cifras en filas; ambas tabulares.
- Escala: `text-amount` 58 · `text-hero` 50 · `text-display` 46 · `text-title` 34 · `text-section` 22 · `text-body` 17 · `text-support` 15 · `text-detail` 14. Una cifra larga baja de tamaño, nunca se corta.
- Mayúscula sólo inicial. El símbolo va pegado al monto: "$38.500".

## Espacio, radios y movimiento

- Margen lateral 20px en celular. En computador la cabecera va sobre verde y el contenido en un panel de radio 28px, máximo 1320px.
- Radios: `rounded-field` 14 · `rounded-card` 20 · `rounded-cell` 22 · `rounded-sheet` 36 · botones redondos completos.
- Todo lo que se toca mide al menos 44px.
- Curva común `ease-smooth-out`. Salir es más rápido que entrar: hojas 380/250ms (150ms al salir en pantallas anchas), confirmación 250/150ms, avisos 350/250ms.
- Los selectores deslizan su fondo en 250ms. Los botones se hunden al tocarlos (0.97; los redondos, 0.95).
- Hover y foco 150ms; tarjetas que se reordenan 450ms. Se respeta `prefers-reduced-motion`.

## Modelo: cuentas

- **Cuenta** (`bank`), **Efectivo** (`cash`), **Tarjeta de crédito** (`credit`, saldo normalmente negativo) y **Bolsillo o cajita** (`pocket`, siempre dentro de otra cuenta).
- Saldo de cuenta = saldo inicial + ingresos − gastos + lo que entra por movimientos − lo que sale.
- **Tienes en total** = suma de todas las cuentas (las tarjetas restan).
- En el Resumen y en Cuentas, cada tarjeta muestra lo **disponible**. El botón "Incluir bolsillos" (`accounts-view.tsx`) cambia a la cuenta más sus bolsillos. Al abrirla se ve lo **disponible** y cada bolsillo.
- **Mover plata** entre cuentas no es gasto ni ingreso: no cambia el total ni el balance del día/mes.

- **Meta de un bolsillo:** monto y, si se quiere, fecha. Con fecha se calcula cuánto guardar al mes (lo que falta ÷ meses de calendario). `src/lib/goals.ts`.
- **Tarjeta de crédito:** cupo, día de corte y día límite de pago (31 = último día del mes). "Por pagar del corte" = lo que se debía el día del corte − lo pagado después. Es un estimado: no conoce las compras a cuotas y la pantalla lo dice. `src/lib/cards.ts`.

## Modelo: tarjetas con dólares

- Una tarjeta puede llevar deuda en pesos y en dólares. Son dos saldos exactos (`balance` y `usd_balance`); nunca se mezclan al guardar.
- **Compra en dólares:** `usd_amount` es la deuda; `amount`, su valor en pesos con la TRM de la fecha de la compra. Resumen, Presupuesto y promedios usan `amount`. La tasa se puede corregir.
- **Pago en dólares:** guarda los dólares cubiertos y los pesos que salieron de la cuenta.
- **Total en pesos:** `fullBalance()` usa la TRM de hoy. En la tarjeta siempre dice "aproximado". Sin tasa, los dólares quedan fuera del total y la pantalla lo avisa.
- **TRM (`src/lib/trm.ts`):** una por día. Se piden a la vez el servicio de la Superintendencia Financiera y datos.gov.co (lento e irregular) y vale la primera respuesta. Sólo se guarda en caché una tasa válida. Si ambas fallan, la deuda de hoy usa una tasa de mercado; una compra, nunca.
- Los dólares se escriben "US$" (`formatUsd`), nunca "$" solo.

## Modelo: presupuesto

- Un límite mensual por categoría de gasto, el mismo todos los meses. Los meses anteriores se comparan con los límites de hoy, y la pantalla lo dice.
- "Te quedan" sólo cuenta el gasto de categorías con límite. Lo demás se muestra en "Sin límite".
- Avisos: desde 85% del límite en `warn`; al pasarse, en `danger`. El texto siempre dice cuánto queda o cuánto se pasó.
- En celular se abre desde la celda "Presupuesto" del Resumen; en escritorio está en el menú lateral.

## Modelo: intereses

- Tasas en porcentaje. Deudas: E.A. (anual efectiva) o M.V. (mensual). Cuentas y cajitas: siempre E.A.
- Conversión: mensual = (1 + E.A.)^(1/12) − 1. Fórmulas en `src/lib/finance.ts` (probadas con casos conocidos).
- Deuda con tasa y cuota: plan mes a mes (sistema francés), cuotas que faltan, fecha final, intereses por pagar y simulador de cuota con deslizante.
- Abono: parte a intereses (sugerida = saldo × tasa mensual) y el resto a capital. "Falta" = monto − capital pagado.
- Rendimientos de cuentas: estimado diario, mensual y anual con el saldo de hoy, antes de impuestos. "Registrar rendimientos" abre un ingreso prellenado (categoría Inversiones).
- Proyección: interés compuesto mensual con aporte al final de cada mes; panel "¿Qué tal voy?" (patrimonio neto, ahorro promedio, tasa de ahorro, colchón) con promedios de los últimos 3 meses completos.
- En celular, Proyección se abre desde la tarjeta "¿Qué tal voy?" del Resumen; en escritorio está en el menú lateral.
- Pesos colombianos (y CLP, ARS, PYG) se muestran sin centavos.

## Componentes clave

- **`page.tsx`:** `Page` (cabecera + contenido), `PageTitle`, `BackHeader`, `Figure`, `SectionTitle`, `Hint`. Toda pantalla nueva parte de aquí.
- **`balance-hero.tsx`:** total, frase y curva del mes. Al deslizar o usar las flechas se ve cuánto había cada día; al soltar vuelve a hoy. Cálculo en `src/lib/day-balance.ts`.
- **`account-stack.tsx`:** pila de tarjetas. La que se toca sube y se abre con Gasto, Ingreso y Mover.
- **`tx-sheet.tsx`:** una sola hoja para gasto, ingreso y mover. Cuenta, fecha y nota se eligen en pasos sin perder lo escrito. La nota sugiere la categoría de la última vez y nunca cambia una ya elegida. Los días futuros no se pueden elegir.
- **`keypad.tsx`:** monto grande y teclado propio ("000", o separador decimal si la moneda usa centavos). También acepta teclado físico y pegar.
- **`segmented.tsx`:** selector único de opciones, con enlaces o con radios.
- **`slider-field.tsx`:** deslizante siempre acompañado de un campo con el valor exacto.
- **`progress-bar.tsx`:** presupuesto, metas, cupo y deudas. Al pasarse del 100 % el exceso va rayado. Siempre lleva texto.
- **`ledger.tsx`:** movimientos por día, o `flat` para listas cortas con la fecha en cada fila.
- **`sheet.tsx`:** `Sheet` para formularios y `ConfirmDialog` para confirmar algo que no se deshace. Nunca se desplazan de lado.
- **Buscador:** todo vive en la URL. El CSV descarga lo mismo que se ve, sin el tope de 300 filas.
- **Estados:** vacío (qué hacer), carga (esqueletos con forma), error (qué pasó y reintentar).

## Navegación

Celular: barra flotante con Resumen, Movimientos, Cuentas y Deudas, más el botón de agregar. Presupuesto, Proyección y Ajustes se abren desde el Resumen. Computador: menú lateral con todo.

### Teclado y foco en el celular

- El monto usa el teclado propio (`Keypad`). En pantallas táctiles su campo no recibe foco ni toques: el iPhone movería la pantalla para mostrarlo.
- Un campo que sí abre el teclado del celular se enfoca dentro del mismo toque (`flushSync` y `focus()`), no en un efecto.
- Dentro de una hoja, las filas laterales se mueven con `scrollLeft`, no con `scrollIntoView`.
- La categoría y la nota se ven sin desplazar, también en pantallas de menos de 700 px de alto.

### Respuesta al toque

Ningún toque espera al servidor para mostrar un cambio.

- **Otra pantalla:** cada ruta tiene su `loading.tsx` con el título real. Las secciones principales y los meses vecinos se precargan completos (`prefetch`).
- **Misma pantalla, otros parámetros (mes, búsqueda):** usar `LiveLink` y envolver en `Live` lo que cambia. Next no muestra `loading.tsx` en ese caso. El mes cambia de inmediato y nunca se ven datos de un mes bajo el nombre de otro.
- **Datos que ya están en la pantalla (tipo de movimiento, lado de las deudas):** `LiveLink local`; sólo cambia la URL.
- En las páginas, pedir los datos en un solo `Promise.all` con `getToday()`; `getPrefs()` espera a Supabase.

## App instalada en iPhone

- **Barra de la hora y la batería:** estilo `default`, con el color que declara `ClockStrip`: verde en Resumen y entrada, fondo en lo demás. Con `black-translucent` iOS 26 difumina la parte de arriba.
- **Pantalla de inicio:** el logo centrado sobre blanco o negro según el sistema. Primero la imagen de iOS (`/splash/…`, una por tamaño de iPhone, en `src/lib/launch-screens.ts`) y luego `Splash` con el logo en el mismo punto, hasta que la app responde.
- Al cambiar el ícono, regenerar `public/icons/launch-mark.png` y `src/app/launch-mark.css`. iOS sólo toma los cambios al volver a agregar la app a la pantalla de inicio.

## Ícono de la app

Sello guilloché sobre verde: `src/app/icon.svg`, `src/app/apple-icon.png`, `public/icons/` y `src/app/manifest.ts`.

## Íconos

Lucide, trazo 1.75, 20px. Nunca emojis.

## Tono de los textos

Tutea, directo, cercano y colombiano sin exagerar ("plata", "bolsillo", "cajita"). Verbos claros: "Agregar gasto", "Mover plata", "Guardar cuenta". La acción conserva su nombre en todo el flujo. Errores: qué pasó y cómo arreglarlo. Vacíos como invitación.

## Idiomas y moneda

Español (predeterminado) e inglés con `next-intl` (`/es/...`, `/en/...`). Moneda elegible en Ajustes. Formato con `Intl.NumberFormat`.
