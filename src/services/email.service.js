const nodemailer = require('nodemailer');

let transporter = null;

/**
 * Lazily initializes the Nodemailer transporter when SMTP credentials are configured.
 * Falls back to console logging in development/test if SMTP is not configured.
 */
function getTransporter() {
  if (transporter) {
    return transporter;
  }

  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || SMTP_USER === 'your_smtp_user') {
    return null;
  }

  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT) || 587,
    secure: Number(SMTP_PORT) === 465,
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS,
    },
  });

  return transporter;
}

/**
 * Sends an email without throwing or blocking the caller.
 * Email failures are logged gracefully and never roll back DB transactions.
 */
async function sendEmailSafely({ to, subject, text, html }) {
  try {
    const mailTransporter = getTransporter();
    const from = process.env.EMAIL_FROM || '"Clinic Management" <no-reply@clinic.local>';

    if (!mailTransporter) {
      console.log(`[Email Fallback] To: ${to} | Subject: ${subject} | Body: ${text}`);
      return;
    }

    await mailTransporter.sendMail({
      from,
      to,
      subject,
      text,
      html,
    });
  } catch (err) {
    console.error(`[Email Error] Failed to send email to ${to} (${subject}):`, err.message);
  }
}

/**
 * Notifies a doctor when a patient requests a new appointment.
 */
function sendNewAppointmentNotification({ doctorEmail, doctorName, patientName, appointmentDate, reason }) {
  const formattedDate = new Date(appointmentDate).toISOString();
  const subject = 'New Appointment Request';
  const text = `Hello Dr. ${doctorName},\n\nYou have received a new appointment request from ${patientName} for ${formattedDate}.\nReason: ${reason}\n\nPlease log in to accept or reject this request.`;

  // Fire-and-forget: never block or fail the API response on email delivery
  void sendEmailSafely({ to: doctorEmail, subject, text });
}

/**
 * Notifies a patient when their appointment is ACCEPTED or REJECTED.
 */
function sendAppointmentStatusNotification({ patientEmail, patientName, doctorName, appointmentDate, status }) {
  const formattedDate = new Date(appointmentDate).toISOString();
  const subject = `Appointment ${status}`;
  const text = `Hello ${patientName},\n\nYour appointment with Dr. ${doctorName} scheduled for ${formattedDate} has been ${status}.\n\nThank you,\nClinic Management`;

  // Fire-and-forget: never block or fail the API response on email delivery
  void sendEmailSafely({ to: patientEmail, subject, text });
}

module.exports = {
  sendNewAppointmentNotification,
  sendAppointmentStatusNotification,
};
