/**
 * Conservative starting warm-up defaults per provider (application-level, not provider max).
 */
export const PROVIDER_LIMITS = {
    gmail: { recommendedSending: 20, recommendedReceiving: 30 },
    googleWorkspace: { recommendedSending: 30, recommendedReceiving: 50 },
    outlook: { recommendedSending: 20, recommendedReceiving: 30 },
    microsoft: { recommendedSending: 20, recommendedReceiving: 30 },
    yahoo: { recommendedSending: 15, recommendedReceiving: 25 },
    custom: { recommendedSending: 20, recommendedReceiving: 30 }
};

/**
 * Resolve conservative sending/receiving daily limits for an email account.
 * Custom domains using Google Workspace get googleWorkspace defaults; @gmail.com gets Personal Gmail.
 */
export const resolveProviderLimits = (category = "gmail", email = "") => {
    const cleanEmail = String(email || "").trim().toLowerCase();
    const domain = cleanEmail.split("@")[1] || "";

    let preset = PROVIDER_LIMITS[category] || PROVIDER_LIMITS.custom;

    if (category === "gmail") {
        const isPersonalGmail = domain === "gmail.com" || domain === "googlemail.com";
        preset = isPersonalGmail ? PROVIDER_LIMITS.gmail : PROVIDER_LIMITS.googleWorkspace;
    } else if (category === "microsoft") {
        preset = PROVIDER_LIMITS.outlook;
    }

    return {
        sending: preset.recommendedSending,
        receiving: preset.recommendedReceiving
    };
};
