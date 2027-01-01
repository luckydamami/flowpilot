import { GoogleGenAI } from "@google/genai";
import ApiError from "../utils/ApiError.js";

let geminiClient;

const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new ApiError(503, "Gemini API key is missing");
  }

  geminiClient ??= new GoogleGenAI({ apiKey, vertexai: false });
  return geminiClient;
};

// Inspect provider diagnostics locally. Never forward raw bodies or headers.
const translateError = (error) => {
  const status = error?.status;
  const details = [error?.body, error?.message].join(" ");
  if (status === 401 || /API_KEY_INVALID|API key (?:not valid|is invalid|expired)|invalid API key/i.test(details)) {
    return new ApiError(503, "Gemini rejected the API key. Check GEMINI_API_KEY.");
  }
  if (status === 403) {
    return new ApiError(503, "Gemini access denied. Check API and key permissions.");
  }
  if (status === 404) {
    return new ApiError(503, "Gemini model or endpoint unavailable. Check GEMINI_MODEL.");
  }
  if (status === 400) {
    return new ApiError(502, "Gemini rejected the request (HTTP 400). Check the model and request format.");
  }
  if (status === 429) {
    return new ApiError(429, "Gemini quota or rate limit reached. Try again later.");
  }
  return new ApiError(503, "Gemini is temporarily unavailable. Check connectivity or retry later.");
};

export const requestGeminiText = async (input, schema) => {
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-helium";
  const ai = getGeminiClient();
  const request = { model, input, store: false };
  if (schema) {
    request.response_format = {
      type: "text",
      mime_type: "application/json",
      schema,
    };
  }

  let response;
  try {
    response = await ai.interactions.create(request, { maxRetries: 0, timeout_ms: 60000 });
  } catch (error) {
    throw translateError(error);
  }

  if (response?.status !== "completed" || !response.output_text?.trim()) {
    throw new ApiError(502, "Gemini returned incomplete or empty output.");
  }
  return response.output_text;
};

export default getGeminiClient;
