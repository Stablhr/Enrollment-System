/**
 * Shared CVUS email layout. Table-based with inline styles because email clients (Gmail, Outlook)
 * ignore most CSS. The logo is a PNG attached inline (see logo.ts), because Gmail doesn't display SVG.
 */
import {LOGO_CID} from './logo';

export const APP_NAME = 'CVUS';

const COLORS = {
  page: '#eef1f5',
  card: '#ffffff',
  header: '#1b1c1f',
  accent: '#1ea7ff',
  accentInk: '#0a1620',
  text: '#1f2329',
  muted: '#5f6773',
  line: '#e3e7ec'
};

const FONT = "'Segoe UI', Helvetica, Arial, sans-serif";

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function paragraph(text: string) {
  return `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:${COLORS.text};">${escapeHtml(text)}</p>`;
}

export function codeBox(code: string, expiresMinutes: number) {
  return `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 24px;">
  <tr><td align="center" style="background:#eaf6ff;border:1px dashed ${COLORS.accent};border-radius:12px;padding:20px;">
    <div style="font-family:Consolas,'Courier New',monospace;font-size:32px;font-weight:700;letter-spacing:10px;color:${COLORS.accentInk};">${escapeHtml(code)}</div>
    <div style="margin-top:8px;font-size:13px;color:${COLORS.muted};">This code expires in ${expiresMinutes} minutes.</div>
  </td></tr>
</table>`;
}

export function button(label: string, href: string) {
  return `
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 24px;">
  <tr><td style="border-radius:10px;background:${COLORS.accent};">
    <a href="${escapeHtml(href)}" style="display:inline-block;padding:13px 26px;font-size:15px;font-weight:700;color:${COLORS.accentInk};text-decoration:none;border-radius:10px;">${escapeHtml(label)}</a>
  </td></tr>
</table>`;
}

export function banner(text: string, tone: 'success' | 'neutral') {
  const style =
    tone === 'success'
      ? 'background:#e8f7ee;border-left:4px solid #1f9d55;color:#14673a;'
      : `background:#f3f5f8;border-left:4px solid ${COLORS.muted};color:${COLORS.text};`;
  return `<div style="${style}padding:14px 16px;margin:0 0 20px;font-size:16px;font-weight:700;">${escapeHtml(text)}</div>`;
}

export function detailRow(label: string, value: string) {
  return `<tr>
  <td style="padding:10px 0;border-bottom:1px solid ${COLORS.line};font-size:13px;color:${COLORS.muted};width:40%;">${escapeHtml(label)}</td>
  <td style="padding:10px 0;border-bottom:1px solid ${COLORS.line};font-size:14px;font-weight:600;color:${COLORS.text};">${escapeHtml(value)}</td>
</tr>`;
}

export function heading(text: string) {
  return `<h2 style="margin:8px 0 12px;font-size:16px;color:${COLORS.text};">${escapeHtml(text)}</h2>`;
}

export function list(items: string[]) {
  return `<ul style="margin:0 0 20px;padding-left:20px;font-size:15px;line-height:1.6;color:${COLORS.text};">${items
    .map(item => `<li style="margin-bottom:6px;">${escapeHtml(item)}</li>`)
    .join('')}</ul>`;
}

/** Wraps body HTML (already escaped by the helpers above) in the branded page. */
export function emailLayout({title, preheader, body}: {title: string; preheader: string; body: string}) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="color-scheme" content="light" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background:${COLORS.page};font-family:${FONT};">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${COLORS.page};">
    <tr><td align="center" style="padding:32px 16px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
        <tr><td style="background:${COLORS.header};border-radius:16px 16px 0 0;padding:20px 28px;">
          <table role="presentation" cellpadding="0" cellspacing="0"><tr>
            <td style="width:40px;vertical-align:middle;">
              <img src="cid:${LOGO_CID}" width="40" height="40" alt="${APP_NAME} logo" style="display:block;border:0;outline:none;width:40px;height:40px;" />
            </td>
            <td style="padding-left:12px;vertical-align:middle;font-size:22px;font-weight:800;letter-spacing:-0.3px;color:#ffffff;">${APP_NAME}</td>
          </tr></table>
        </td></tr>
        <tr><td style="background:${COLORS.card};border-radius:0 0 16px 16px;padding:32px 28px 12px;">
          ${body}
          <p style="margin:24px 0 16px;font-size:15px;line-height:1.6;color:${COLORS.text};">Sincerely,<br />The ${APP_NAME} Admissions Faculty</p>
        </td></tr>
        <tr><td style="padding:20px 8px;text-align:center;font-size:12px;line-height:1.6;color:${COLORS.muted};">
          You're receiving this because you have a ${APP_NAME} student account.<br />
          © ${new Date().getFullYear()} ${APP_NAME}
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}
