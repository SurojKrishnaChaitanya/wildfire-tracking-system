// import { useState } from "react";
// import FireMap from "./components/FireMap";
// import { useFires } from "./hooks/useFires";

// const MAX_LON_SPAN = 80;
// const MAX_LAT_SPAN = 60;

// export default function App() {
//   const [bounds, setBounds] = useState(null);

//   const tooLarge =
//     bounds &&
//     (bounds[2] - bounds[0] > MAX_LON_SPAN || bounds[3] - bounds[1] > MAX_LAT_SPAN);

//   const { data, loading, error } = useFires({
//     bounds: tooLarge ? null : bounds, // don't fetch when zoomed out too far
//     days: 1,
//     source: "VIIRS_NOAA20_NRT",
//   });

//   let status = "Loading map…";
//   if (tooLarge) status = "Zoom in to load fire detections";
//   else if (error) status = `Error: ${error}`;
//   else if (loading) status = "Loading detections…";
//   else if (data) status = `${data.metadata.count.toLocaleString()} detections (last day)`;

//   return (
//     <div style={{ position: "fixed", inset: 0 }}>
//       <FireMap fires={tooLarge ? null : data} onBoundsChange={setBounds} />
//       <div
//         style={{
//           position: "absolute",
//           top: 12,
//           left: 12,
//           padding: "8px 12px",
//           background: "rgba(255,255,255,0.92)",
//           borderRadius: 8,
//           fontSize: 14,
//           boxShadow: "0 1px 4px rgba(0,0,0,0.3)",
//         }}
//       >
//         <strong>Wildfire Tracker</strong>
//         <div>{status}</div>
//       </div>
//     </div>
//   );
// }

import { useMemo, useState } from "react";
import FireMap from "./components/FireMap";
import Filters from "./components/Filters";
import { useFires } from "./hooks/useFires";

const MAX_LON_SPAN = 80;
const MAX_LAT_SPAN = 60;
const CONF_RANK = { low: 0, nominal: 1, high: 2 };

const LEGEND = [
  ["rgb(255,40,0)", "Under 6 h"],
  ["rgb(255,130,0)", "6 to 24 h"],
  ["rgb(255,200,0)", "24 to 48 h"],
  ["rgb(200,170,90)", "Older"],
];

const panel = {
  position: "absolute",
  padding: "10px 12px",
  background: "rgba(255,255,255,0.94)",
  borderRadius: 8,
  fontSize: 14,
  boxShadow: "0 1px 4px rgba(0,0,0,0.3)",
};

export default function App() {
  const [bounds, setBounds] = useState(null);
  const [filters, setFilters] = useState({
    days: 1,
    source: "VIIRS_NOAA20_NRT",
    minConfidence: "nominal", // hides low-confidence detections by default
    daynight: "all",
  });

  const tooLarge =
    bounds &&
    (bounds[2] - bounds[0] > MAX_LON_SPAN || bounds[3] - bounds[1] > MAX_LAT_SPAN);

  // Only days and source trigger a new request
  const { data, loading, error } = useFires({
    bounds: tooLarge ? null : bounds,
    days: filters.days,
    source: filters.source,
  });

  // Confidence and day/night are applied locally, with no refetch
  const features = useMemo(() => {
    if (!data || tooLarge) return [];
    const min = CONF_RANK[filters.minConfidence];
    return data.features.filter(
      (f) =>
        CONF_RANK[f.properties.confidence] >= min &&
        (filters.daynight === "all" || f.properties.daynight === filters.daynight)
    );
  }, [data, tooLarge, filters.minConfidence, filters.daynight]);

  let status = "Loading map…";
  if (tooLarge) status = "Zoom in to load fire detections";
  else if (error) status = `Error: ${error}`;
  else if (loading) status = "Loading detections…";
  else if (data)
    status = `${features.length.toLocaleString()} shown of ${data.metadata.count.toLocaleString()} detections`;

  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      <FireMap features={features} onBoundsChange={setBounds} />

      <div style={{ ...panel, top: 12, left: 12, width: 220 }}>
        <strong>Wildfire Tracker</strong>
        <div style={{ color: "#555", marginTop: 2 }}>{status}</div>
        <Filters filters={filters} onChange={setFilters} />
      </div>

      <div style={{ ...panel, bottom: 28, left: 12, fontSize: 12 }}>
        <strong>Detection age</strong>
        {LEGEND.map(([color, label]) => (
          <div key={label} style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 4 }}>
            <span style={{ width: 10, height: 10, borderRadius: "50%", background: color }} />
            {label}
          </div>
        ))}
        <div style={{ marginTop: 6, color: "#555" }}>Point size = fire power (FRP)</div>
      </div>
    </div>
  );
}