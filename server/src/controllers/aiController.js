import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";

import { generateAITasksService } from "../services/aiService.js";

export const generateAITasks = asyncHandler(async (req, res) => {
  // Prevent generation for archived projects
  if (req.project.status === "archived") {
    throw new ApiError(400, "Cannot generate tasks for an archived project");
  }

  const { description, taskCount } = req.body;

  const result = await generateAITasksService({
    description,
    taskCount,
  });

  res.set("Cache-Control", "no-store");

  res.status(200).json({
    success: true,
    message: "AI tasks generated successfully",
    data: result,
  });
});
