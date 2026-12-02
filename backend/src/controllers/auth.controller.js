const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { query } = require("../lib/db");
const { sendVerificationCode, sendPasswordResetCode } = require("../lib/mail");
const {
    isPasswordPolicyMet,
    passwordPolicyMessage,
} = require("../lib/password-policy");

const normalizeEmail = (email) =>
    typeof email === "string" ? email.trim().toLowerCase() : "";

const googleAuth = async (req, res) => {
    try {
        const { accessToken, role } = req.body || {};

        if (typeof accessToken !== "string" || !accessToken) {
            return res.status(400).json({
                message: "Supabase access token is required",
            });
        }

        const supabaseUrl = process.env.SUPABASE_URL;
        const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;
        if (!supabaseUrl || !supabaseAnonKey) {
            console.error("Supabase Auth requires SUPABASE_URL and SUPABASE_ANON_KEY.");
            return res.status(500).json({
                message: "Supabase sign-in is not configured on the server.",
            });
        }

        let authResponse;
        try {
            authResponse = await fetch(
                `${supabaseUrl.replace(/\/+$/, "")}/auth/v1/user`,
                {
                    headers: {
                        apikey: supabaseAnonKey,
                        Authorization: `Bearer ${accessToken}`,
                    },
                    signal: AbortSignal.timeout(10000),
                }
            );
        } catch (error) {
            console.error("Could not verify Supabase session:", error);
            return res.status(502).json({
                message: "Supabase sign-in could not be reached. Please try again.",
            });
        }

        if (!authResponse.ok) {
            return res.status(400).json({
                message: "Google sign-in session is invalid or expired.",
            });
        }

        const identity = await authResponse.json();
        const email = normalizeEmail(identity.email);
        const emailIsVerified = Boolean(
            identity.email_confirmed_at || identity.confirmed_at
        );

        if (!email || !emailIsVerified) {
            return res.status(403).json({
                message: "A verified Google email is required to sign in.",
            });
        }

        const name =
            identity.user_metadata?.full_name ||
            identity.user_metadata?.name ||
            email.split("@")[0];

        let user = (await query(
            'SELECT * FROM "User" WHERE LOWER("email") = $1',
            [email]
        )).rows[0];

        if (!user) {
            // New user via Google
            const chosenRole =
                role === "SELLER" ? "SELLER" : "BUYER";

            user = (await query(
                `INSERT INTO "User"
                    ("name", "email", "password", "role", "isEmailVerified", "isApproved", "verificationCode")
                 VALUES ($1, $2, $3, $4, $5, $6, $7)
                 RETURNING *`,
                [
                    name,
                    email,
                    "",
                    chosenRole,
                    true,
                    chosenRole !== "SELLER",
                    null,
                ]
            )).rows[0];
        } else if (!user.isEmailVerified) {
            user = (await query(
                `UPDATE "User"
                 SET "isEmailVerified" = $1, "verificationCode" = $2
                 WHERE "id" = $3
                 RETURNING *`,
                [true, null, user.id]
            )).rows[0];
        }

        const token = jwt.sign(
            {
                userId: user.id,
                role: user.role,
            },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        const {
            password: _,
            verificationCode: __,
            ...safeUser
        } = user;

        res.json({
            message: "Login successful",
            token,
            user: safeUser,
        });
    } catch (error) {
        console.error("GOOGLE AUTH ERROR:", error);
        res.status(401).json({
            message: "Google sign-in failed",
        });
    }
};

const register = async (req, res) => {
    try {
        const { name, email, password, role, phone, whatsapp } = req.body;
        const normalizedEmail = normalizeEmail(email);

        if (!name || !normalizedEmail || !password) {
            return res.status(400).json({
                message: "Name, email, and password are required",
            });
        }

        if (!isPasswordPolicyMet(password)) {
            return res.status(400).json({
                message: passwordPolicyMessage,
            });
        }

        const existingUser = (await query(
            'SELECT * FROM "User" WHERE LOWER("email") = $1',
            [normalizedEmail]
        )).rows[0];

        if (existingUser) {
            return res.status(400).json({
                message: "User already exists",
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const verificationCode = Math.floor(
            100000 + Math.random() * 900000
        ).toString();

        const user = (await query(
            `INSERT INTO "User"
                ("name", "email", "password", "phone", "whatsapp", "verificationCode", "isEmailVerified", "role", "isApproved")
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
             RETURNING *`,
            [
                name,
                normalizedEmail,
                hashedPassword,
                phone || null,
                whatsapp || null,
                verificationCode,
                false,
                role === "SELLER" ? "SELLER" : "BUYER",
                role !== "SELLER",
            ]
        )).rows[0];

        let emailSent = true;
        try {
            await sendVerificationCode(
                normalizedEmail,
                verificationCode,
                name
            );
        } catch (mailError) {
            console.error("Failed to send verification email:", mailError);
            emailSent = false;
        }

        const { password: _, verificationCode: __, ...safeUser } = user;

        res.status(201).json({
            message: emailSent
                ? "User created successfully. Please check your email for the verification code."
                : "Your account was created, but we couldn't send the verification email. Please check the email service settings and use Resend code.",
            emailSent,
            user: safeUser,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Server error",
        });
    }
};

const login = async (req, res) => {
    try {
        const { email, password } = req.body;
        const normalizedEmail = normalizeEmail(email);

        if (!normalizedEmail || typeof password !== "string" || !password) {
            return res.status(400).json({
                message: "Email and password are required",
            });
        }

        const user = (await query(
            'SELECT * FROM "User" WHERE LOWER("email") = $1',
            [normalizedEmail]
        )).rows[0];

        if (!user) {
            return res.status(400).json({
                message: "Invalid credentials",
            });
        }

        if (!user.isEmailVerified) {
            return res.status(403).json({
                message: "Please verify your email first",
            });
        }

        if (!user.password) {
            return res.status(400).json({
                message:
                    "This account uses Google sign-in. Please continue with Google.",
            });
        }

        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return res.status(400).json({
                message: "Invalid credentials",
            });
        }

        if (!isPasswordPolicyMet(password)) {
            return res.status(403).json({
                code: "PASSWORD_UPDATE_REQUIRED",
                message: passwordPolicyMessage,
            });
        }

        const token = jwt.sign(
            {
                userId: user.id,
                role: user.role,
            },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        const { password: _, ...safeUser } = user;

        res.status(200).json({
            message: "Login successful",
            token,
            user: safeUser,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: "Server error",
        });
    }
};

const changePassword = async (req, res) => {
    try {
        const { email, currentPassword, password } = req.body;
        const normalizedEmail = normalizeEmail(email);

        if (
            !normalizedEmail ||
            typeof currentPassword !== "string" ||
            !currentPassword ||
            !password
        ) {
            return res.status(400).json({
                message: "Email, current password, and new password are required",
            });
        }

        if (!isPasswordPolicyMet(password)) {
            return res.status(400).json({
                message: passwordPolicyMessage,
            });
        }

        const user = (await query(
            'SELECT * FROM "User" WHERE LOWER("email") = $1',
            [normalizedEmail]
        )).rows[0];

        if (
            !user ||
            !user.isEmailVerified ||
            !user.password ||
            !(await bcrypt.compare(currentPassword, user.password))
        ) {
            return res.status(400).json({
                message: "Invalid credentials",
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const updated = (await query(
            'UPDATE "User" SET "password" = $1 WHERE "id" = $2 RETURNING *',
            [hashedPassword, user.id]
        )).rows[0];

        const token = jwt.sign(
            {
                userId: updated.id,
                role: updated.role,
            },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        const { password: _, ...safeUser } = updated;
        res.json({
            message: "Password updated successfully",
            token,
            user: safeUser,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
};

const verifyEmail = async (req, res) => {
    try {
        const { email, code } = req.body;

        if (!email || !code) {
            return res.status(400).json({
                message: "Email and code are required",
            });
        }

        const normalizedEmail = normalizeEmail(email);
        const user = (await query(
            'SELECT * FROM "User" WHERE LOWER("email") = $1',
            [normalizedEmail]
        )).rows[0];

        if (!user) {
            return res.status(404).json({
                message: "User not found",
            });
        }

        if (user.isEmailVerified) {
            return res.status(400).json({
                message: "Email already verified",
            });
        }

        if (user.verificationCode !== String(code).trim()) {
            return res.status(400).json({
                message: "Invalid verification code",
            });
        }

        const updated = (await query(
            `UPDATE "User"
             SET "isEmailVerified" = $1, "verificationCode" = $2
             WHERE "id" = $3
             RETURNING *`,
            [true, null, user.id]
        )).rows[0];

        const { password: _, ...safeUser } = updated;

        res.json({
            message: "Email verified successfully",
            user: safeUser,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
};

const resendVerification = async (req, res) => {
    try {
        const { email } = req.body;

        const normalizedEmail = normalizeEmail(email);
        const user = (await query(
            'SELECT * FROM "User" WHERE LOWER("email") = $1',
            [normalizedEmail]
        )).rows[0];

        if (!user) {
            return res.status(404).json({
                message: "User not found",
            });
        }

        if (user.isEmailVerified) {
            return res.status(400).json({
                message: "Email already verified",
            });
        }

        const verificationCode = Math.floor(
            100000 + Math.random() * 900000
        ).toString();

        await query(
            'UPDATE "User" SET "verificationCode" = $1 WHERE "id" = $2',
            [verificationCode, user.id]
        );

        try {
            await sendVerificationCode(
                normalizedEmail,
                verificationCode,
                user.name
            );
        } catch (mailError) {
            console.error("Failed to resend verification email:", mailError);
            return res.status(503).json({
                message:
                    "Verification email could not be sent. Please check the email service settings and try again.",
            });
        }

        res.json({
            message: "Verification code sent",
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
};

const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({
                message: "Email is required",
            });
        }

        const normalizedEmail = normalizeEmail(email);
        const user = (await query(
            'SELECT * FROM "User" WHERE LOWER("email") = $1',
            [normalizedEmail]
        )).rows[0];

        // Don't reveal whether the email exists
        if (!user) {
            return res.json({
                message:
                    "If an account exists with that email, a reset code has been sent.",
            });
        }

        const verificationCode = Math.floor(
            100000 + Math.random() * 900000
        ).toString();

        await query(
            'UPDATE "User" SET "verificationCode" = $1 WHERE "id" = $2',
            [verificationCode, user.id]
        );

        try {
            await sendPasswordResetCode(
                normalizedEmail,
                verificationCode,
                user.name
            );
        } catch (mailError) {
            console.error("Failed to send reset email:", mailError);
            return res.status(500).json({
                message: "Failed to send reset email",
            });
        }

        res.json({
            message:
                "If an account exists with that email, a reset code has been sent.",
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
};

const resetPassword = async (req, res) => {
    try {
        const { email, code, password } = req.body;

        if (!email || !code || !password) {
            return res.status(400).json({
                message: "Email, code, and new password are required",
            });
        }

        if (!isPasswordPolicyMet(password)) {
            return res.status(400).json({
                message: passwordPolicyMessage,
            });
        }

        const normalizedEmail = normalizeEmail(email);
        const user = (await query(
            'SELECT * FROM "User" WHERE LOWER("email") = $1',
            [normalizedEmail]
        )).rows[0];

        if (!user || user.verificationCode !== String(code).trim()) {
            return res.status(400).json({
                message: "Invalid or expired reset code",
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        await query(
            `UPDATE "User"
             SET "password" = $1, "verificationCode" = $2, "isEmailVerified" = $3
             WHERE "id" = $4`,
            [hashedPassword, null, true, user.id]
        );

        res.json({
            message: "Password reset successfully. You can now log in.",
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
};

module.exports = {
    register,
    login,
    changePassword,
    verifyEmail,
    forgotPassword,
    resetPassword,
    resendVerification,
    googleAuth,
};