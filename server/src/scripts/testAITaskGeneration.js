import "dotenv/config";
import { generateAITasksService } from "../services/aiService.js";
import ApiError from "../utils/ApiError.js";

try {
  const result = await generateAITasksService({
    description:
      "Build an e-commerce web application with user authentication, product listing, shopping cart and payment integration.",
    taskCount: 5,
  });
  console.log("Validated AI tasks:", result.totalTasks);
} catch (error) {
  console.error(error instanceof ApiError ? error.message : "AI task generation failed.");
  process.exitCode = 1;
}
