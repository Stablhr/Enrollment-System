type DecisionLetterParams = {
  firstName: string;
  lastName: string;
  program: string;
  status: 'qualified' | 'not_qualified';
  remarks?: string;
};

const APP_NAME = 'Enrollment System';

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function decisionLetterParagraphs({program, status, remarks}: DecisionLetterParams) {
  if (status === 'qualified') {
    return [
      `Congratulations! We are pleased to inform you that you have qualified for the ${program} program.`,
      'Please wait for further enrollment instructions from the Registrar’s Office.'
    ];
  }
  return [
    `Thank you for your interest in the ${program} program. After reviewing your application, we regret to inform you that you did not qualify at this time.`,
    ...(remarks ? [`Remarks from the faculty: ${remarks}`] : []),
    'You are welcome to submit a new application.'
  ];
}

export function decisionLetterEmailTemplate(params: DecisionLetterParams) {
  const subject =
    params.status === 'qualified'
      ? 'Your application has been accepted'
      : 'Update on your application';
  const greeting = `Dear ${params.firstName} ${params.lastName},`;
  const paragraphs = decisionLetterParagraphs(params);

  const text = [greeting, ...paragraphs, `Sincerely,\nThe ${APP_NAME} Faculty`].join('\n\n');

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${subject}</title>
  </head>
  <body style="margin:0;padding:0;background:#f5f7fb;font-family:Arial,Helvetica,sans-serif;">
    <div style="max-width:520px;margin:0 auto;padding:24px;">
      <div style="background:#ffffff;border-radius:14px;padding:24px;border:1px solid #e7eaf2;">
        <div style="font-size:18px;font-weight:700;color:#111827;">${APP_NAME}</div>
        <div style="margin-top:12px;font-size:14px;color:#374151;line-height:1.5;">${escapeHtml(greeting)}</div>
        ${paragraphs
          .map(
            p =>
              `<div style="margin-top:10px;font-size:14px;color:#374151;line-height:1.5;">${escapeHtml(p)}</div>`
          )
          .join('\n        ')}
        <div style="margin-top:14px;font-size:13px;color:#6b7280;line-height:1.5;">
          Sincerely,<br />
          The ${APP_NAME} Faculty
        </div>
      </div>
      <div style="margin-top:14px;text-align:center;font-size:12px;color:#9ca3af;">
        © ${new Date().getFullYear()} ${APP_NAME}
      </div>
    </div>
  </body>
</html>`;

  return {subject, text, html};
}
