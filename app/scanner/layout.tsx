import type { ReactNode } from "react";

export const metadata = {
  title: "Scanner photo de champignons : des pistes à vérifier",
  description: "Prenez un champignon en photo : le scanner propose des espèces possibles et renvoie vers les fiches pour vérifier chaque critère.",
  alternates: { canonical: "/scanner" },
};

export default function L({ children }: { children: ReactNode }) {
  return children;
}
