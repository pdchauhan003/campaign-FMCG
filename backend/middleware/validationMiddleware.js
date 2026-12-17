import { ApiError } from "../utils/apiResponse.js";

const formatIssues = (issues) =>
    issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message
    }));

/**
 * Check that the form data sent by the user matches the required format.
 */
export const validate = (schema) => (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
        return next(new ApiError(400, "Validation failed", formatIssues(result.error.issues)));
    }
    req.body = result.data;
    next();
};

/**
 * Check that search and filter options in the URL are safe and valid.
 */
export const validateQuery = (schema) => (req, res, next) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
        return next(new ApiError(400, "Invalid query parameters", formatIssues(result.error.issues)));
    }
    req.validatedQuery = result.data;
    next();
};

/**
 * Check that IDs or values in the URL path are valid.
 */
export const validateParams = (schema) => (req, res, next) => {
    const result = schema.safeParse(req.params);
    if (!result.success) {
        return next(new ApiError(400, "Invalid route parameters", formatIssues(result.error.issues)));
    }
    req.params = result.data;
    next();
};
