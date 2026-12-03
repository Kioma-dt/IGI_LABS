import dotenv from "dotenv";
import { fileURLToPath } from "node:url";

dotenv.config({
  path: fileURLToPath(new URL("../.env", import.meta.url)),
  quiet: true,
});

export const mongoUri =
  process.env.MONGODB_URI ||
  "mongodb://127.0.0.1:27018/zoomarket_lr4?replicaSet=rs0&directConnection=true";
  
export const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
