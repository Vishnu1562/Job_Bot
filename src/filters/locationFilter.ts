export const INDIA_LOCATION_KEYWORDS = [
  'india',
  // Kochi / Kerala / Technopark
  'kochi',
  'cochin',
  'infopark',
  'kerala',
  'trivandrum',
  'thiruvananthapuram',
  'technopark',
  'calicut',
  'kozhikode',
  // Bengaluru / Karnataka
  'bangalore',
  'bengaluru',
  'karnataka',
  'whitefield',
  'electronic city',
  'manyata',
  'bellandur',
  'mysore',
  'mysuru',
  // Hyderabad / Telangana / AP
  'hyderabad',
  'telangana',
  'hitec city',
  'cyberabad',
  'gachibowli',
  'madhapur',
  'kondapur',
  'visakhapatnam',
  'vizag',
  // Pune / Mumbai / Maharashtra
  'pune',
  'maharashtra',
  'hinjawadi',
  'magarpatta',
  'kharadi',
  'mumbai',
  'navi mumbai',
  'airoli',
  'thane',
  // Chennai / Coimbatore / Tamil Nadu
  'chennai',
  'tamil nadu',
  'omr',
  'tidel',
  'tidel park',
  'guindy',
  'siruseri',
  'coimbatore',
  // Delhi NCR
  'delhi',
  'ncr',
  'noida',
  'greater noida',
  'gurgaon',
  'gurugram',
  'faridabad',
  'cyber city',
  // East & West
  'kolkata',
  'west bengal',
  'salt lake',
  'sector v',
  'new town',
  'ahmedabad',
  'gujarat',
  'gift city',
  // Remote & Global
  'remote - in',
  'remote in',
  'remote - india',
  'remote (india)',
  'india (remote)',
  'worldwide',
  'anywhere',
  'global'
];

export const EXCLUDED_REGIONS = [
  'us only',
  'usa only',
  'united states only',
  'us / canada only',
  'uk only',
  'united kingdom only',
  'europe only',
  'eu only',
  'latam only',
  'canada only'
];

export const SOUTH_INDIA_LOCATIONS: RegExp[] = [
  /\bsouth\s+india\b/i,
  // Kerala
  /\bkerala\b/i,
  /\bkochi\b/i,
  /\bcochin\b/i,
  /\binfopark\b/i,
  /\btrivandrum\b/i,
  /\bthiruvananthapuram\b/i,
  /\btechnopark\b/i,
  /\bcalicut\b/i,
  /\bkozhikode\b/i,
  /\bpalakkad\b/i,
  /\bthrissur\b/i,
  /\btrichur\b/i,
  /\bernakulam\b/i,
  /\bkollam\b/i,
  /\bkottayam\b/i,
  /\bkannur\b/i,
  /\balappuzha\b/i,
  /\bmalappuram\b/i,
  /\bkasaragod\b/i,
  /\bidukki\b/i,
  /\bpathanamthitta\b/i,
  /\bwayanad\b/i,
  // Tamil Nadu
  /\btamil\s*nadu\b/i,
  /\bchennai\b/i,
  /\bmadras\b/i,
  /\bomr\b/i,
  /\btidel\b/i,
  /\bguindy\b/i,
  /\bsiruseri\b/i,
  /\bcoimbatore\b/i,
  /\bmadurai\b/i,
  /\btrichy\b/i,
  /\btiruchirappalli\b/i,
  /\bsalem\b/i,
  /\berode\b/i,
  /\btirunelveli\b/i,
  /\bvellore\b/i,
  /\bhosur\b/i,
  /\bthanjavur\b/i,
  /\bpollachi\b/i,
  /\bkarur\b/i,
  /\booty\b/i,
  /\bdindigul\b/i,
  /\bnamakkal\b/i,
  /\bthoothukudi\b/i,
  /\btuticorin\b/i,
  /\bnagercoil\b/i,
  /\bkanchipuram\b/i,
  // Karnataka
  /\bkarnataka\b/i,
  /\bbangalore\b/i,
  /\bbengaluru\b/i,
  /\bwhitefield\b/i,
  /\belectronic\s+city\b/i,
  /\bmanyata\b/i,
  /\bbellandur\b/i,
  /\bmysore\b/i,
  /\bmysuru\b/i,
  /\bmangalore\b/i,
  /\bmangaluru\b/i,
  /\bhubli\b/i,
  /\bhubballi\b/i,
  /\bdharwad\b/i,
  /\bbelgaum\b/i,
  /\bbelagavi\b/i,
  /\btumkur\b/i,
  /\btumakuru\b/i,
  /\bdavangere\b/i,
  /\bshimoga\b/i,
  /\bshivamogga\b/i,
  /\budupi\b/i,
  /\bhassan\b/i,
  /\bmandya\b/i,
  /\bgulbarga\b/i,
  /\bkalaburagi\b/i,
  /\bbidar\b/i,
  /\bkolar\b/i,
  /\bchickmagalur\b/i,
  // Telangana
  /\btelangana\b/i,
  /\bhyderabad\b/i,
  /\bsecunderabad\b/i,
  /\bhitec\s+city\b/i,
  /\bcyberabad\b/i,
  /\bgachibowli\b/i,
  /\bmadhapur\b/i,
  /\bkondapur\b/i,
  /\bwarangal\b/i,
  /\bnizamabad\b/i,
  /\bkarimnagar\b/i,
  /\bkhammam\b/i,
  // Andhra Pradesh
  /\bandhra\s+pradesh\b/i,
  /\bvisakhapatnam\b/i,
  /\bvizag\b/i,
  /\bvijayawada\b/i,
  /\bguntur\b/i,
  /\btirupati\b/i,
  /\bnellore\b/i,
  /\bkakinada\b/i,
  /\brajahmundry\b/i,
  /\bkurnool\b/i,
  /\banantapur\b/i,
  /\bkadapa\b/i,
  /\bongole\b/i,
  /\bamaravati\b/i,
  // Puducherry / Lakshadweep
  /\bpuducherry\b/i,
  /\bpondicherry\b/i,
  /\bkaraikal\b/i
];

const OUTSIDE_INDIA_MARKERS: RegExp =
  /\b(?:usa|u\.s\.|united states|united kingdom|uk|canada|germany|france|australia|singapore|uae|dubai|abu dhabi|netherlands|ireland|oregon|california|texas|new york|london|berlin|toronto|sydney)\b|(?:^|,\s*)us\b/i;

export function isIndiaLocation(locationText: string): boolean {
  if (!locationText) return false;
  const loc = locationText.toLowerCase();

  // Check if explicitly restricted to another country/region
  for (const excluded of EXCLUDED_REGIONS) {
    if (loc.includes(excluded)) {
      return false;
    }
  }

  // Check if matches India or Worldwide/Global
  return INDIA_LOCATION_KEYWORDS.some((kw) => loc.includes(kw));
}

export function isSouthIndiaLocation(locationText: string): boolean {
  if (!locationText) return false;
  const loc = locationText.toLowerCase();

  for (const excluded of EXCLUDED_REGIONS) {
    if (loc.includes(excluded)) {
      return false;
    }
  }

  if (OUTSIDE_INDIA_MARKERS.test(loc)) {
    return false;
  }

  return SOUTH_INDIA_LOCATIONS.some((pattern) => pattern.test(loc));
}
