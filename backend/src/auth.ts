import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { emailOTP } from "better-auth/plugins";
import { Resend } from "resend";
import { prisma } from "./prisma";
import { env } from "./env";

// Initialize Resend SDK for email sending
const resend = new Resend(env.RESEND_API_KEY);

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "sqlite" }),
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BACKEND_URL,
  trustedOrigins: [
    "http://localhost:*",
    "http://127.0.0.1:*",
    "https://*.dev.vibecode.run",
    "https://*.vibecode.run",
    "https://*.vibecodeapp.com",
    env.BACKEND_URL,
  ],
  plugins: [
    emailOTP({
      async sendVerificationOTP({ email, otp, type }) {
        if (type !== "sign-in") return;

        console.log("Attempting to send OTP email to:", email, "with code:", otp);
        try {
          const response = await resend.emails.send({
            from: "BottleShare <onboarding@bottleshare.app>", // Replace with your verified Resend domain email
            to: email,
            subject: "Your BottleShare Verification Code",
            html: `<p>Your verification code is: <strong>${otp}</strong></p>`,
          });
          console.log("Resend email sent response:", response);
        } catch (error) {
          console.error("Error sending email with Resend:", error);
        }
      },
    }),
  ],
  advanced: {
    crossSubDomainCookies: {
      enabled: true,
    },
    disableCSRFCheck: true,
    defaultCookieAttributes: {
      sameSite: "none",
      secure: true,
      partitioned: true,
    },
  },
});
