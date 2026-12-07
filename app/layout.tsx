import type { Metadata } from "next";
import "@/frontend/styles/globals.css";
export const metadata: Metadata = {
  title: "PorciGestión · Tu granja, bajo control",
  description:
    "Administración integral de la granja porcícola: producción, reproducción, inventarios y costos.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
