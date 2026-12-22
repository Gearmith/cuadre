/** Colores de la pantalla de inicio. Son los mismos de `--launch` en `globals.css`. */
export const LAUNCH_BACKGROUND = { light: "#ffffff", dark: "#000000" } as const;
type LaunchTheme = keyof typeof LAUNCH_BACKGROUND;

/** Lado del logo en px CSS. `.splash` usa el mismo tamaño. */
export const LAUNCH_MARK_SIZE = 112;

/** Pantallas de iPhone: [ancho, alto, densidad]. iOS sólo usa una imagen si coincide exacto; si no, deja la pantalla en blanco. */
const IPHONE_SCREENS = [
  [320, 568, 2],
  [375, 667, 2],
  [414, 736, 3],
  [375, 812, 3],
  [414, 896, 2],
  [414, 896, 3],
  [390, 844, 3],
  [428, 926, 3],
  [393, 852, 3],
  [430, 932, 3],
  [402, 874, 3],
  [420, 912, 3],
  [440, 956, 3],
] as const;

export const LAUNCH_SCREENS = IPHONE_SCREENS.flatMap(([width, height, ratio]) =>
  (["light", "dark"] as LaunchTheme[]).map((theme) => ({
    name: `${width * ratio}x${height * ratio}-${theme}.png`,
    theme,
    width: width * ratio,
    height: height * ratio,
    ratio,
    media: `(device-width: ${width}px) and (device-height: ${height}px) and (-webkit-device-pixel-ratio: ${ratio}) and (orientation: portrait) and (prefers-color-scheme: ${theme})`,
  })),
);

/** Da a los estilos el alto real de la pantalla: iOS centra ahí su imagen y el logo de la app debe caer en el mismo punto. */
export const LAUNCH_BOOT_SCRIPT = `if(navigator.standalone)document.documentElement.style.setProperty("--screen-height",screen.height+"px")`;
