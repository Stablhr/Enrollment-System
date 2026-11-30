import {APP_NAME, banner, button, detailRow, emailLayout, heading, list, paragraph} from './layout';

type DecisionLetterParams = {
  firstName: string;
  lastName: string;
  program: string;
  status: 'qualified' | 'not_qualified';
  remarks?: string;
  /** Site address for the button; the button is left out when it isn't set. */
  appUrl?: string;
};

/** Letter wording, also shown on the student's page (frontend/src/lib/enrollment.ts) — keep them in sync. */
export function decisionLetterParagraphs({program, status, remarks}: Pick<DecisionLetterParams, 'program' | 'status' | 'remarks'>) {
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

const NEXT_STEPS = [
  'The Registrar’s Office will email you your enrollment schedule.',
  'Prepare the original copies of the documents you uploaded. You will show them when you enroll.',
  'Keep this email for your records.'
];

export function decisionLetterEmailTemplate(params: DecisionLetterParams) {
  const qualified = params.status === 'qualified';
  const subject = qualified
    ? `You qualified for ${params.program} at ${APP_NAME}`
    : `Update on your ${params.program} application at ${APP_NAME}`;
  const greeting = `Dear ${params.firstName} ${params.lastName},`;
  const paragraphs = decisionLetterParagraphs(params);
  const link = params.appUrl
    ? qualified
      ? {label: 'View my application', href: `${params.appUrl.replace(/\/+$/, '')}/student`}
      : {label: 'Apply again', href: `${params.appUrl.replace(/\/+$/, '')}/student/apply`}
    : null;

  const text = [
    greeting,
    ...paragraphs,
    ...(qualified ? ['What happens next:', ...NEXT_STEPS.map(s => `- ${s}`)] : []),
    ...(link ? [`${link.label}: ${link.href}`] : []),
    `Sincerely,\nThe ${APP_NAME} Admissions Faculty`
  ].join('\n\n');

  const body =
    paragraph(greeting) +
    banner(qualified ? 'You qualified!' : 'Application result: not qualified', qualified ? 'success' : 'neutral') +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px;">
      ${detailRow('Applicant', `${params.firstName} ${params.lastName}`)}
      ${detailRow('Program', params.program)}
      ${detailRow('Result', qualified ? 'Qualified' : 'Not qualified')}
    </table>` +
    paragraphs.map(paragraph).join('') +
    (qualified ? heading('What happens next') + list(NEXT_STEPS) : '') +
    (link ? button(link.label, link.href) : '');

  const html = emailLayout({
    title: subject,
    preheader: qualified
      ? `Congratulations, you qualified for ${params.program}.`
      : `The faculty has reviewed your ${params.program} application.`,
    body
  });

  return {subject, text, html};
}
