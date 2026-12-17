import nodemailer from "nodemailer";

let transporter = null;

const getTransporter = () => {
    if (transporter) return transporter;

    const host = process.env.SMTP_HOST;
    const port = Number(process.env.SMTP_PORT || 587);
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;

    if (!host || !user || !pass) {
        return null;
    }

    transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass }
    });

    return transporter;
};

 //Send an email to a user (for example, a 6-digit verification code).
 
export const sendEmail = async ({ to, subject, text, html }) => {
    const mailer = getTransporter();

    if (!mailer) {
        if (process.env.NODE_ENV !== "production") {
            console.warn(`[EMAIL SKIPPED - SMTP not configured] To: ${to} | Subject: ${subject}`);
        }
        return false;
    }

    const from = process.env.SMTP_FROM || process.env.SMTP_USER;
    await mailer.sendMail({ from, to, subject, text, html });
    return true;
};
