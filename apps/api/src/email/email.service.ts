import { Injectable, Logger } from '@nestjs/common';
import { Resend } from 'resend';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private resend: Resend | null = null;

  constructor() {
    const apiKey = process.env.RESEND_API_KEY;
    if (apiKey) {
      this.resend = new Resend(apiKey);
    } else {
      this.logger.warn(
        'RESEND_API_KEY not set - emails will be logged to console',
      );
    }
  }

  async sendVerificationEmail(
    email: string,
    token: string,
    name?: string,
  ): Promise<void> {
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const verifyUrl = `${frontendUrl}/verify-email?token=${token}`;

    const subject = 'אמת את כתובת האימייל שלך - WhereIsMyMusic';
    const html = `
      <div dir="rtl" style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h1 style="color: #333;">שלום${name ? ` ${name}` : ''},</h1>
        <p>תודה שנרשמת ל-WhereIsMyMusic!</p>
        <p>לחץ על הכפתור למטה כדי לאמת את כתובת האימייל שלך:</p>
        <a href="${verifyUrl}"
           style="display: inline-block; background-color: #4F46E5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 16px 0;">
          אמת את האימייל
        </a>
        <p style="color: #666; font-size: 14px;">
          או העתק את הקישור הזה לדפדפן:<br/>
          <a href="${verifyUrl}">${verifyUrl}</a>
        </p>
        <p style="color: #999; font-size: 12px;">
          הקישור יפוג בעוד 24 שעות.
        </p>
      </div>
    `;

    await this.sendEmail(email, subject, html);
  }

  async sendPasswordResetEmail(
    email: string,
    token: string,
    name?: string,
  ): Promise<void> {
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const resetUrl = `${frontendUrl}/reset-password?token=${token}`;

    const subject = 'איפוס סיסמה - WhereIsMyMusic';
    const html = `
      <div dir="rtl" style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h1 style="color: #333;">שלום${name ? ` ${name}` : ''},</h1>
        <p>קיבלנו בקשה לאיפוס הסיסמה שלך.</p>
        <p>לחץ על הכפתור למטה כדי לאפס את הסיסמה:</p>
        <a href="${resetUrl}"
           style="display: inline-block; background-color: #4F46E5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin: 16px 0;">
          אפס סיסמה
        </a>
        <p style="color: #666; font-size: 14px;">
          או העתק את הקישור הזה לדפדפן:<br/>
          <a href="${resetUrl}">${resetUrl}</a>
        </p>
        <p style="color: #999; font-size: 12px;">
          הקישור יפוג בעוד שעה. אם לא ביקשת לאפס את הסיסמה, התעלם מאימייל זה.
        </p>
      </div>
    `;

    await this.sendEmail(email, subject, html);
  }

  private async sendEmail(
    to: string,
    subject: string,
    html: string,
  ): Promise<void> {
    const from = process.env.EMAIL_FROM || 'noreply@whereismymusic.com';

    if (this.resend) {
      try {
        await this.resend.emails.send({
          from,
          to,
          subject,
          html,
        });
        this.logger.log(`Email sent to ${to}`);
      } catch (error) {
        this.logger.error(`Failed to send email to ${to}`, error);
        throw error;
      }
    } else {
      // Dev mode: log email to console
      this.logger.log('========== EMAIL (DEV MODE) ==========');
      this.logger.log(`To: ${to}`);
      this.logger.log(`Subject: ${subject}`);
      this.logger.log(`HTML: ${html}`);
      this.logger.log('=======================================');
    }
  }
}
