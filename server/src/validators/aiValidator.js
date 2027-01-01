import { z } from "zod";
import { TASK_PRIORITY } from "../constants/taskConstants.js";

// AI request validation
export const generateTasksSchema = z
  .object({
    description: z
      .string()
      .trim()
      .min(10, "Description must contain at least 10 characters")
      .max(2000, "Description cannot exceed 2000 characters"),

    taskCount: z.number().int().min(1).max(10).default(5),
  })
  .strict();

// Individual AI-generated task
export const aiTaskSchema = z
  .object({
    title: z.string().trim().min(3).max(150),

    description: z.string().trim().min(10).max(2000),

    priority: z.enum(Object.values(TASK_PRIORITY)),

    estimatedHours: z.number().int().min(1).max(100),
  })
  .strict();

// AI response validation
export const aiTaskResponseSchema = z
  .object({
    tasks: z.array(aiTaskSchema).min(1).max(10),
  })
  .strict();

export const buildTaskResponseSchema = (taskCount) => {
  const schema = z.toJSONSchema(aiTaskResponseSchema, {
    override: ({ jsonSchema }) => {
      // Gemini does not enforce string lengths. Zod checks them on receipt.
      delete jsonSchema.minLength;
      delete jsonSchema.maxLength;
    },
  });
  delete schema.$schema;
  schema.properties.tasks.minItems = taskCount;
  schema.properties.tasks.maxItems = taskCount;
  return schema;
};
