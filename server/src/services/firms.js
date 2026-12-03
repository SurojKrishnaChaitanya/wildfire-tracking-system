const BASE_URL = "https://firms.modaps.eosdis.nasa.gov/api/area/csv";

export const SOURCES = [
  "VIIRS_SNPP_NRT",
  "VIIRS_NOAA20_NRT",
  "VIIRS_NOAA21_NRT",
  "MODIS_NRT",
];

function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function normalizeConfidence(raw) {
  const value = String(raw).trim().toLowerCase();
  if (["l", "low"].includes(value)) return "low";
  if (["n", "nominal"].includes(value)) return "nominal";
  if (["h", "high"].includes(value)) return "high";
  const num = Number(value);
  if (Number.isNaN(num)) return "nominal";
  if (num < 30) return "low";
  if (num < 80) return "nominal";
  return "high";
}

// acq_date = "2026-12-03", acq_time = "42" or "0042" (UTC, HHMM)
function toIso(date, time) {
  const t = String(time).padStart(4, "0");
  return `${date}T${t.slice(0, 2)}:${t.slice(2)}:00Z`;
}

function csvToGeoJson(csv, source) {
  const lines = csv.trim().split(/\r?\n/);
  const header = lines[0].split(",");
  const idx = (name) => header.indexOf(name);

  const iLat = idx("latitude");
  const iLon = idx("longitude");
  const iDate = idx("acq_date");
  const iTime = idx("acq_time");
  const iConf = idx("confidence");
  const iFrp = idx("frp");
  const iSat = idx("satellite");
  const iDayNight = idx("daynight");

  const features = [];
  for (let i = 1; i < lines.length; i++) {
    const row = lines[i].split(",");
    const lat = Number(row[iLat]);
    const lon = Number(row[iLon]);
    if (Number.isNaN(lat) || Number.isNaN(lon)) continue;

    features.push({
      type: "Feature",
      geometry: { type: "Point", coordinates: [lon, lat] },
      properties: {
        acquiredAt: toIso(row[iDate], row[iTime]),
        confidence: normalizeConfidence(row[iConf]),
        frp: Number(row[iFrp]) || 0, // fire radiative power, MW
        satellite: row[iSat],
        daynight: row[iDayNight],
        source,
      },
    });
  }
  return { type: "FeatureCollection", features };
}

export async function fetchFires({ bbox, days, source }) {
  const key = process.env.FIRMS_MAP_KEY;
  if (!key) throw httpError(500, "FIRMS_MAP_KEY is not configured on the server");

  const area = bbox.join(",");
  const url = `${BASE_URL}/${key}/${source}/${area}/${days}`;

  let response;
  try {
    response = await fetch(url);
  } catch {
    throw httpError(502, "Could not reach NASA FIRMS");
  }
  if (!response.ok) {
    throw httpError(502, `NASA FIRMS returned status ${response.status}`);
  }

  const text = await response.text();
  console.log("FIRMS raw:", text.length, "chars |", JSON.stringify(text.slice(0, 300)));

  // FIRMS can return error text with a 200 status instead of CSV.
  if (!text.startsWith("latitude")) {
    throw httpError(502, "NASA FIRMS returned an unexpected response");
  }

  return csvToGeoJson(text, source);
}