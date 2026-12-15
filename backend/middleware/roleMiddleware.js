import { ApiError } from "../utils/apiResponse.js";

/**
 * Role-based access control (RBAC) middleware.
 * Allowed roles: 'user', 'admin'
 */
export const authorizeRoles = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user) {
            return next(new ApiError(401, "Authentication required"));
        }

        if (!allowedRoles.includes(req.user.role)) {
            return next(new ApiError(403, "Access denied: insufficient permissions"));
        }

        next();
    };
};
