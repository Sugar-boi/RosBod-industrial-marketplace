const escapeHtml = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);

function createCodeEmail({ name, intro, code, guidance, closing }) {
  const greeting = name ? `Hi ${name},` : "Hello,";

  return {
    html: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Rosebod account security</title>
  </head>
  <body style="margin:0;padding:32px 16px;background-color:#f4f4f2;font-family:Arial,Helvetica,sans-serif;color:#202226;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(intro)}</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;">
            <tr>
              <td style="padding:20px 24px;background-color:#202226;border-radius:14px 14px 0 0;">
                <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                  <tr>
                    <td align="center" valign="middle" width="38" height="38" style="width:38px;height:38px;border-radius:9px;background-color:#ff9900;color:#202226;font-size:23px;font-weight:800;">R</td>
                    <td style="padding-left:11px;color:#ffffff;font-size:21px;font-weight:700;letter-spacing:-0.3px;">Rosebod</td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:36px 32px 32px;background-color:#ffffff;border:1px solid #e6e6e3;border-top:0;">
                <p style="margin:0 0 12px;color:#b86500;font-size:11px;font-weight:700;letter-spacing:1.6px;text-transform:uppercase;">Account security</p>
                <h1 style="margin:0 0 20px;color:#202226;font-size:28px;line-height:1.25;">Your verification code</h1>
                <p style="margin:0 0 14px;font-size:15px;line-height:1.6;">${escapeHtml(greeting)}</p>
                <p style="margin:0 0 24px;color:#555a61;font-size:15px;line-height:1.65;">${escapeHtml(intro)}</p>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                  <tr>
                    <td align="center" style="padding:20px 12px;border:1px solid #f3d4a3;border-radius:10px;background-color:#fff8ed;">
                      <span style="color:#202226;font-family:'Courier New',Courier,monospace;font-size:32px;font-weight:700;letter-spacing:8px;">${escapeHtml(code)}</span>
                    </td>
                  </tr>
                </table>
                <p style="margin:22px 0 0;color:#555a61;font-size:14px;line-height:1.6;">${escapeHtml(guidance)}</p>
                <p style="margin:18px 0 0;color:#777c83;font-size:13px;line-height:1.6;">${escapeHtml(closing)}</p>
              </td>
            </tr>
            <tr>
              <td style="padding:20px 16px;color:#858990;font-size:12px;line-height:1.6;text-align:center;">
                Rosebod Industrial Marketplace<br>
                This is an automated message; please do not reply.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`,
    text: `${greeting}\n\n${intro}\n\n${code}\n\n${guidance}\n\n${closing}\n\nRosebod Industrial Marketplace`,
  };
}

async function sendMail({ to, subject, html, text }) {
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
    body: JSON.stringify({ from, to, subject, html, text }),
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
  const content = createCodeEmail({
    name,
    intro: "Enter this 6-digit code on Rosebod to verify your email and finish creating your account.",
    code,
    guidance:
      "This code stays valid until you verify your email or request a new code. For your security, never share it with anyone.",
    closing: "If you didn’t create a Rosebod account, you can ignore this email.",
  });

  return sendMail({
    to: email,
    subject: "Verify your Rosebod account",
    ...content,
  });
}

async function sendPasswordResetCode(email, code, name) {
  const content = createCodeEmail({
    name,
    intro: "Enter this code on Rosebod to reset your password.",
    code,
    guidance:
      "For your security, never share this code with anyone. If you did not request a password reset, no action is needed.",
    closing: "Your password will not change unless you complete the reset.",
  });

  return sendMail({
    to: email,
    subject: "Reset your Rosebod password",
    ...content,
  });
}

module.exports = {
  sendMail,
  sendVerificationCode,
  sendPasswordResetCode,
};
