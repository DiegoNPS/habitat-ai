export const COMMUNES = [
  "Providencia",
  "Ñuñoa",
  "Las Condes",
  "Santiago Centro",
  "La Florida",
  "Macul",
  "Vitacura",
] as const;
export type Commune = (typeof COMMUNES)[number];
export type PropertyStatus = "available" | "reserved" | "sold";
export interface Property {
  id: string;
  slug: string;
  title: string;
  commune: Commune;
  neighborhood: string;
  addressLabel: string;
  latitude: number;
  longitude: number;
  priceUf: number;
  usableM2: number;
  totalM2: number;
  bedrooms: number;
  bathrooms: number;
  parking: number;
  storage: number;
  commonExpensesClp: number;
  orientation: string;
  builtYear: number;
  condition: "Excelente" | "Bueno" | "Por renovar";
  status: PropertyStatus;
  petsAllowed: boolean | null;
  floor: number;
  metroDistanceM: number | null;
  amenities: string[];
  description: string;
  image: string;
  gallery: string[];
  hasTour: boolean;
  suggestedRentClp: number | null;
  dataKind: "synthetic";
}
export interface Filters {
  query?: string;
  communes?: Commune[];
  maxUf?: number;
  minUf?: number;
  bedrooms?: number;
  minBathrooms?: number;
  minUsableM2?: number;
  parking?: boolean;
  storage?: boolean;
  pets?: boolean;
  nearMetro?: boolean;
  tourOnly?: boolean;
  status?: PropertyStatus;
  sort?: "relevance" | "price-asc" | "price-desc" | "area-desc" | "commune";
}
export interface SearchInterpretation {
  filters: Filters;
  explanation: string[];
  unresolved: string[];
  engine: "rules" | "model";
}
export interface PointOfInterest {
  id: string;
  name: string;
  category: "metro" | "park" | "hospital" | "school" | "supermarket";
  latitude: number;
  longitude: number;
  provenance: "verified" | "synthetic";
  source: string;
}
export interface Inquiry {
  id: string;
  propertyId: string;
  kind: "visit" | "information";
  preferredDate: string | null;
  message: string;
  status: "new" | "contacted" | "scheduled" | "closed";
  createdAt: string;
  events: { status: Inquiry["status"]; at: string }[];
}
