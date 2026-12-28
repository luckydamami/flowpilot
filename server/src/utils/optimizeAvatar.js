import sharp from "sharp";

import ApiError from "./ApiError.js";

import { AVATAR_CONFIG } from "../constants/avatar.js";

const optimizeAvatar = async (buffer) => {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new ApiError(400, "Invalid image buffer.");
  }

  if (buffer.length > AVATAR_CONFIG.MAX_FILE_SIZE) {
    throw new ApiError(413, "Avatar size must not exceed 5 MB.");
  }

  try {
    const image = sharp(buffer, {
      limitInputPixels: AVATAR_CONFIG.MAX_INPUT_PIXELS,
      failOn: "warning",
    });

    // Read actual image metadata
    const metadata = await image.metadata();

    // Validate actual file format
    if (!AVATAR_CONFIG.ALLOWED_FORMATS.includes(metadata.format)) {
      throw new ApiError(415, "Unsupported image format.");
    }

    // Validate dimensions
    if (!metadata.width || !metadata.height) {
      throw new ApiError(400, "Invalid image dimensions.");
    }

    // Reject animated or multi-page images
    if ((metadata.pages ?? 1) > 1) {
      throw new ApiError(400, "Animated images are not supported.");
    }

    // Optimize and convert to WebP
    const optimizedBuffer = await image
      .rotate()
      .resize(AVATAR_CONFIG.WIDTH, AVATAR_CONFIG.HEIGHT, {
        fit: "cover",
        position: "centre",
      })
      .webp({
        quality: AVATAR_CONFIG.QUALITY,
      })
      .toBuffer();

    return optimizedBuffer;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    throw new ApiError(400, "Invalid, corrupted or oversized image.");
  }
};

export default optimizeAvatar;
