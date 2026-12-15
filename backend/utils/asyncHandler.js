/**
 * Wrap async Express route handlers and forward errors to central errorMiddleware.
 */
export const asyncHandler = (fn) => (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
};
