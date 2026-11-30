import {APP_NAME, codeBox, emailLayout, paragraph} from './layout';

type ResetPasswordEmailParams = {
  code: string;
  expiresMinutes: number;
  recipientName?: string;
};

export function resetPasswordEmailTemplate({code, expiresMinutes, recipientName}: ResetPasswordEmailParams) {
  const greeting = recipientName?.trim() ? `Hi ${recipientName.trim()},` : 'Hi,';
  const subject = `Your ${APP_NAME} password reset code`;
  const intro = `We received a request to reset your ${APP_NAME} password. Enter this code on the reset page, then choose a new password.`;
  const outro = `If you didn't ask to reset your password, you can ignore this email. Your password stays the same.`;

  const text = [greeting, intro, `Reset code: ${code}`, `This code expires in ${expiresMinutes} minutes.`, outro, `Sincerely,\nThe ${APP_NAME} Admissions Faculty`].join('\n\n');

  const html = emailLayout({
    title: subject,
    preheader: `Your reset code is ${code}. It expires in ${expiresMinutes} minutes.`,
    body: paragraph(greeting) + paragraph(intro) + codeBox(code, expiresMinutes) + paragraph(outro)
  });

  return {subject, text, html};
}
