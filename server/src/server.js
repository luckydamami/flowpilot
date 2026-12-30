import "dotenv/config";

import { createServer } from "node:http";

import app from "./app.js";
import connectDB from "./config/db.js";
import initModels from "./config/initModels.js";

const PORT = process.env.PORT || 5000;

// Create HTTP server
const httpServer = createServer(app);

const startServer = async () => {
  try {
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
      throw new Error("JWT_SECRET must be configured securely");
    }

    // Connect database
    await connectDB();

    // Initialize models
    await initModels();

    // Start HTTP server
    httpServer.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Server Error:", error.message);

    process.exit(1);
  }
};

startServer();
