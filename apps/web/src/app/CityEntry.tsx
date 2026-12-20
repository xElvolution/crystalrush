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
    </div>
  );
}
