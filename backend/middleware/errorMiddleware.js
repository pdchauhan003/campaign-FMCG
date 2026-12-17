import { ApiError } from "../utils/apiResponse.js";

export const notFoundHandler = (req, res, next) => {
    next(new ApiError(404, `Route not found: ${req.originalUrl}`));
};

export const errorHandler = (err, req, res, next) => {
    let statusCode = err.statusCode || 500;
    let message = err.message || "Internal server error";
    let errors = err.errors || [];

    // Handle duplicate email or duplicate record errors
    if (err.code === 11000) {
        statusCode = 409;
        const field = Object.keys(err.keyPattern || {})[0] || "field";
        message = `Duplicate value for ${field}`;
    }

    // Handle invalid ID format errors
    if (err.name === "CastError") {
        statusCode = 400;
        message = `Invalid ${err.path}: ${err.value}`;
    }

    if (process.env.NODE_ENV !== "production" && statusCode === 500) {
        console.error("Unhandled Error:", err);
    }

    return res.status(statusCode).json({
        success: false,
        message,
        ...(errors.length > 0 && { errors })
    });
};
