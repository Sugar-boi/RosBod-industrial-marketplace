const express = require("express");

const router = express.Router();

const {
    register,
    login,
    changePassword,
    verifyEmail,
    resendVerification,
    forgotPassword,
    resetPassword,
    googleAuth
} = require("../controllers/auth.controller");

router.post("/register", register);
router.post("/login", login);
router.post("/change-password", changePassword);
router.post("/verify-email", verifyEmail);
router.post("/resend-verification", resendVerification);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.post("/google", googleAuth);
module.exports = router;