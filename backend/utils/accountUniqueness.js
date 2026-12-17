import WarmupPool from "../models/mongodb/WarmupPool.js";
import EmailAccount from "../models/mongodb/EmailAccount.js";
import { ApiError } from "./apiResponse.js";

/**
 * Make sure the same account name or email does not already exist
 * in either Warm-up Pool or Warm-up Account.
 */
export const ensureAccountUnique = async ({ name, email }) => {
    const normalizedEmail = email?.trim().toLowerCase();
    const normalizedName = name?.trim();

    const conditions = [];
    if (normalizedEmail) conditions.push({ email: normalizedEmail });
    if (normalizedName) conditions.push({ name: normalizedName });

    if (conditions.length === 0) return;

    const [inPool, inAccount] = await Promise.all([
        WarmupPool.findOne({ $or: conditions }).select("name email").lean(),
        EmailAccount.findOne({ $or: conditions }).select("name email").lean()
    ]);

    const existing = inPool || inAccount;
    if (existing) {
        const location = inPool ? "Warm-up Pool" : "Warm-up Account";
        if (normalizedEmail && existing.email === normalizedEmail) {
            throw new ApiError(409, `This email already exists in ${location}`);
        }
        throw new ApiError(409, `This account name already exists in ${location}`);
    }
};

export const escapeRegex = (value = "") => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
