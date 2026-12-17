import nodemailer from "nodemailer";

export const PROVIDER_CONFIGS = {
    gmail: {
        smtp: { host: "smtp.gmail.com", port: 465, secure: true },
        imap: { host: "imap.gmail.com", port: 993, secure: true }
    },
    microsoft: {
        smtp: { host: "smtp.office365.com", port: 587, secure: false },
        imap: { host: "outlook.office365.com", port: 993, secure: true }
    },
    yahoo: {
        smtp: { host: "smtp.mail.yahoo.com", port: 465, secure: true },
        imap: { host: "imap.mail.yahoo.com", port: 993, secure: true }
    },
    custom: {
        smtp: { host: "", port: 587, secure: false },
        imap: { host: "", port: 993, secure: true }
    }
};

export const detectCategoryFromEmail = (email = "") => {
    const domain = email.toLowerCase().split("@")[1] || "";
    if (domain.includes("gmail.com") || domain.includes("googlemail.com")) return "gmail";
    if (domain.includes("outlook.") || domain.includes("hotmail.") || domain.includes("live.")) {
        return "microsoft";
    }
    if (domain.includes("yahoo.") || domain.includes("ymail.")) return "yahoo";
    return "custom";
};

/**
 * Verify that an email and app password can connect to the mail server.
 */
export const verifySmtpCredentials = async ({ email, appPassword, category }) => {
    const resolvedCategory = category || detectCategoryFromEmail(email);
    const preset = PROVIDER_CONFIGS[resolvedCategory] || PROVIDER_CONFIGS.custom;

    if (!preset.smtp.host) {
        throw new Error("SMTP host is required for custom email providers");
    }

    const transporter = nodemailer.createTransport({
        host: preset.smtp.host,
        port: preset.smtp.port,
        secure: preset.smtp.secure,
        auth: {
            user: email,
            pass: appPassword
        },
        connectionTimeout: 10000,
        greetingTimeout: 10000
    });

    await transporter.verify();
    return {
        category: resolvedCategory,
        smtpConfig: preset.smtp,
        imapConfig: preset.imap
    };
};
