import nodemailer from 'nodemailer';
import type { PropertyListing } from './types';

export interface EmailSendResult {
  sent: boolean;
  mode: 'smtp' | 'preview';
  message: string;
}

export async function sendPriceAlertEmail(
  toEmail: string,
  destination: string,
  maxPriceEur: number,
  matches: PropertyListing[]
): Promise<EmailSendResult> {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const port = Number(process.env.SMTP_PORT) || 587;
  const from = process.env.SMTP_FROM || user || 'alerts@gtnelqotun.app';

  const topMatches = matches.slice(0, 5);
  const subject = `🏡 gtnelqotun Preis-Alert: ${matches.length} Häuser in ${destination} bis ${new Intl.NumberFormat('de-DE').format(maxPriceEur)} €`;

  const htmlRows = topMatches
    .map(
      (m) => `
      <div style="border:1px solid #e5e5e5;border-radius:12px;padding:14px;margin-bottom:12px;font-family:sans-serif;">
        <h3 style="margin:0 0 6px 0;color:#141413;">${m.title}</h3>
        <p style="margin:0 0 8px 0;color:#D96B43;font-weight:bold;font-size:18px;">
          ${new Intl.NumberFormat('de-DE').format(m.priceEur)} € · ${m.rooms} Zi. · ${m.areaSqm} m²
        </p>
        <p style="margin:0 0 10px 0;color:#555;font-size:13px;">${m.shortSummary}</p>
        <a href="${m.sourceUrl}" style="display:inline-block;background:#D96B43;color:#fff;padding:8px 14px;border-radius:8px;text-decoration:none;font-weight:bold;font-size:13px;">
          Direkt zum Inserat (${m.sourceName}) →
        </a>
      </div>`
    )
    .join('');

  const html = `
    <div style="max-width:600px;margin:0 auto;font-family:sans-serif;">
      <h2 style="color:#D96B43;">gtnelqotun — Neue passende Häuser gefunden!</h2>
      <p>Für deinen Preis-Alert in <strong>${destination}</strong> (max. ${new Intl.NumberFormat('de-DE').format(maxPriceEur)} €) wurden <strong>${matches.length} passende Immobilien</strong> gefunden:</p>
      ${htmlRows}
    </div>
  `;

  if (!host || !user || !pass) {
    return {
      sent: false,
      mode: 'preview',
      message: `Live-Check erfolgreich: ${matches.length} passende Häuser gefunden! (Für automatischen E-Mail-Versand an ${toEmail} trage einfach SMTP_HOST, SMTP_USER & SMTP_PASS in .env.local ein.)`,
    };
  }

  try {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });

    await transporter.sendMail({
      from,
      to: toEmail,
      subject,
      html,
    });

    return {
      sent: true,
      mode: 'smtp',
      message: `E-Mail mit ${matches.length} passenden Häusern wurde erfolgreich an ${toEmail} gesendet!`,
    };
  } catch (err) {
    return {
      sent: false,
      mode: 'preview',
      message: `SMTP-Fehler: ${err instanceof Error ? err.message : 'Versand fehlgeschlagen'}. ${matches.length} passende Häuser wurden trotzdem gefunden.`,
    };
  }
}
