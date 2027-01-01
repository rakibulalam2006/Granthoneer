import nodemailer from 'nodemailer'

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }
    return entities[character]
  })
}

function registrationOtpHtml(name, code) {
  const safeName = escapeHtml(name)
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Verify your Granthoneer email</title>
  </head>
  <body style="margin:0;background:#f4f2ec;color:#202720;font-family:Arial,Helvetica,sans-serif">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0">Your Granthoneer verification code expires in 5 minutes.</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f4f2ec;padding:32px 12px">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border:1px solid #e6e1d6;border-radius:20px;overflow:hidden">
            <tr>
              <td style="background:#245c45;padding:26px 32px">
                <div style="color:#ffffff;font-size:23px;font-weight:700;letter-spacing:.2px">Granthoneer</div>
                <div style="color:#dcece3;font-size:13px;margin-top:5px">Stories, knowledge, and a world of reading</div>
              </td>
            </tr>
            <tr>
              <td style="padding:34px 32px 28px">
                <p style="font-size:16px;line-height:1.6;margin:0 0 12px">Hello${safeName ? ` ${safeName}` : ''},</p>
                <h1 style="font-size:22px;line-height:1.35;margin:0 0 12px;color:#202720">Verify your email address</h1>
                <p style="font-size:15px;line-height:1.7;color:#5f675f;margin:0 0 24px">Enter this one-time code to finish creating your Granthoneer account.</p>
                <div style="background:#f4f7f3;border:1px solid #dce8df;border-radius:14px;padding:18px;text-align:center">
                  <div style="color:#5f675f;font-size:12px;letter-spacing:1.5px;text-transform:uppercase">Your verification code</div>
                  <div style="color:#245c45;font-size:34px;font-weight:700;letter-spacing:9px;margin:10px 0 2px">${code}</div>
                </div>
                <p style="font-size:14px;line-height:1.7;color:#5f675f;margin:22px 0 0">This code expires in <strong style="color:#202720">5 minutes</strong>. For your security, never share it with anyone.</p>
                <p style="font-size:13px;line-height:1.7;color:#7a817a;margin:22px 0 0">If you did not request this code, you can safely ignore this email.</p>
              </td>
            </tr>
            <tr>
              <td style="border-top:1px solid #eeeae2;padding:18px 32px;color:#7a817a;font-size:12px;line-height:1.6">Granthoneer · Your reading community</td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`
}

export async function sendRegistrationOtp({ email, name, code }) {
  const host = process.env.SMTP_HOST || 'smtp.gmail.com'
  const port = Number(process.env.SMTP_PORT || 587)
  const user = process.env.SMTP_USER
  const pass = process.env.SMTP_PASS
  const from = process.env.MAIL_FROM || user

  if (!user || !pass || !from || !Number.isInteger(port) || port < 1) {
    const error = new Error('Gmail SMTP is not fully configured.')
    error.code = 'SMTP_NOT_CONFIGURED'
    throw error
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: process.env.SMTP_SECURE === 'true' || port === 465,
    auth: { user, pass },
  })

  await transporter.sendMail({
    from,
    to: email,
    subject: 'Your Granthoneer email verification code',
    text: `Hello${name ? ` ${name}` : ''}, your Granthoneer verification code is ${code}. It expires in 5 minutes. Never share this code with anyone.`,
    html: registrationOtpHtml(name, code),
  })
}
