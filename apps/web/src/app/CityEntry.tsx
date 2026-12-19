import { Pixelify_Sans, Press_Start_2P } from "next/font/google";
import CityGame from "@/components/city/CityGame";

const pixel = Pixelify_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--cr-font",
  display: "swap",
});
const press = Press_Start_2P({
  subsets: ["latin"],
  weight: "400",
  variable: "--v7-font",
  display: "swap",
});

export default function CityEntry() {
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
