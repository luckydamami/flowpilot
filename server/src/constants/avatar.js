export const AVATAR_CONFIG = {
  MAX_FILE_SIZE: 5 * 1024 * 1024,

  MAX_INPUT_PIXELS: 25_000_000,

  WIDTH: 400,

  HEIGHT: 400,

  QUALITY: 85,

  FIELD_NAME: "avatar",

  ALLOWED_MIME_TYPES: ["image/jpeg", "image/png", "image/webp"],

  ALLOWED_FORMATS: ["jpeg", "png", "webp"],

  CLOUDINARY_FOLDER: "flowpilot/avatars",
};
