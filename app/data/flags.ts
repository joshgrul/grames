export type RegionFilter =
  | "All"
  | "Europe"
  | "Americas"
  | "Asia"
  | "Africa & Oceania";

export interface FlagEntry {
  code: string;
  name: string;
  flag: string;
  region: Exclude<RegionFilter, "All">;
  capital: string;
}

export const FLAGS: FlagEntry[] = [
  // Americas
  { code: "us", name: "United States", flag: "🇺🇸", region: "Americas", capital: "Washington, D.C." },
  { code: "ca", name: "Canada", flag: "🇨🇦", region: "Americas", capital: "Ottawa" },
  { code: "mx", name: "Mexico", flag: "🇲🇽", region: "Americas", capital: "Mexico City" },
  { code: "br", name: "Brazil", flag: "🇧🇷", region: "Americas", capital: "Brasilia" },
  { code: "ar", name: "Argentina", flag: "🇦🇷", region: "Americas", capital: "Buenos Aires" },
  { code: "co", name: "Colombia", flag: "🇨🇴", region: "Americas", capital: "Bogota" },
  { code: "cl", name: "Chile", flag: "🇨🇱", region: "Americas", capital: "Santiago" },
  { code: "pe", name: "Peru", flag: "🇵🇪", region: "Americas", capital: "Lima" },
  { code: "ve", name: "Venezuela", flag: "🇻🇪", region: "Americas", capital: "Caracas" },
  { code: "cr", name: "Costa Rica", flag: "🇨🇷", region: "Americas", capital: "San Jose" },
  { code: "pa", name: "Panama", flag: "🇵🇦", region: "Americas", capital: "Panama City" },
  { code: "cu", name: "Cuba", flag: "🇨🇺", region: "Americas", capital: "Havana" },
  { code: "do", name: "Dominican Republic", flag: "🇩🇴", region: "Americas", capital: "Santo Domingo" },
  { code: "ht", name: "Haiti", flag: "🇭🇹", region: "Americas", capital: "Port-au-Prince" },
  { code: "jm", name: "Jamaica", flag: "🇯🇲", region: "Americas", capital: "Kingston" },
  { code: "ec", name: "Ecuador", flag: "🇪🇨", region: "Americas", capital: "Quito" },
  { code: "bo", name: "Bolivia", flag: "🇧🇴", region: "Americas", capital: "Sucre" },
  { code: "py", name: "Paraguay", flag: "🇵🇾", region: "Americas", capital: "Asuncion" },
  { code: "uy", name: "Uruguay", flag: "🇺🇾", region: "Americas", capital: "Montevideo" },
  { code: "gt", name: "Guatemala", flag: "🇬🇹", region: "Americas", capital: "Guatemala City" },
  { code: "pr", name: "Puerto Rico", flag: "🇵🇷", region: "Americas", capital: "San Juan" },

  // Europe
  { code: "gb", name: "United Kingdom", flag: "🇬🇧", region: "Europe", capital: "London" },
  { code: "de", name: "Germany", flag: "🇩🇪", region: "Europe", capital: "Berlin" },
  { code: "fr", name: "France", flag: "🇫🇷", region: "Europe", capital: "Paris" },
  { code: "it", name: "Italy", flag: "🇮🇹", region: "Europe", capital: "Rome" },
  { code: "es", name: "Spain", flag: "🇪🇸", region: "Europe", capital: "Madrid" },
  { code: "se", name: "Sweden", flag: "🇸🇪", region: "Europe", capital: "Stockholm" },
  { code: "no", name: "Norway", flag: "🇳🇴", region: "Europe", capital: "Oslo" },
  { code: "fi", name: "Finland", flag: "🇫🇮", region: "Europe", capital: "Helsinki" },
  { code: "dk", name: "Denmark", flag: "🇩🇰", region: "Europe", capital: "Copenhagen" },
  { code: "nl", name: "Netherlands", flag: "🇳🇱", region: "Europe", capital: "Amsterdam" },
  { code: "be", name: "Belgium", flag: "🇧🇪", region: "Europe", capital: "Brussels" },
  { code: "ch", name: "Switzerland", flag: "🇨🇭", region: "Europe", capital: "Bern" },
  { code: "pt", name: "Portugal", flag: "🇵🇹", region: "Europe", capital: "Lisbon" },
  { code: "ie", name: "Ireland", flag: "🇮🇪", region: "Europe", capital: "Dublin" },
  { code: "gr", name: "Greece", flag: "🇬🇷", region: "Europe", capital: "Athens" },
  { code: "pl", name: "Poland", flag: "🇵🇱", region: "Europe", capital: "Warsaw" },
  { code: "ua", name: "Ukraine", flag: "🇺🇦", region: "Europe", capital: "Kyiv" },
  { code: "is", name: "Iceland", flag: "🇮🇸", region: "Europe", capital: "Reykjavik" },
  { code: "cz", name: "Czech Republic", flag: "🇨🇿", region: "Europe", capital: "Prague" },
  { code: "at", name: "Austria", flag: "🇦🇹", region: "Europe", capital: "Vienna" },
  { code: "hu", name: "Hungary", flag: "🇭🇺", region: "Europe", capital: "Budapest" },
  { code: "ro", name: "Romania", flag: "🇷🇴", region: "Europe", capital: "Bucharest" },
  { code: "bg", name: "Bulgaria", flag: "🇧🇬", region: "Europe", capital: "Sofia" },
  { code: "hr", name: "Croatia", flag: "🇭🇷", region: "Europe", capital: "Zagreb" },
  { code: "si", name: "Slovenia", flag: "🇸🇮", region: "Europe", capital: "Ljubljana" },
  { code: "sk", name: "Slovakia", flag: "🇸🇰", region: "Europe", capital: "Bratislava" },
  { code: "lt", name: "Lithuania", flag: "🇱🇹", region: "Europe", capital: "Vilnius" },
  { code: "lv", name: "Latvia", flag: "🇱🇻", region: "Europe", capital: "Riga" },
  { code: "ee", name: "Estonia", flag: "🇪🇪", region: "Europe", capital: "Tallinn" },
  { code: "by", name: "Belarus", flag: "🇧🇾", region: "Europe", capital: "Minsk" },
  { code: "rs", name: "Serbia", flag: "🇷🇸", region: "Europe", capital: "Belgrade" },

  // Asia
  { code: "jp", name: "Japan", flag: "🇯🇵", region: "Asia", capital: "Tokyo" },
  { code: "cn", name: "China", flag: "🇨🇳", region: "Asia", capital: "Beijing" },
  { code: "kr", name: "South Korea", flag: "🇰🇷", region: "Asia", capital: "Seoul" },
  { code: "in", name: "India", flag: "🇮🇳", region: "Asia", capital: "New Delhi" },
  { code: "ru", name: "Russia", flag: "🇷🇺", region: "Asia", capital: "Moscow" },
  { code: "tr", name: "Turkey", flag: "🇹🇷", region: "Asia", capital: "Ankara" },
  { code: "sa", name: "Saudi Arabia", flag: "🇸🇦", region: "Asia", capital: "Riyadh" },
  { code: "ae", name: "United Arab Emirates", flag: "🇦🇪", region: "Asia", capital: "Abu Dhabi" },
  { code: "vn", name: "Vietnam", flag: "🇻🇳", region: "Asia", capital: "Hanoi" },
  { code: "th", name: "Thailand", flag: "🇹🇭", region: "Asia", capital: "Bangkok" },
  { code: "ph", name: "Philippines", flag: "🇵🇭", region: "Asia", capital: "Manila" },
  { code: "id", name: "Indonesia", flag: "🇮🇩", region: "Asia", capital: "Jakarta" },
  { code: "my", name: "Malaysia", flag: "🇲🇾", region: "Asia", capital: "Kuala Lumpur" },
  { code: "sg", name: "Singapore", flag: "🇸🇬", region: "Asia", capital: "Singapore" },
  { code: "il", name: "Israel", flag: "🇮🇱", region: "Asia", capital: "Jerusalem" },
  { code: "pk", name: "Pakistan", flag: "🇵🇰", region: "Asia", capital: "Islamabad" },
  { code: "bd", name: "Bangladesh", flag: "🇧🇩", region: "Asia", capital: "Dhaka" },
  { code: "kz", name: "Kazakhstan", flag: "🇰🇿", region: "Asia", capital: "Astana" },
  { code: "uz", name: "Uzbekistan", flag: "🇺🇿", region: "Asia", capital: "Tashkent" },
  { code: "qa", name: "Qatar", flag: "🇶🇦", region: "Asia", capital: "Doha" },
  { code: "kw", name: "Kuwait", flag: "🇰🇼", region: "Asia", capital: "Kuwait City" },
  { code: "om", name: "Oman", flag: "🇴🇲", region: "Asia", capital: "Muscat" },
  { code: "iq", name: "Iraq", flag: "🇮🇶", region: "Asia", capital: "Baghdad" },
  { code: "ir", name: "Iran", flag: "🇮🇷", region: "Asia", capital: "Tehran" },
  { code: "sy", name: "Syria", flag: "🇸🇾", region: "Asia", capital: "Damascus" },
  { code: "lb", name: "Lebanon", flag: "🇱🇧", region: "Asia", capital: "Beirut" },
  { code: "jo", name: "Jordan", flag: "🇯🇴", region: "Asia", capital: "Amman" },
  { code: "np", name: "Nepal", flag: "🇳🇵", region: "Asia", capital: "Kathmandu" },
  { code: "lk", name: "Sri Lanka", flag: "🇱🇰", region: "Asia", capital: "Sri Jayawardenepura Kotte" },
  { code: "af", name: "Afghanistan", flag: "🇦🇫", region: "Asia", capital: "Kabul" },
  { code: "mn", name: "Mongolia", flag: "🇲🇳", region: "Asia", capital: "Ulaanbaatar" },
  { code: "kh", name: "Cambodia", flag: "🇰🇭", region: "Asia", capital: "Phnom Penh" },
  { code: "la", name: "Laos", flag: "🇱🇦", region: "Asia", capital: "Vientiane" },
  { code: "mm", name: "Myanmar", flag: "🇲🇲", region: "Asia", capital: "Naypyidaw" },
  { code: "kp", name: "North Korea", flag: "🇰🇵", region: "Asia", capital: "Pyongyang" },
  { code: "ge", name: "Georgia", flag: "🇬🇪", region: "Asia", capital: "Tbilisi" },
  { code: "am", name: "Armenia", flag: "🇦🇲", region: "Asia", capital: "Yerevan" },
  { code: "az", name: "Azerbaijan", flag: "🇦🇿", region: "Asia", capital: "Baku" },

  // Africa & Oceania
  { code: "au", name: "Australia", flag: "🇦🇺", region: "Africa & Oceania", capital: "Canberra" },
  { code: "nz", name: "New Zealand", flag: "🇳🇿", region: "Africa & Oceania", capital: "Wellington" },
  { code: "za", name: "South Africa", flag: "🇿🇦", region: "Africa & Oceania", capital: "Pretoria" },
  { code: "eg", name: "Egypt", flag: "🇪🇬", region: "Africa & Oceania", capital: "Cairo" },
  { code: "ng", name: "Nigeria", flag: "🇳🇬", region: "Africa & Oceania", capital: "Abuja" },
  { code: "ke", name: "Kenya", flag: "🇰🇪", region: "Africa & Oceania", capital: "Nairobi" },
  { code: "ma", name: "Morocco", flag: "🇲🇦", region: "Africa & Oceania", capital: "Rabat" },
  { code: "dz", name: "Algeria", flag: "🇩🇿", region: "Africa & Oceania", capital: "Algiers" },
  { code: "tn", name: "Tunisia", flag: "🇹🇳", region: "Africa & Oceania", capital: "Tunis" },
  { code: "et", name: "Ethiopia", flag: "🇪🇹", region: "Africa & Oceania", capital: "Addis Ababa" },
  { code: "gh", name: "Ghana", flag: "🇬🇭", region: "Africa & Oceania", capital: "Accra" },
  { code: "ci", name: "Ivory Coast", flag: "🇨🇮", region: "Africa & Oceania", capital: "Yamoussoukro" },
  { code: "sn", name: "Senegal", flag: "🇸🇳", region: "Africa & Oceania", capital: "Dakar" },
  { code: "ao", name: "Angola", flag: "🇦🇴", region: "Africa & Oceania", capital: "Luanda" },
  { code: "cd", name: "DR Congo", flag: "🇨🇩", region: "Africa & Oceania", capital: "Kinshasa" },
  { code: "mg", name: "Madagascar", flag: "🇲🇬", region: "Africa & Oceania", capital: "Antananarivo" },
  { code: "tz", name: "Tanzania", flag: "🇹🇿", region: "Africa & Oceania", capital: "Dodoma" },
];

export const REGIONS: RegionFilter[] = [
  "All",
  "Europe",
  "Americas",
  "Asia",
  "Africa & Oceania",
];
