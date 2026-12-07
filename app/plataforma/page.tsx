import type { Metadata } from "next";
import { PlatformPage } from "@/frontend/features/platform/pages/platform-page";

export const metadata: Metadata = {
  title: "Administrar PorciGestión",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <PlatformPage />;
}
