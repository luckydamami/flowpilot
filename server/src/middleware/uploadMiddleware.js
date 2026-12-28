import multer from "multer";

import ApiError from "../utils/ApiError.js";

import { AVATAR_CONFIG } from "../constants/avatar.js";

// Store uploaded files temporarily in memory
const storage = multer.memoryStorage();

// Validate declared MIME type
const avatarFileFilter = (req, file, callback) => {
  if (!AVATAR_CONFIG.ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    return callback(
      new ApiError(415, "Only JPG, JPEG, PNG and WebP images are allowed."),
    );
  }

  callback(null, true);
};

// Configure Multer
const upload = multer({
  storage,

  fileFilter: avatarFileFilter,

  limits: {
    fileSize: AVATAR_CONFIG.MAX_FILE_SIZE,
    files: 1,
    fields: 0,
    parts: 2,
  },
});

// Accept a single avatar
const singleAvatar = upload.single(AVATAR_CONFIG.FIELD_NAME);

// Avatar upload middleware
export const uploadAvatar = (req, res, next) => {
  singleAvatar(req, res, (error) => {
    // Handle Multer errors
    if (error instanceof multer.MulterError) {
      switch (error.code) {
        case "LIMIT_FILE_SIZE":
          return next(new ApiError(413, "Avatar size must not exceed 5 MB."));

        case "LIMIT_FILE_COUNT":
          return next(new ApiError(400, "Only one avatar can be uploaded."));

        case "LIMIT_UNEXPECTED_FILE":
          return next(
            new ApiError(400, "Use 'avatar' as the file field name."),
          );

        case "LIMIT_FIELD_COUNT":
        case "LIMIT_PART_COUNT":
          return next(new ApiError(400, "Only an avatar file is allowed."));

        default:
          return next(new ApiError(400, "Invalid file upload request."));
      }
    }

    // Handle custom validation errors
    if (error instanceof ApiError) {
      return next(error);
    }

    // Handle malformed multipart requests
    if (error) {
      return next(new ApiError(400, "Unable to process the uploaded file."));
    }

    // Check missing file
    if (!req.file?.buffer?.length) {
      return next(new ApiError(400, "Please select an avatar image."));
    }

    next();
  });
};
