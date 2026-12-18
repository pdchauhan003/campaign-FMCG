/**
 * Extracts a user-friendly error message from Axios/API errors.
 */
export function getApiErrorMessage(err, fallback = "Something went wrong. Please try again.") {
    return err?.response?.data?.message || err?.message || fallback;
}
