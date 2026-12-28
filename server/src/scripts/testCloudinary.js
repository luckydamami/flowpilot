import "dotenv/config";

import getCloudinary from "../config/cloudinary.js";

const testCloudinary = async () => {
  try {
    console.log("Testing Cloudinary connection...");

    const cloudinary = getCloudinary();

    const result = await cloudinary.api.ping();

    if (result.status !== "ok") {
      throw new Error("Cloudinary connection failed");
    }

    console.log("✓ Cloudinary configuration loaded");
    console.log("✓ Cloudinary connection successful");
    console.log("✓ Cloudinary API is reachable");
  } catch (error) {
    console.error("Cloudinary connection test failed");

    if (error.http_code) {
      console.error("HTTP Status:", error.http_code);
    } else {
      console.error("Check environment variables and network connection.");
    }

    process.exitCode = 1;
  }
};

testCloudinary();
