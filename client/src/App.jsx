import { useState } from "react";
import FireMap from "./components/FireMap";
import { useFires } from "./hooks/useFires";

const MAX_LON_SPAN = 80;
const MAX_LAT_SPAN = 60;

export default function App() {
  const [bounds, setBounds] = useState(null);

  const tooLarge =
    bounds &&
    (bounds[2] - bounds[0] > MAX_LON_SPAN || bounds[3] - bounds[1] > MAX_LAT_SPAN);

  const { data, loading, error } = useFires({
    bounds: tooLarge ? null : bounds, // don't fetch when zoomed out too far
    days: 1,
    source: "VIIRS_NOAA20_NRT",
  });

  let status = "Loading map…";
  if (tooLarge) status = "Zoom in to load fire detections";
  else if (error) status = `Error: ${error}`;
  else if (loading) status = "Loading detections…";
  else if (data) status = `${data.metadata.count.toLocaleString()} detections (last day)`;

  return (
    <div style={{ position: "fixed", inset: 0 }}>
      <FireMap fires={tooLarge ? null : data} onBoundsChange={setBounds} />
      <div
        style={{
          position: "absolute",
          top: 12,
          left: 12,
          padding: "8px 12px",
          background: "rgba(255,255,255,0.92)",
          borderRadius: 8,
          fontSize: 14,
          boxShadow: "0 1px 4px rgba(0,0,0,0.3)",
        }}
      >
        <strong>Wildfire Tracker</strong>
        <div>{status}</div>
      </div>
    </div>
  );
}