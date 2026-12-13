import nodemailer from "nodemailer";
import { authConfig } from "../config/auth.config";
import { escapeHtml } from "../utils/escapeHtml";

export type EmailRecipient = {
  first_name: string;
  email: string;
};

export type AdRemovedDetails = {
  adTitle: string;
  reasonLabel: string;
  note?: string | undefined;
};

const BUTTON_STYLE =
  "display: inline-block; padding: 13px 26px; border-radius: 8px; background-color: #00897b; color: #ffffff; font-size: 15px; font-weight: 700; text-decoration: none;";
const PARAGRAPH_STYLE =
  "margin: 0 0 16px; font-size: 15px; line-height: 1.7; color: #495057;";
const NOTE_STYLE =
  "margin: 24px 0 0; font-size: 13px; line-height: 1.6; color: #6c757d;";
const DIVIDER = `<div style="height: 1px; background-color: #dee2e6;"></div>`;

const button = (href: string, label: string) => `
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
    <tr>
      <td align="center" style="padding: 16px 0 24px;">
        <a href="${href}" style="${BUTTON_STYLE}">${label}</a>
      </td>
    </tr>
  </table>`;

export class EmailService {
  private transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  private get frontendUrl() {
    return authConfig.frontendOrigins[0] ?? "";
  }

  private renderLayout(
    title: string,
    firstName: string,
    contentHtml: string,
  ): string {
    return `
    <!doctype html>
    <html lang="ro">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>${title}</title>
      </head>
      <body style="margin: 0; padding: 0; background-color: #f8fafb; font-family: Inter, Arial, sans-serif; color: #343a40;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color: #f8fafb; padding: 32px 16px;">
          <tr>
            <td align="center">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width: 570px; background-color: #f1f5f5; border: 1px solid #dee2e6; border-radius: 12px; overflow: hidden;">
                <tr>
                  <td style="padding: 28px 32px 20px; text-align: center;">
                    <h1 style="margin: 18px 0 8px; font-size: 24px; line-height: 1.3; color: #343a40;">
                      ${title}
                    </h1>
                    <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #6c757d;">
                      Salut ${escapeHtml(firstName)},
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 0 32px 32px;">
                    ${contentHtml}
                  </td>
                </tr>
                <tr>
                  <td style="padding: 20px 32px; text-align: center; background-color: #e9f1f0;">
                    <p style="margin: 0; font-size: 12px; color: #6c757d;">
                      © ${new Date().getFullYear()} reVinde
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;
  }

  private async send(to: string, subject: string, html: string) {
    try {
      await this.transporter.sendMail({
        from: `"reVinde" <${process.env.EMAIL_USER}>`,
        to,
        subject,
        html,
      });
    } catch (error) {
      console.error(
        `[EmailService] Eroare la trimiterea emailului către ${to}:`,
        error,
      );
    }
  }

  public async sendPasswordResetEmail(
    user: EmailRecipient,
    resetToken: string,
  ): Promise<void> {
    const resetLink = `${this.frontendUrl}/reset-password?token=${resetToken}`;

    const content = `
      <p style="${PARAGRAPH_STYLE}">
        Am primit o solicitare pentru resetarea parolei contului tău.
        Dacă ai făcut această solicitare, poți seta o parolă nouă
        folosind butonul de mai jos.
      </p>
      ${button(resetLink, "Setează o parolă nouă")}
      <p style="margin: 0 0 24px; font-size: 14px; line-height: 1.6; color: #6c757d;">
        Din motive de securitate, acest link va expira în
        <strong style="color: #495057;">15 minute</strong>.
      </p>
      ${DIVIDER}
      <p style="${NOTE_STYLE}">
        <strong style="color: #495057;">Nu ai solicitat această modificare?</strong><br />
        Poți ignora acest email în siguranță. Contul tău rămâne protejat.
      </p>`;

    await this.send(
      user.email,
      "Resetarea parolei pentru contul tău reVinde",
      this.renderLayout("Resetare parolă", user.first_name, content),
    );
  }

  public async sendAdRemovedEmail(
    user: EmailRecipient,
    details: AdRemovedDetails,
  ): Promise<void> {
    const noteHtml = details.note
      ? `<p style="margin: 12px 0 0; font-size: 14px; line-height: 1.6; color: #495057;">
           <strong>Detalii:</strong><br />
           ${escapeHtml(details.note).replace(/\n/g, "<br />")}
         </p>`
      : "";

    const content = `
      <p style="${PARAGRAPH_STYLE}">
        Unul dintre anunțurile tale a fost eliminat de un administrator,
        deoarece nu respectă regulile platformei.
      </p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"
        style="margin: 0 0 16px; background-color: #ffffff; border: 1px solid #dee2e6; border-radius: 8px;">
        <tr>
          <td style="padding: 16px 20px;">
            <p style="margin: 0 0 6px; font-size: 13px; color: #6c757d;">Anunț</p>
            <p style="margin: 0 0 12px; font-size: 15px; font-weight: 700; color: #343a40;">
              ${escapeHtml(details.adTitle)}
            </p>
            <p style="margin: 0; font-size: 14px; color: #495057;">
              <strong>Motiv:</strong> ${escapeHtml(details.reasonLabel)}
            </p>
            ${noteHtml}
          </td>
        </tr>
      </table>
      <p style="${PARAGRAPH_STYLE}">
        Anunțul și imaginile lui au fost șterse definitiv. Poți publica oricând
        un anunț nou, cu condiția să respecte regulile platformei.
      </p>
      ${button(this.frontendUrl, "Mergi la reVinde")}`;

    await this.send(
      user.email,
      "Unul dintre anunțurile tale a fost eliminat",
      this.renderLayout("Anunț eliminat", user.first_name, content),
    );
  }

  public async sendAdminInviteEmail(
    user: EmailRecipient,
    token: string,
  ): Promise<void> {
    const link = `${this.frontendUrl}/reset-password?token=${token}`;

    const content = `
      <p style="${PARAGRAPH_STYLE}">
        Ai primit un cont de administrator pe reVinde. Alege-ți o parolă
        folosind butonul de mai jos, apoi conectează-te cu această adresă
        de email.
      </p>
      ${button(link, "Alege parola")}
      <p style="margin: 0 0 24px; font-size: 14px; line-height: 1.6; color: #6c757d;">
        Linkul expiră în <strong style="color: #495057;">24 de ore</strong>.
        Dacă a expirat, folosește opțiunea „Am uitat parola” din pagina de
        autentificare.
      </p>
      ${DIVIDER}
      <p style="${NOTE_STYLE}">
        Dacă nu te așteptai la acest email, îl poți ignora.
      </p>`;

    await this.send(
      user.email,
      "Contul tău de administrator reVinde",
      this.renderLayout("Cont de administrator", user.first_name, content),
    );
  }
}
