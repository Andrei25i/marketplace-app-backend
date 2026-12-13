import { APP_NAME, EMAIL_CONTENT } from "../config/email.config";
import { escapeHtml } from "./escapeHtml";

const BUTTON_STYLE =
  "display: inline-block; padding: 13px 26px; border-radius: 8px; background-color: #00897b; color: #ffffff; font-size: 15px; font-weight: 700; text-decoration: none;";
const PARAGRAPH_STYLE =
  "margin: 0 0 16px; font-size: 15px; line-height: 1.7; color: #495057;";
const SMALL_TEXT_STYLE =
  "margin: 0 0 24px; font-size: 14px; line-height: 1.6; color: #6c757d;";
const NOTE_STYLE =
  "margin: 24px 0 0; font-size: 13px; line-height: 1.6; color: #6c757d;";
const DIVIDER = `<div style="height: 1px; background-color: #dee2e6;"></div>`;

const styleStrong = (html: string) =>
  html.replaceAll("<strong>", `<strong style="color: #495057;">`);

export const paragraph = (html: string) =>
  `<p style="${PARAGRAPH_STYLE}">${html}</p>`;

export const smallText = (html: string) =>
  `<p style="${SMALL_TEXT_STYLE}">${styleStrong(html)}</p>`;

export const footnote = (html: string, title?: string) => {
  const heading = title ? `<strong>${title}</strong><br />` : "";
  return `${DIVIDER}<p style="${NOTE_STYLE}">${styleStrong(heading + html)}</p>`;
};

export const button = (href: string, label: string) => `
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
    <tr>
      <td align="center" style="padding: 16px 0 24px;">
        <a href="${href}" style="${BUTTON_STYLE}">${label}</a>
      </td>
    </tr>
  </table>`;

export const renderLayout = (
  title: string,
  firstName: string,
  contentHtml: string,
) => `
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
                    ${EMAIL_CONTENT.greeting} ${escapeHtml(firstName)},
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
                    © ${new Date().getFullYear()} ${APP_NAME}
                  </p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
  </html>`;
