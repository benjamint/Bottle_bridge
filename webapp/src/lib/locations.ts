// Supported countries and their cities/neighborhoods

export interface LocationData {
  country: string;
  cities: {
    name: string;
    neighborhoods: string[];
  }[];
}

export const supportedLocations: LocationData[] = [
  {
    country: "Hungary",
    cities: [
      {
        name: "Budapest",
        neighborhoods: [
          "District I (Várkerület)",
          "District II (Rózsadomb)",
          "District III (Óbuda)",
          "District IV (Újpest)",
          "District V (Belváros)",
          "District VI (Terézváros)",
          "District VII (Erzsébetváros)",
          "District VIII (Józsefváros)",
          "District IX (Ferencváros)",
          "District X (Kőbánya)",
          "District XI (Újbuda)",
          "District XII (Hegyvidék)",
          "District XIII (Angyalföld)",
          "District XIV (Zugló)",
          "District XV (Rákospalota)",
          "District XVI (Árpádföld)",
          "District XVII (Rákosmente)",
          "District XVIII (Pestszentlőrinc)",
          "District XIX (Kispest)",
          "District XX (Pesterzsébet)",
          "District XXI (Csepel)",
          "District XXII (Budafok)",
          "District XXIII (Soroksár)",
        ],
      },
      {
        name: "Debrecen",
        neighborhoods: ["Belváros", "Nagyerdő", "Tócóskert", "Józsa", "Szabadságtelep"],
      },
      {
        name: "Szeged",
        neighborhoods: ["Belváros", "Alsóváros", "Felsőváros", "Újszeged", "Tarján"],
      },
      {
        name: "Miskolc",
        neighborhoods: ["Belváros", "Avas", "Diósgyőr", "Egyetemváros", "Lillafüred"],
      },
      {
        name: "Pécs",
        neighborhoods: ["Belváros", "Mecsekoldal", "Uránváros", "Kertváros", "Meszes"],
      },
    ],
  },
  {
    country: "Germany",
    cities: [
      {
        name: "Berlin",
        neighborhoods: [
          "Mitte",
          "Prenzlauer Berg",
          "Kreuzberg",
          "Friedrichshain",
          "Neukölln",
          "Charlottenburg",
          "Wilmersdorf",
          "Schöneberg",
          "Tempelhof",
          "Wedding",
          "Moabit",
          "Tiergarten",
          "Pankow",
          "Lichtenberg",
          "Treptow",
          "Köpenick",
          "Steglitz",
          "Zehlendorf",
          "Spandau",
          "Reinickendorf",
        ],
      },
    ],
  },
];

export function getCountries(): string[] {
  return supportedLocations.map((loc) => loc.country);
}

export function getCities(country: string): string[] {
  const location = supportedLocations.find((loc) => loc.country === country);
  return location ? location.cities.map((city) => city.name) : [];
}

export function getNeighborhoods(country: string, city: string): string[] {
  const location = supportedLocations.find((loc) => loc.country === country);
  if (!location) return [];
  const cityData = location.cities.find((c) => c.name === city);
  return cityData ? cityData.neighborhoods : [];
}
