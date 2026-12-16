import nodemailer from "nodemailer";
import { authConfig } from "../config/auth.config";
import { APP_NAME, EMAIL_CONTENT } from "../config/email.config";
import {
  button,
  footnote,
  paragraph,
  renderLayout,
  smallText,
} from "../utils/emailLayout";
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

export type AccountDisabledDetails = {
  reasonLabel: string;
  note?: string | undefined;
};

type ReasonCardOptions = {
  heading?: { label: string; value: string } | undefined;
  reasonTitle: string;
  reasonLabel: string;
  detailsTitle: string;
  note?: string | undefined;
};

const frontendUrl = authConfig.frontendOrigins[0] ?? "";

const passwordLink = (token: string) =>
  `${frontendUrl}/reset-password?token=${token}`;

const reasonCard = ({
  heading,
  reasonTitle,
  reasonLabel,
  detailsTitle,
  note,
}: ReasonCardOptions) => {
  const headingHtml = heading
    ? `<p style="margin: 0 0 6px; font-size: 13px; color: #6c757d;">${heading.label}</p>
       <p style="margin: 0 0 12px; font-size: 15px; font-weight: 700; color: #343a40;">
         ${escapeHtml(heading.value)}
       </p>`
    : "";

  const noteHtml = note
    ? `<p style="margin: 12px 0 0; font-size: 14px; line-height: 1.6; color: #495057;">
         <strong>${detailsTitle}</strong><br />
         ${escapeHtml(note).replace(/\n/g, "<br />")}
       </p>`
    : "";

  return `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"
      style="margin: 0 0 16px; background-color: #ffffff; border: 1px solid #dee2e6; border-radius: 8px;">
      <tr>
        <td style="padding: 16px 20px;">
          ${headingHtml}
          <p style="margin: 0; font-size: 14px; color: #495057;">
            <strong>${reasonTitle}</strong> ${escapeHtml(reasonLabel)}
          </p>
          ${noteHtml}
        </td>
      </tr>
    </table>`;
};

export class EmailService {
  private transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  private async send(
    user: EmailRecipient,
    { subject, title }: { subject: string; title: string },
    contentHtml: string,
  ) {
    try {
      await this.transporter.sendMail({
        from: `"${APP_NAME}" <${process.env.EMAIL_USER}>`,
        to: user.email,
        subject,
        html: renderLayout(title, user.first_name, contentHtml),
      });
    } catch (error) {
      console.error(
        `[EmailService] Eroare la trimiterea emailului către ${user.email}:`,
        error,
      );
    }
  }

  public async sendPasswordResetEmail(
    user: EmailRecipient,
    resetToken: string,
  ): Promise<void> {
    const text = EMAIL_CONTENT.passwordReset;

    await this.send(
      user,
      text,
      paragraph(text.intro) +
        button(passwordLink(resetToken), text.button) +
        smallText(text.expiry) +
        footnote(text.note, text.noteTitle),
    );
  }

  public async sendAdRemovedEmail(
    user: EmailRecipient,
    { adTitle, reasonLabel, note }: AdRemovedDetails,
  ): Promise<void> {
    const text = EMAIL_CONTENT.adRemoved;

    await this.send(
      user,
      text,
      paragraph(text.intro) +
        reasonCard({
          heading: { label: text.adLabel, value: adTitle },
          reasonTitle: text.reasonLabel,
          reasonLabel,
          detailsTitle: text.detailsLabel,
          note,
        }) +
        paragraph(text.outro) +
        button(frontendUrl, text.button),
    );
  }

  public async sendAdminInviteEmail(
    user: EmailRecipient,
    token: string,
  ): Promise<void> {
    const text = EMAIL_CONTENT.adminInvite;

    await this.send(
      user,
      text,
      paragraph(text.intro) +
        button(passwordLink(token), text.button) +
        smallText(text.expiry) +
        footnote(text.note),
    );
  }

  public async sendAccountDisabledEmail(
    user: EmailRecipient,
    { reasonLabel, note }: AccountDisabledDetails,
  ): Promise<void> {
    const text = EMAIL_CONTENT.accountDisabled;

    await this.send(
      user,
      text,
      paragraph(text.intro) +
        reasonCard({
          reasonTitle: text.reasonLabel,
          reasonLabel,
          detailsTitle: text.detailsLabel,
          note,
        }) +
        paragraph(text.outro) +
        footnote(text.note, text.noteTitle),
    );
  }

  public async sendAccountEnabledEmail(user: EmailRecipient): Promise<void> {
    const text = EMAIL_CONTENT.accountEnabled;

    await this.send(
      user,
      text,
      paragraph(text.intro) + button(frontendUrl, text.button),
    );
  }
}
