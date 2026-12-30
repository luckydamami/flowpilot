import { v2 as cloudinary } from "cloudinary";
import cookieParser from "cookie-parser";

import { socketAuthMiddleware } from "../middleware/socketAuthMiddleware.js";

// Configure Cloudinary
const getCloudinary = () => {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } =
    process.env;

  if (
    !CLOUDINARY_CLOUD_NAME?.trim() ||
    !CLOUDINARY_API_KEY?.trim() ||
    !CLOUDINARY_API_SECRET?.trim()
  ) {
    throw new Error("Cloudinary configuration is missing");
  }

  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME.trim(),
    api_key: CLOUDINARY_API_KEY.trim(),
    api_secret: CLOUDINARY_API_SECRET.trim(),
    secure: true,
  });

  return cloudinary;
};

export default getCloudinary;
