import type { ReactNode } from "react";

export const metadata = {
  title: "Mon compte",
  robots: { index: false, follow: false },
};

export default function L({ children }: { children: ReactNode }) {
  return children;
}
