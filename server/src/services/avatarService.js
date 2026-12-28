import { randomUUID } from "node:crypto";

import User from "../models/User.js";

import getCloudinary from "../config/cloudinary.js";

import { AVATAR_CONFIG } from "../constants/avatar.js";

import optimizeAvatar from "../utils/optimizeAvatar.js";

import ApiError from "../utils/ApiError.js";

import { formatUserProfile } from "./userService.js";

// ========================================
// UPLOAD IMAGE TO CLOUDINARY
// ========================================

function uploadImage(buffer, publicId) {
  const cloud = getCloudinary();

  return new Promise((resolve, reject) => {
    const stream = cloud.uploader.upload_stream(
      {
        public_id: publicId,
        resource_type: "image",
        overwrite: false,
      },

      (error, result) => {
        if (error) {
          return reject(error);
        }

        if (
          result?.public_id !== publicId ||
          result.existing ||
          !result.secure_url?.startsWith("https://")
        ) {
          return reject(new Error("Unexpected upload response"));
        }

        resolve(result.secure_url);
      },
    );

    stream.once("error", reject);

    stream.end(buffer);
  });
}

// ========================================
// REMOVE IMAGE FROM CLOUDINARY
// ========================================

async function cleanup(id, prefix) {
  if (!id) return;

  try {
    // Ensure image belongs to this user's folder
    if (!id.startsWith(prefix)) {
      throw new Error("Unexpected avatar ID");
    }

    const result = await getCloudinary().uploader.destroy(id, {
      resource_type: "image",
      invalidate: true,
    });

    if (!["ok", "not found"].includes(result.result)) {
      throw new Error("Cleanup failed");
    }
  } catch {
    console.error("Avatar cleanup pending", {
      publicId: id,
    });
  }
}

// ========================================
// UPLOAD, REPLACE OR DELETE AVATAR
// ========================================

export async function changeAvatar(userId, buffer) {
  // Fetch current avatar information
  const current = await User.findOne({
    _id: userId,
    isActive: true,
  }).select("avatar +avatarPublicId");

  if (!current) {
    throw new ApiError(404, "User not found.");
  }

  // User-specific Cloudinary directory
  const prefix = AVATAR_CONFIG.CLOUDINARY_FOLDER + "/" + userId + "/";

  const oldId = current.avatarPublicId;

  let avatar = "";

  let newId;

  // Upload or replace avatar
  if (buffer !== null) {
    const optimized = await optimizeAvatar(buffer);

    newId = prefix + randomUUID();

    try {
      avatar = await uploadImage(optimized, newId);
    } catch {
      console.error("Check failed upload", {
        publicId: newId,
      });

      throw new ApiError(502, "Avatar upload failed.");
    }
  }

  let updated;

  try {
    // Update only if another request has not changed
    // the current avatar
    updated = await User.findOneAndUpdate(
      {
        _id: userId,

        isActive: true,

        avatarPublicId: oldId ?? null,

        avatar: current.avatar || {
          $in: ["", null],
        },
      },

      newId
        ? {
            $set: {
              avatar,
              avatarPublicId: newId,
            },
          }
        : {
            $set: {
              avatar: "",
            },

            $unset: {
              avatarPublicId: 1,
            },
          },

      {
        returnDocument: "after",
        runValidators: true,
      },
    );
  } catch (error) {
    // A database timeout may have occurred after
    // the write succeeded. Avoid deleting an active image.
    console.error("Check avatar write", {
      oldId,
      newId,
    });

    throw error;
  }

  // Handle concurrent profile updates
  if (!updated) {
    await cleanup(newId, prefix);

    throw new ApiError(409, "Profile changed. Refresh and try again.");
  }

  // Remove previous image after database update
  await cleanup(oldId, prefix);

  return formatUserProfile(updated);
}
