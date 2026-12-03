import { Router } from "express";
import { fetchFires, SOURCES } from "../services/firms.js";
import { getCached, setCached } from "../utils/cache.js";

const router = Router();
const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes

function parseBbox(value) {
  if (!value) return null;
  const parts = value.split(",").map(Number);
  if (parts.length !== 4 || parts.some(Number.isNaN)) return null;
  const [west, south, east, north] = parts;
  if (west >= east || south >= north) return null;
  if (west < -180 || east > 180 || south < -90 || north > 90) return null;
  // Snap outward to 0.1 degrees so nearby map views share a cache entry
  return [
    Math.floor(west * 10) / 10,
    Math.floor(south * 10) / 10,
    Math.ceil(east * 10) / 10,
    Math.ceil(north * 10) / 10,
  ];
}

router.get("/", async (req, res) => {
  const bbox = parseBbox(req.query.bbox);
  if (!bbox) {
    return res
      .status(400)
      .json({ error: "bbox must be west,south,east,north (e.g. -125,32,-114,42)" });
  }

  const days = Number(req.query.days ?? 1);
  if (!Number.isInteger(days) || days < 1 || days > 5) {
    return res.status(400).json({ error: "days must be an integer from 1 to 5" });
  }

  const source = req.query.source ?? "VIIRS_SNPP_NRT";
  if (!SOURCES.includes(source)) {
    return res.status(400).json({ error: `source must be one of: ${SOURCES.join(", ")}` });
  }

  const cacheKey = `${source}|${bbox.join(",")}|${days}`;
  const cached = getCached(cacheKey);
  if (cached) return res.json(cached);

  try {
    const geojson = await fetchFires({ bbox, days, source });
    const payload = {
      ...geojson,
      metadata: {
        count: geojson.features.length,
        source,
        days,
        bbox,
        fetchedAt: new Date().toISOString(),
      },
    };
    setCached(cacheKey, payload, CACHE_TTL_MS);
    res.json(payload);
  } catch (err) {
    console.error("FIRMS fetch failed:", err.message);
    res.status(err.status || 500).json({ error: err.message });
  }
});

export default router;