import type { Metadata } from "next";
import { Provider } from "@/components/provider";
import { Shell } from "@/components/shell";
import "./globals.css";
export const metadata: Metadata = {
  title: {
    default: "Habitat AI - Espacios para decidir mejor",
    template: "%s | Habitat AI",
  },
  description:
    "Explora departamentos de demostración en Santiago: catálogo, mapa, recorrido 3D, comparación y costos transparentes. Un proyecto independiente de Diego Peña.",
  robots: { index: false, follow: false },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" data-scroll-behavior="smooth">
      <body>
        <Provider>
          <Shell>{children}</Shell>
        </Provider>
      </body>
    </html>
  );
}
