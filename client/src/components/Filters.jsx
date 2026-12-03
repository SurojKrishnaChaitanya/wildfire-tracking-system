const SOURCES = [
  ["VIIRS_NOAA20_NRT", "VIIRS · NOAA-20"],
  ["VIIRS_NOAA21_NRT", "VIIRS · NOAA-21"],
  ["VIIRS_SNPP_NRT", "VIIRS · Suomi NPP"],
  ["MODIS_NRT", "MODIS · Terra/Aqua"],
];

const DAYS = [
  [1, "Last day"],
  [2, "Last 2 days"],
  [3, "Last 3 days"],
  [5, "Last 5 days"],
];

const CONFIDENCE = [
  ["low", "All detections"],
  ["nominal", "Nominal and high"],
  ["high", "High only"],
];

const DAYNIGHT = [
  ["all", "Day and night"],
  ["D", "Day passes"],
  ["N", "Night passes"],
];

const labelStyle = { display: "block", fontSize: 12, color: "#555", marginTop: 8 };
const selectStyle = { width: "100%", padding: "4px 6px", fontSize: 14 };

function Field({ label, value, options, onChange }) {
  return (
    <label style={labelStyle}>
      {label}
      <select style={selectStyle} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map(([val, text]) => (
          <option key={val} value={val}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function Filters({ filters, onChange }) {
  const set = (key, value) => onChange({ ...filters, [key]: value });

  return (
    <div>
      <Field label="Time window" value={filters.days} options={DAYS}
        onChange={(v) => set("days", Number(v))} />
      <Field label="Satellite source" value={filters.source} options={SOURCES}
        onChange={(v) => set("source", v)} />
      <Field label="Confidence" value={filters.minConfidence} options={CONFIDENCE}
        onChange={(v) => set("minConfidence", v)} />
      <Field label="Pass" value={filters.daynight} options={DAYNIGHT}
        onChange={(v) => set("daynight", v)} />
    </div>
  );
}