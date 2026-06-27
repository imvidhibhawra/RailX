import { BookingSMSDetails, PNRAlertDetails } from '../types';

interface TwilioClient {
  messages: {
    create: (opts: { body: string; to: string; from: string }) => Promise<{ sid: string }>;
  };
}

let twilioClient: TwilioClient | null = null;
const TWILIO_PHONE = process.env.TWILIO_PHONE_NUMBER || '';
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

function getClient(): TwilioClient | null {
  if (twilioClient) return twilioClient;

  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;

  if (accountSid && authToken && IS_PRODUCTION) {
    // Dynamic import is not used here because twilio uses CommonJS exports.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Twilio = require('twilio') as (sid: string, token: string) => TwilioClient;
    twilioClient = Twilio(accountSid, authToken);
    return twilioClient;
  }

  return null;
}

async function sendSMS(to: string, message: string): Promise<void> {
  const client = getClient();
  if (client) {
    await client.messages.create({
      body: message,
      to,
      from: TWILIO_PHONE,
    });
    console.log(`[SMS] Sent to ${to}`);
  } else {
    console.log(`[SMS][DEV] To: ${to}`);
    console.log(`[SMS][DEV] Message: ${message}`);
  }
}

export async function sendBookingConfirmSMS(phone: string, details: BookingSMSDetails): Promise<void> {
  const message =
    `RailX: Booking ${details.status}!\n` +
    `PNR: ${details.pnr}\n` +
    `Train: ${details.trainName}\n` +
    `${details.fromStation} → ${details.toStation}\n` +
    `Date: ${details.journeyDate}\n` +
    `Check status at railx.in`;

  await sendSMS(phone, message);
}

export async function sendOTPSMS(phone: string, otp: string): Promise<void> {
  const message = `RailX: Your OTP is ${otp}. Valid for 5 minutes. Do not share with anyone.`;
  await sendSMS(phone, message);
}

export async function sendPNRAlertSMS(phone: string, details: PNRAlertDetails): Promise<void> {
  const message =
    `RailX PNR Update!\n` +
    `PNR: ${details.pnr}\n` +
    `Train: ${details.trainName}\n` +
    `Status: ${details.status}\n` +
    `Check details at railx.in`;

  await sendSMS(phone, message);
}
