import { useMemo } from "react";
import Map, { NavigationControl, useControl } from "react-map-gl/maplibre";
import { MapboxOverlay } from "@deck.gl/mapbox";
import { ScatterplotLayer } from "@deck.gl/layers";
import "maplibre-gl/dist/maplibre-gl.css";

const MAP_STYLE = "https://tiles.openfreemap.org/styles/bright";

// Bridges a deck.gl overlay into the MapLibre map
function DeckOverlay(props) {
  const overlay = useControl(() => new MapboxOverlay(props));
  overlay.setProps(props);
  return null;
}

function ageHours(iso) {
  return (Date.now() - new Date(iso).getTime()) / 36e5;
}

// Newer detections are redder
function colorByAge(iso) {
  const h = ageHours(iso);
  if (h <= 6) return [255, 40, 0, 220];
  if (h <= 24) return [255, 130, 0, 200];
  if (h <= 48) return [255, 200, 0, 180];
  return [200, 170, 90, 150];
}

// map.getBounds() -> [west, south, east, north], clamped to valid ranges
function readBounds(map) {
  const [[w, s], [e, n]] = map.getBounds().toArray();
  return [
    Math.max(-180, w),
    Math.max(-90, s),
    Math.min(180, e),
    Math.min(90, n),
  ];
}

export default function FireMap({ fires, onBoundsChange }) {
  const layers = useMemo(
    () => [
      new ScatterplotLayer({
        id: "fires",
        data: fires?.features ?? [],
        pickable: true,
        radiusUnits: "pixels",
        getPosition: (d) => d.geometry.coordinates,
        getRadius: (d) => Math.min(14, 2.5 + Math.sqrt(d.properties.frp)),
        getFillColor: (d) => colorByAge(d.properties.acquiredAt),
        updateTriggers: { getFillColor: fires?.metadata?.fetchedAt },
      }),
    ],
    [fires]
  );

  return (
    <Map
      initialViewState={{ longitude: -120, latitude: 38, zoom: 5 }}
      mapStyle={MAP_STYLE}
      style={{ width: "100%", height: "100%" }}
      onLoad={(e) => onBoundsChange(readBounds(e.target))}
      onMoveEnd={(e) => onBoundsChange(readBounds(e.target))}
    >
      <NavigationControl position="top-right" />
      <DeckOverlay
        layers={layers}
        getTooltip={({ object }) =>
          object && {
            text:
              `${new Date(object.properties.acquiredAt).toLocaleString()}\n` +
              `FRP: ${object.properties.frp} MW\n` +
              `Confidence: ${object.properties.confidence}\n` +
              `Satellite: ${object.properties.satellite}`,
          }
        }
      />
    </Map>
  );
}