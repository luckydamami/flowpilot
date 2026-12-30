import ApiError from "../utils/ApiError.js";

// Handle invalid routes
export const notFound = (req, res, next) => {
  next(new ApiError(404, "Route not found"));
};

// Global error handler
export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  let statusCode = err.statusCode ?? err.status;

  // Validate HTTP status code
  if (!Number.isInteger(statusCode) || statusCode < 400 || statusCode > 599) {
    statusCode = 500;
  }

  let message = "Request failed";
  let errors = [];

  // Application-level errors
  if (err instanceof ApiError && statusCode < 500) {
    message = err.message;
    errors = err.errors;
  }

  // MongoDB duplicate key error
  else if (err.code === 11000) {
    statusCode = 409;
    message = "A record with this value already exists";
  }

  // Mongoose validation error
  else if (err.name === "ValidationError") {
    statusCode = 400;
    message = "Database validation failed";
  }

  // Invalid MongoDB ObjectId
  else if (err.name === "CastError") {
    statusCode = 400;
    message = "Invalid resource ID";
  }

  // Malformed JSON request
  else if (err.type === "entity.parse.failed") {
    statusCode = 400;
    message = "Invalid JSON request body";
  }

  // Mongoose optimistic concurrency error
  else if (err.name === "VersionError") {
    statusCode = 409;
    message =
      "Task was modified by another request. Please refresh and try again";
  }

  // Prevent internal error information leakage
  if (statusCode >= 500) {
    console.error("API request failed", {
      status: statusCode,
    });

    message = "Internal Server Error";
    errors = [];
  }

  return res.status(statusCode).json({
    success: false,
    message,
    errors,
  });
};
