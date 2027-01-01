import "dotenv/config";
import { requestGeminiText } from "../config/gemini.js";
import ApiError from "../utils/ApiError.js";

try {
  await requestGeminiText("Reply with OK.");
  console.log("Gemini connection successful.");
} catch (error) {
  console.error(error instanceof ApiError ? error.message : "Gemini connection failed.");
  process.exitCode = 1;
}
