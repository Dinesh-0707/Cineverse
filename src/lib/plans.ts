export type Plan = {
  id: string;
  name: string;
  monthlyPrice: number;
  quality: string;
  devices: string;
  audio: string;
  badge?: string;
};

export const PLANS: Plan[] = [
  {
    id: "mobile",
    name: "Mobile",
    monthlyPrice: 6.99,
    quality: "480p",
    devices: "Phone, tablet",
    audio: "Stereo",
  },
  {
    id: "basic",
    name: "Basic",
    monthlyPrice: 9.99,
    quality: "1080p Full HD",
    devices: "2 devices at once",
    audio: "Stereo",
  },
  {
    id: "standard",
    name: "Standard",
    monthlyPrice: 12.99,
    quality: "1080p Full HD",
    devices: "4 devices at once",
    audio: "5.1 Surround",
  },
  {
    id: "premium",
    name: "Premium",
    monthlyPrice: 15.99,
    quality: "4K Ultra HD + HDR",
    devices: "4 devices at once",
    audio: "5.1 Surround",
  },
  {
    id: "theatre",
    name: "Theatre Ultra",
    monthlyPrice: 19.99,
    quality: "4K Ultra HD + HDR",
    devices: "6 devices at once",
    audio: "Dolby Atmos",
    badge: "Cineverse Theatre early access",
  },
];

export const ANNUAL_DISCOUNT = 0.15;

export function annualMonthlyEquivalent(monthlyPrice: number) {
  return monthlyPrice * (1 - ANNUAL_DISCOUNT);
}

export function findPlan(id: string) {
  return PLANS.find((p) => p.id === id);
}
