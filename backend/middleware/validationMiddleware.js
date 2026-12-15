import { ApiError } from "../utils/apiResponse.js";

/**
 * Validate req.body against a Zod schema.
 */
export const validate = (schema) => (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
        const formattedErrors = result.error.issues.map((issue) => ({
            field: issue.path.join("."),
            message: issue.message
        }));
        return next(new ApiError(400, "Validation failed", formattedErrors));
    }

    req.body = result.data;
    next();
};
