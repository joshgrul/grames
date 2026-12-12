import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { feature } from "topojson-client";
import { geoAzimuthalEqualArea, geoCentroid, geoArea, geoPath, geoDistance } from "d3-geo";

const require = createRequire(import.meta.url);
const atlas = require("world-atlas/countries-110m.json");

/**
 * Curated list of 52 iconic, visually recognizable countries (ISO numeric IDs from Natural Earth 110m).
 */
const TARGET_COUNTRIES = [
  { id: "840", code: "us", name: "United States", continent: "North America", capital: "Washington, D.C.", fact: "Spans 6 time zones across North America and the Pacific.", maxDistRad: 0.9 },
  { id: "124", code: "ca", name: "Canada", continent: "North America", capital: "Ottawa", fact: "Has the longest coastline of any country in the world.", maxDistRad: 1.5 },
  { id: "484", code: "mx", name: "Mexico", continent: "North America", capital: "Mexico City", fact: "Home to the ancient Aztec and Maya civilizations.", maxDistRad: 0.6 },
  { id: "076", code: "br", name: "Brazil", continent: "South America", capital: "Brasilia", fact: "Contains roughly 60% of the Amazon Rainforest.", maxDistRad: 0.9 },
  { id: "032", code: "ar", name: "Argentina", continent: "South America", capital: "Buenos Aires", fact: "Home to Patagonia and the Andes' tallest peak, Aconcagua.", maxDistRad: 0.9 },
  { id: "152", code: "cl", name: "Chile", continent: "South America", capital: "Santiago", fact: "Stretches over 4,300 km north to south along the Pacific.", maxDistRad: 1.1 },
  { id: "604", code: "pe", name: "Peru", continent: "South America", capital: "Lima", fact: "Home to Machu Picchu high in the Andes Mountains.", maxDistRad: 0.6 },
  { id: "170", code: "co", name: "Colombia", continent: "South America", capital: "Bogota", fact: "The only South American country bordering both the Pacific and Caribbean.", maxDistRad: 0.6 },
  { id: "192", code: "cu", name: "Cuba", continent: "North America", capital: "Havana", fact: "The largest island nation in the Caribbean.", maxDistRad: 0.4 },
  { id: "826", code: "gb", name: "United Kingdom", continent: "Europe", capital: "London", fact: "Consists of England, Scotland, Wales, and Northern Ireland.", maxDistRad: 0.4 },
  { id: "372", code: "ie", name: "Ireland", continent: "Europe", capital: "Dublin", fact: "Nicknamed the Emerald Isle for its lush green landscapes.", maxDistRad: 0.3 },
  { id: "250", code: "fr", name: "France", continent: "Europe", capital: "Paris", fact: "Its mainland shape is famously known as L'Hexagone.", maxDistRad: 0.35 },
  { id: "724", code: "es", name: "Spain", continent: "Europe", capital: "Madrid", fact: "Occupies most of the Iberian Peninsula in southwestern Europe.", maxDistRad: 0.35 },
  { id: "620", code: "pt", name: "Portugal", continent: "Europe", capital: "Lisbon", fact: "Occupies the western coast of the Iberian Peninsula.", maxDistRad: 0.3 },
  { id: "380", code: "it", name: "Italy", continent: "Europe", capital: "Rome", fact: "Instantly recognizable for its iconic high-heeled boot peninsula.", maxDistRad: 0.35 },
  { id: "276", code: "de", name: "Germany", continent: "Europe", capital: "Berlin", fact: "Shares borders with nine neighboring European countries.", maxDistRad: 0.35 },
  { id: "616", code: "pl", name: "Poland", continent: "Europe", capital: "Warsaw", fact: "Located in Central Europe along the Baltic Sea coast.", maxDistRad: 0.35 },
  { id: "804", code: "ua", name: "Ukraine", continent: "Europe", capital: "Kyiv", fact: "The largest country located entirely within Europe.", maxDistRad: 0.4 },
  { id: "300", code: "gr", name: "Greece", continent: "Europe", capital: "Athens", fact: "Comprises a mountainous mainland and thousands of Aegean islands.", maxDistRad: 0.35 },
  { id: "578", code: "no", name: "Norway", continent: "Europe", capital: "Oslo", fact: "Famous for deep coastal fjords stretching up into the Arctic.", maxDistRad: 0.45 },
  { id: "752", code: "se", name: "Sweden", continent: "Europe", capital: "Stockholm", fact: "The largest Nordic country on the Scandinavian Peninsula.", maxDistRad: 0.45 },
  { id: "246", code: "fi", name: "Finland", continent: "Europe", capital: "Helsinki", fact: "Known as the Land of a Thousand Lakes.", maxDistRad: 0.4 },
  { id: "352", code: "is", name: "Iceland", continent: "Europe", capital: "Reykjavik", fact: "A volcanic island straddling the Mid-Atlantic Ridge.", maxDistRad: 0.3 },
  { id: "756", code: "ch", name: "Switzerland", continent: "Europe", capital: "Bern", fact: "Landlocked in the Alps and famed for alpine peaks and precision watches.", maxDistRad: 0.25 },
  { id: "040", code: "at", name: "Austria", continent: "Europe", capital: "Vienna", fact: "A landlocked Central European country shaped around the Eastern Alps.", maxDistRad: 0.25 },
  { id: "528", code: "nl", name: "Netherlands", continent: "Europe", capital: "Amsterdam", fact: "A low-lying North Sea country famed for canals, windmills, and tulips.", maxDistRad: 0.25 },
  { id: "642", code: "ro", name: "Romania", continent: "Europe", capital: "Bucharest", fact: "Home to Transylvania and the Carpathian Mountains.", maxDistRad: 0.3 },
  { id: "191", code: "hr", name: "Croatia", continent: "Europe", capital: "Zagreb", fact: "Its distinctive crescent coastline hugs the Adriatic Sea.", maxDistRad: 0.3 },
  { id: "792", code: "tr", name: "Turkey", continent: "Asia", capital: "Ankara", fact: "Bridges Eastern Europe and Western Asia across the Bosphorus.", maxDistRad: 0.45 },
  { id: "643", code: "ru", name: "Russia", continent: "Asia", capital: "Moscow", fact: "The largest country on Earth by land area, spanning 11 time zones.", maxDistRad: 2.5 },
  { id: "156", code: "cn", name: "China", continent: "Asia", capital: "Beijing", fact: "Home to the Great Wall and the Yangtze River.", maxDistRad: 0.9 },
  { id: "356", code: "in", name: "India", continent: "Asia", capital: "New Delhi", fact: "Its triangular southern peninsula juts deep into the Indian Ocean.", maxDistRad: 0.7 },
  { id: "392", code: "jp", name: "Japan", continent: "Asia", capital: "Tokyo", fact: "An East Asian archipelago of four main islands and Mount Fuji.", maxDistRad: 0.45 },
  { id: "410", code: "kr", name: "South Korea", continent: "Asia", capital: "Seoul", fact: "Occupies the southern half of the Korean Peninsula.", maxDistRad: 0.3 },
  { id: "764", code: "th", name: "Thailand", continent: "Asia", capital: "Bangkok", fact: "Its outline extends down the narrow Malay Peninsula.", maxDistRad: 0.4 },
  { id: "704", code: "vn", name: "Vietnam", continent: "Asia", capital: "Hanoi", fact: "Forms a distinctive S-shape along the South China Sea.", maxDistRad: 0.4 },
  { id: "360", code: "id", name: "Indonesia", continent: "Asia", capital: "Jakarta", fact: "The world's largest island archipelago, spanning over 17,000 islands.", maxDistRad: 1.0 },
  { id: "608", code: "ph", name: "Philippines", continent: "Asia", capital: "Manila", fact: "A Southeast Asian archipelago of more than 7,000 islands.", maxDistRad: 0.45 },
  { id: "682", code: "sa", name: "Saudi Arabia", continent: "Asia", capital: "Riyadh", fact: "Covers the bulk of the Arabian Peninsula.", maxDistRad: 0.55 },
  { id: "364", code: "ir", name: "Iran", continent: "Asia", capital: "Tehran", fact: "Sits between the Caspian Sea and the Persian Gulf.", maxDistRad: 0.5 },
  { id: "398", code: "kz", name: "Kazakhstan", continent: "Asia", capital: "Astana", fact: "The world's largest landlocked country.", maxDistRad: 0.7 },
  { id: "496", code: "mn", name: "Mongolia", continent: "Asia", capital: "Ulaanbaatar", fact: "Known for vast open steppe and the Gobi Desert.", maxDistRad: 0.55 },
  { id: "036", code: "au", name: "Australia", continent: "Oceania", capital: "Canberra", fact: "Both a country and a continent surrounded by Indian and Pacific oceans.", maxDistRad: 0.9 },
  { id: "554", code: "nz", name: "New Zealand", continent: "Oceania", capital: "Wellington", fact: "Consists of two dramatic main islands in the southwestern Pacific.", maxDistRad: 0.45 },
  { id: "818", code: "eg", name: "Egypt", continent: "Africa", capital: "Cairo", fact: "Defined by the Nile River delta and the Sinai Peninsula.", maxDistRad: 0.45 },
  { id: "710", code: "za", name: "South Africa", continent: "Africa", capital: "Pretoria", fact: "Sits at the southernmost tip of the African continent.", maxDistRad: 0.45 },
  { id: "504", code: "ma", name: "Morocco", continent: "Africa", capital: "Rabat", fact: "Borders both the Atlantic Ocean and the Mediterranean Sea.", maxDistRad: 0.4 },
  { id: "566", code: "ng", name: "Nigeria", continent: "Africa", capital: "Abuja", fact: "Africa's most populous country on the Gulf of Guinea.", maxDistRad: 0.4 },
  { id: "404", code: "ke", name: "Kenya", continent: "Africa", capital: "Nairobi", fact: "Straddles the Equator in East Africa along the Great Rift Valley.", maxDistRad: 0.4 },
  { id: "450", code: "mg", name: "Madagascar", continent: "Africa", capital: "Antananarivo", fact: "The world's fourth-largest island, off Africa's southeastern coast.", maxDistRad: 0.4 },
  { id: "231", code: "et", name: "Ethiopia", continent: "Africa", capital: "Addis Ababa", fact: "Located in the Horn of Africa and home to the Ethiopian Highlands.", maxDistRad: 0.4 },
  { id: "012", code: "dz", name: "Algeria", continent: "Africa", capital: "Algiers", fact: "The largest country in Africa by land area.", maxDistRad: 0.55 },
];

