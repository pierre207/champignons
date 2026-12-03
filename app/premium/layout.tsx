import type { ReactNode } from "react";

export const metadata = {
  title: "Lamelle Premium",
  robots: { index: false, follow: false },
};

export default function L({ children }: { children: ReactNode }) {
  return children;
}
