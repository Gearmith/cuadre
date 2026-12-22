import type { MetadataRoute } from "next";

/** Permite instalar Cuadre en la pantalla de inicio del celular con su propio ícono. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Cuadre",
    short_name: "Cuadre",
    description: "Tus gastos, ingresos, cuentas y deudas, desde cualquier lugar.",
    start_url: "/",
    display: "standalone",
    background_color: "#07452f",
    theme_color: "#0b6b4f",
    lang: "es",
    shortcuts: [
      {
        name: "Agregar gasto",
        url: "/?add=expense",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
    ],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