const geo = feature(atlas, atlas.objects.countries);
const featureById = new Map(geo.features.map((f) => [String(f.id).padStart(3, "0"), f]));

function filterMainPolygons(feat, maxDistRad) {
  if (feat.geometry.type !== "MultiPolygon") return feat;

  const polys = feat.geometry.coordinates.map((coords) => {
    const polyFeat = { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: coords } };
    return {
      coords,
      area: geoArea(polyFeat),
      centroid: geoCentroid(polyFeat),
    };
  });

  polys.sort((a, b) => b.area - a.area);
  const anchor = polys[0];
  const kept = polys.filter((p) => {
    if (p === anchor) return true;
    return geoDistance(p.centroid, anchor.centroid) <= maxDistRad;
  });

  return {
    type: "Feature",
    properties: feat.properties,
    geometry: {
      type: "MultiPolygon",
      coordinates: kept.map((p) => p.coords),
    },
  };
}

function roundPath(d) {
  return d.replace(/-?\d+\.\d+/g, (m) => Number(m).toFixed(1));
}

const results = [];
for (const entry of TARGET_COUNTRIES) {
  const raw = featureById.get(entry.id);
  if (!raw) {
    console.warn(`Missing feature for ${entry.name} (${entry.id})`);
    continue;
  }

  const cleaned = filterMainPolygons(raw, entry.maxDistRad);
  const [lon, lat] = geoCentroid(cleaned);
  const projection = geoAzimuthalEqualArea()
    .rotate([-lon, -lat])
    .fitExtent(
      [
        [22, 18],
        [298, 222],
      ],
      cleaned
    );

  const pathGenerator = geoPath(projection);
  const svgPath = pathGenerator(cleaned);
  if (!svgPath) {
    console.warn(`Empty SVG path for ${entry.name}`);
    continue;
  }

  results.push({
    code: entry.code,
    name: entry.name,
    continent: entry.continent,
    capital: entry.capital,
    fact: entry.fact,
    path: roundPath(svgPath),
  });
}

const outPath = path.resolve("app/data/countries.ts");
const fileContent = `// Auto-generated from Natural Earth 110m (world-atlas) via scripts/generate-country-paths.mjs
// ViewBox for every silhouette: 0 0 320 240

export interface CountrySilhouette {
  code: string;
  name: string;
  continent: string;
  capital: string;
  fact: string;
  path: string;
}

export const COUNTRY_SILHOUETTES: CountrySilhouette[] = ${JSON.stringify(results, null, 2)};
`;

fs.writeFileSync(outPath, fileContent, "utf8");
console.log(`Generated ${results.length} accurate country silhouettes -> ${outPath}`);
