async function sendMail({ to, subject, html }) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;

  if (!apiKey) {
    throw new Error("Email delivery requires RESEND_API_KEY.");
  }
  if (!from) {
    throw new Error("Email delivery requires EMAIL_FROM.");
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from, to, subject, html }),
    signal: AbortSignal.timeout(10000),
  });

  const responseText = await response.text();
  let result;
  try {
    result = JSON.parse(responseText);
  } catch {
    throw new Error(
      `Resend API returned a non-JSON response (HTTP ${response.status}).`
    );
  }

  if (!response.ok) {
    throw new Error(
      result.message || `Resend API returned HTTP ${response.status}.`
    );
  }

  return result;
}

async function sendVerificationCode(email, code, name) {
  return sendMail({
    to: email,
    subject: "Verify your Rosebod account",
    html: `
            <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto;">
                <h2>Welcome${name ? `, ${name}` : ""}!</h2>
                <p>Your verification code is:</p>
                <p style="font-size: 28px; font-weight: bold; letter-spacing: 4px;">${code}</p>
                <p>This code expires when you verify or request a new one.</p>
                <p style="color: #666; font-size: 12px;">If you didn't create a Rosebod account, ignore this email.</p>
            </div>
        `,
  });
}

async function sendPasswordResetCode(email, code, name) {
  return sendMail({
    to: email,
    subject: "Reset your Rosebod password",
    html: `
          <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto;">
              <h2>Password reset${name ? `, ${name}` : ""}</h2>
              <p>We received a request to reset your password.</p>
              <p>Your reset code is:</p>
              <p style="font-size: 28px; font-weight: bold; letter-spacing: 4px;">${code}</p>
              <p>If you didn't request this, you can ignore this email.</p>
          </div>
      `,
  });
}

module.exports = {
  sendMail,
  sendVerificationCode,
  sendPasswordResetCode,
};
