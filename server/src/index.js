import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import firesRouter from "./routes/fires.js";

// Load the .env that lives in the project root (one level above /server)
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: "http://localhost:5173" })); // Vite's default dev port
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    firmsKeyLoaded: Boolean(process.env.FIRMS_MAP_KEY),
    time: new Date().toISOString(),
  });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

app.use("/api/fires", firesRouter);