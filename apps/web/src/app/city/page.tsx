import type { Metadata, Viewport } from "next";
import { Pixelify_Sans } from "next/font/google";
import CityGame from "@/components/city/CityGame";

const pixel = Pixelify_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--cr-font", display: "swap" });

export const metadata: Metadata = {
  title: "Crystal Hollow | CrystalRush",
  description: "The shared town of CrystalRush: meet other players on the Town Hall plaza, take tasks, and travel out to fish the river, mine crystals and grow crops.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, maximumScale: 1, userScalable: false, viewportFit: "cover", themeColor: "#1c1830" };

export default function CityPage() {
  return (
    <div className={pixel.variable}>
      <CityGame />
    </div>
  );
}
