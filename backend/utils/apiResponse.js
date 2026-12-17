
 // Helper to return clean, consistent success and error responses.
 
export class ApiError extends Error {
    constructor(statusCode, message, errors = []) {
        super(message);
        this.statusCode = statusCode;
        this.errors = errors;
        this.success = false;
    }
}

export const sendSuccess = (res, statusCode = 200, message = "Success", data = null) => {
    const payload = { success: true, message };
    if (data !== null) {
        payload.data = data;
    }
    return res.status(statusCode).json(payload);
};
