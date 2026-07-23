import { demoId } from "../ids";
import { pick, intBetween, chance, daysAgoISO } from "../rng";
import type { Property } from "@/types";

const LOCATIONS = [
  "Ballsbridge, Dublin 4", "Rathmines, Dublin 6", "Portobello, Dublin 8",
  "Dun Laoghaire, Co. Dublin", "Blackrock, Co. Dublin", "Sandyford, Dublin 18",
  "Malahide, Co. Dublin", "Howth, Co. Dublin", "Amsterdam Zuid", "Utrecht Centrum",
  "Rotterdam Kralingen", "Cork City Centre", "Salthill, Galway", "Kilkenny City",
  "Wicklow Town", "Dublin 2 (City Centre)",
];

const NAMES = [
  "Marlborough Residence", "The Waterside", "Elm Grove House", "Portobello Harbour Duplex",
  "Cherrywood Manor", "Monkstown Period House", "Grand Canal Dock Apartments", "Dawson Street Penthouse",
  "Blackrock Village Semi", "Howth Village Cottage", "Malahide Road Family Home", "Zuidas Canal Apartment",
  "Overvecht New Development", "Kralingen Loft", "Salthill Bungalow", "Kilkenny Georgian Townhouse",
  "Wicklow Hills Detached", "Sandyford Starter Home", "Cork Docklands Riverside", "Dublin 2 Studio Collection",
];

const ENERGY_LABELS = ["A+++", "A++", "A+", "A", "B", "C", "D"];

function buildProperty(n: number): Property {
  const type = pick(["House", "Apartment", "Condo", "Townhouse", "Land", "Commercial"]);
  const status = intBetween(1, 10) <= 6 ? "available" : intBetween(1, 10) <= 8 ? "under offer" : "sold";
  const price = intBetween(28, 195) * 10000;
  const bedrooms = type === "Land" || type === "Commercial" ? null : intBetween(1, 5);
  return {
    id: demoId("property", n),
    name: NAMES[(n - 1) % NAMES.length],
    location: LOCATIONS[(n - 1) % LOCATIONS.length],
    price,
    property_type: type,
    status,
    square_meters: intBetween(45, 320),
    bedrooms,
    bathrooms: bedrooms ? intBetween(1, 3) : null,
    garden_size: chance(0.5) ? intBetween(0, 150) : null,
    energy_label: pick(ENERGY_LABELS),
    image_urls: [],
    description:
      `A well-presented ${type.toLowerCase()} in ${LOCATIONS[(n - 1) % LOCATIONS.length]}, offering ` +
      `${bedrooms ? `${bedrooms} bedroom${bedrooms > 1 ? "s" : ""} and ` : ""}excellent access to local amenities and transport links.`,
    created_at: daysAgoISO(intBetween(2, 220)),
  };
}

export const DEMO_PROPERTIES: Property[] = Array.from({ length: 18 }, (_, i) => buildProperty(i + 1));
