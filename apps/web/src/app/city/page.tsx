import type { Metadata } from "next";
import CityGame from "@/components/city/CityGame";

export const metadata: Metadata = {
  title: "Crystal Hollow | CrystalRush",
  description: "The shared town hub of CrystalRush: meet other players on the Town Hall plaza, trade, take tasks and head out to the Mine, Dock and Farm.",
};

export default function CityPage() {
  return <CityGame />;
}
