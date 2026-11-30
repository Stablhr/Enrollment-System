import {APP_NAME, codeBox, emailLayout, paragraph} from './layout';

type VerificationCodeEmailParams = {
  code: string;
  expiresMinutes: number;
  recipientName?: string;
};

export function verificationCodeEmailTemplate({code, expiresMinutes, recipientName}: VerificationCodeEmailParams) {
  const greeting = recipientName?.trim() ? `Hi ${recipientName.trim()},` : 'Hi,';
  const subject = `Your ${APP_NAME} verification code`;
  const intro = `Welcome to ${APP_NAME}! Enter this code on the verification page to activate your account and start your application.`;
  const outro = `If you didn't create a ${APP_NAME} account, you can ignore this email.`;

  const text = [greeting, intro, `Verification code: ${code}`, `This code expires in ${expiresMinutes} minutes.`, outro, `Sincerely,\nThe ${APP_NAME} Admissions Faculty`].join('\n\n');

  const html = emailLayout({
    title: subject,
    preheader: `Your code is ${code}. It expires in ${expiresMinutes} minutes.`,
    body: paragraph(greeting) + paragraph(intro) + codeBox(code, expiresMinutes) + paragraph(outro)
  });

  return {subject, text, html};
}
