/* =====================================================
   KEMET EMAIL
   Sends real emails (account verification, password
   reset) via SMTP using nodemailer. Configure real
   credentials in .env — see .env for the required keys.

   If no SMTP credentials are set, emails are NOT sent
   silently: instead the email content + link is printed
   to the console and saved to /emails-log so you can
   still test the flow before adding real credentials.
   ===================================================== */

const nodemailer = require("nodemailer");
const fs = require("fs");
const path = require("path");

const LOG_DIR = path.join(__dirname, "emails-log");

const hasSmtpConfig =
    !!process.env.EMAIL_HOST &&
    !!process.env.EMAIL_USER &&
    !!process.env.EMAIL_PASS;

let transporter = null;

if (hasSmtpConfig) {

    transporter = nodemailer.createTransport({
        host: process.env.EMAIL_HOST,
        port: Number(process.env.EMAIL_PORT || 587),
        secure: Number(process.env.EMAIL_PORT) === 465,
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
        }
    });

}

function logToDisk(fileName, html) {

    try {

        if (!fs.existsSync(LOG_DIR)) {
            fs.mkdirSync(LOG_DIR);
        }

        fs.writeFileSync(
            path.join(LOG_DIR, fileName),
            html,
            "utf8"
        );

    } catch (error) {

        console.error("Could not write email log:", error.message);

    }

}

async function sendMail({ to, subject, html, logName }) {

    if (transporter) {

        await transporter.sendMail({
            from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
            to,
            subject,
            html
        });

        return { sent: true };

    }

    /* No SMTP configured — fall back to console + file log
       so the flow is still testable during development. */

    console.log("\n===================================================");
    console.log("KEMET EMAIL (SMTP not configured — not actually sent)");
    console.log("To:", to);
    console.log("Subject:", subject);
    console.log("===================================================\n");

    logToDisk(logName || `email-${Date.now()}.html`, html);

    return { sent: false };

}

function verificationEmailHtml({ firstName, verifyUrl }) {

    return `
    <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px; border: 1px solid #eee;">
        <h2 style="color:#11100e;">Welcome to Kemet, ${firstName}</h2>
        <p style="color:#444; line-height:1.6;">
            Thanks for creating a Kemet account. Please confirm your
            email address to activate your account and start shopping.
        </p>
        <p style="text-align:center; margin: 32px 0;">
            <a href="${verifyUrl}"
               style="background:#11100e; color:#fff; padding:14px 28px; text-decoration:none; border-radius:6px; display:inline-block;">
               Verify my email
            </a>
        </p>
        <p style="color:#999; font-size:13px;">
            If the button doesn't work, copy this link into your browser:<br>
            ${verifyUrl}
        </p>
        <p style="color:#999; font-size:13px;">This link expires in 24 hours.</p>
    </div>
    `;

}

function resetPasswordEmailHtml({ firstName, resetUrl }) {

    return `
    <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px; border: 1px solid #eee;">
        <h2 style="color:#11100e;">Reset your Kemet password</h2>
        <p style="color:#444; line-height:1.6;">
            Hi ${firstName}, we received a request to reset your password.
        </p>
        <p style="text-align:center; margin: 32px 0;">
            <a href="${resetUrl}"
               style="background:#11100e; color:#fff; padding:14px 28px; text-decoration:none; border-radius:6px; display:inline-block;">
               Reset my password
            </a>
        </p>
        <p style="color:#999; font-size:13px;">This link expires in 1 hour. If you didn't request this, ignore this email.</p>
    </div>
    `;

}

async function sendVerificationEmail({ to, firstName, verifyUrl }) {

    return sendMail({
        to,
        subject: "Verify your Kemet account",
        html: verificationEmailHtml({ firstName, verifyUrl }),
        logName: `verify-${to}.html`
    });

}

async function sendResetPasswordEmail({ to, firstName, resetUrl }) {

    return sendMail({
        to,
        subject: "Reset your Kemet password",
        html: resetPasswordEmailHtml({ firstName, resetUrl }),
        logName: `reset-${to}.html`
    });

}

module.exports = {
    sendVerificationEmail,
    sendResetPasswordEmail,
    hasSmtpConfig
};
