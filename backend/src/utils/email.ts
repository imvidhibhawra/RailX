import nodemailer from 'nodemailer';
import { BookingEmailDetails, RefundEmailDetails } from '../types';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587', 10),
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
  },
});

const FROM_ADDRESS = process.env.SMTP_FROM || 'noreply@railx.in';
const BRAND_COLOR = '#1a237e';

function baseTemplate(title: string, body: string): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
</head>
<body style="margin:0;padding:0;background-color:#f5f5f5;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;background-color:#ffffff;">
    <tr>
      <td style="background-color:${BRAND_COLOR};padding:24px;text-align:center;">
        <h1 style="color:#ffffff;margin:0;font-size:28px;">🚆 RailX</h1>
        <p style="color:#b3b3ff;margin:4px 0 0;font-size:14px;">Indian Railway Reservation Platform</p>
      </td>
    </tr>
    <tr>
      <td style="padding:32px 24px;">
        ${body}
      </td>
    </tr>
    <tr>
      <td style="background-color:#f5f5f5;padding:16px 24px;text-align:center;font-size:12px;color:#666;">
        <p style="margin:0;">© ${new Date().getFullYear()} RailX. All rights reserved.</p>
        <p style="margin:4px 0 0;">This is an automated email. Please do not reply.</p>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendOTPEmail(email: string, otp: string): Promise<void> {
  const body = `
    <h2 style="color:${BRAND_COLOR};margin:0 0 16px;">Email Verification</h2>
    <p style="color:#333;font-size:16px;line-height:1.5;">
      Your One-Time Password (OTP) for RailX is:
    </p>
    <div style="background-color:#f0f0ff;border:2px dashed ${BRAND_COLOR};border-radius:8px;padding:20px;text-align:center;margin:24px 0;">
      <span style="font-size:36px;font-weight:bold;letter-spacing:8px;color:${BRAND_COLOR};">${otp}</span>
    </div>
    <p style="color:#666;font-size:14px;">
      This OTP is valid for <strong>5 minutes</strong>. Do not share it with anyone.
    </p>
    <p style="color:#999;font-size:12px;margin-top:24px;">
      If you did not request this OTP, please ignore this email.
    </p>`;

  const html = baseTemplate('RailX - OTP Verification', body);

  await transporter.sendMail({
    from: FROM_ADDRESS,
    to: email,
    subject: 'RailX - Your OTP for Verification',
    html,
  });
}

export async function sendBookingConfirmation(email: string, details: BookingEmailDetails): Promise<void> {
  const passengerRows = details.passengers
    .map(
      (p, i) =>
        `<tr>
          <td style="padding:8px;border-bottom:1px solid #eee;">${i + 1}</td>
          <td style="padding:8px;border-bottom:1px solid #eee;">${p.name}</td>
          <td style="padding:8px;border-bottom:1px solid #eee;">${p.coachNumber || '-'}</td>
          <td style="padding:8px;border-bottom:1px solid #eee;">${p.seatNumber || '-'}</td>
          <td style="padding:8px;border-bottom:1px solid #eee;">${p.status}</td>
        </tr>`
    )
    .join('');

  const body = `
    <h2 style="color:${BRAND_COLOR};margin:0 0 16px;">Booking Confirmed! ✅</h2>
    <div style="background-color:#f0f8ff;border-radius:8px;padding:16px;margin-bottom:20px;">
      <p style="margin:4px 0;"><strong>PNR:</strong> ${details.pnr}</p>
      <p style="margin:4px 0;"><strong>Train:</strong> ${details.trainName} (${details.trainNumber})</p>
      <p style="margin:4px 0;"><strong>From:</strong> ${details.fromStation}</p>
      <p style="margin:4px 0;"><strong>To:</strong> ${details.toStation}</p>
      <p style="margin:4px 0;"><strong>Date:</strong> ${details.journeyDate}</p>
      <p style="margin:4px 0;"><strong>Class:</strong> ${details.class}</p>
    </div>
    <h3 style="color:#333;">Passenger Details</h3>
    <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #ddd;border-radius:4px;font-size:14px;">
      <thead>
        <tr style="background-color:${BRAND_COLOR};color:#fff;">
          <th style="padding:8px;text-align:left;">#</th>
          <th style="padding:8px;text-align:left;">Name</th>
          <th style="padding:8px;text-align:left;">Coach</th>
          <th style="padding:8px;text-align:left;">Seat</th>
          <th style="padding:8px;text-align:left;">Status</th>
        </tr>
      </thead>
      <tbody>${passengerRows}</tbody>
    </table>
    <div style="margin-top:20px;padding:12px;background-color:#e8f5e9;border-radius:4px;">
      <p style="margin:0;font-size:18px;font-weight:bold;color:#2e7d32;">
        Total: ₹${details.totalAmount.toLocaleString('en-IN')}
      </p>
    </div>
    <p style="color:#666;font-size:13px;margin-top:16px;">
      Please carry a valid photo ID while travelling. Have a safe journey!
    </p>`;

  const html = baseTemplate('RailX - Booking Confirmed', body);

  await transporter.sendMail({
    from: FROM_ADDRESS,
    to: email,
    subject: `RailX - Booking Confirmed | PNR: ${details.pnr}`,
    html,
  });
}

export async function sendCancellationEmail(email: string, details: RefundEmailDetails): Promise<void> {
  const body = `
    <h2 style="color:#c62828;margin:0 0 16px;">Booking Cancelled</h2>
    <div style="background-color:#fff3e0;border-radius:8px;padding:16px;margin-bottom:20px;">
      <p style="margin:4px 0;"><strong>PNR:</strong> ${details.pnr}</p>
      <p style="margin:4px 0;"><strong>Train:</strong> ${details.trainName}</p>
      <p style="margin:4px 0;"><strong>Original Amount:</strong> ₹${details.originalAmount.toLocaleString('en-IN')}</p>
    </div>
    <div style="background-color:#e8f5e9;border-radius:8px;padding:16px;">
      <p style="margin:0;font-size:18px;font-weight:bold;color:#2e7d32;">
        Refund: ₹${details.refundAmount.toLocaleString('en-IN')}
      </p>
      <p style="margin:8px 0 0;color:#666;font-size:13px;">
        Refund ID: ${details.refundId}
      </p>
      <p style="margin:4px 0 0;color:#666;font-size:13px;">
        Refund will be processed within 5-7 business days.
      </p>
    </div>`;

  const html = baseTemplate('RailX - Booking Cancelled', body);

  await transporter.sendMail({
    from: FROM_ADDRESS,
    to: email,
    subject: `RailX - Booking Cancelled | PNR: ${details.pnr}`,
    html,
  });
}
