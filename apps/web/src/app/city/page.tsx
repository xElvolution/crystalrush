import type { Metadata, Viewport } from "next";
import { Pixelify_Sans, Press_Start_2P } from "next/font/google";
import CityGame from "@/components/city/CityGame";

const pixel = Pixelify_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--cr-font", display: "swap" });
const press = Press_Start_2P({ subsets: ["latin"], weight: "400", variable: "--v7-font", display: "swap" });

export const metadata: Metadata = {
  title: "Crystal Hollow | CrystalRush",
  description: "The shared town of CrystalRush: meet other players on the Town Hall plaza, take tasks, and travel out to fish the river, mine crystals and grow crops.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, maximumScale: 1, userScalable: false, viewportFit: "cover", themeColor: "#1c1830" };

export default function CityPage() {
  return (
    <div className={pixel.variable + " " + press.variable}>
      <CityGame />
      {/* Portrait phones see only this screen: pure CSS, so it covers the game before any script runs. */}
      <div className="cr-rotate-gate" role="alert" aria-live="polite">
        <div className="cr-rotate-gate-phone" aria-hidden><i /></div>
        <p className="cr-rotate-gate-msg">Kindly rotate your phone to play.</p>
      </div>
    </div>
  );
}
