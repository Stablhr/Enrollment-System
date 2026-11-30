import {verificationCodeEmailTemplate} from '../api/templates/verificationCodeEmail';
import {resetPasswordEmailTemplate} from '../api/templates/resetPasswordEmail';
import {decisionLetterEmailTemplate} from '../api/templates/decisionLetterEmail';

const APP_URL = 'http://localhost:3000';

describe('verificationCodeEmailTemplate', () => {
  const email = verificationCodeEmailTemplate({code: '482913', expiresMinutes: 10, recipientName: 'Juan'});

  it('is branded CVUS and greets the student', () => {
    expect(email.subject).toBe('Your CVUS verification code');
    expect(email.html).toContain('CVUS');
    expect(email.html).toContain('Hi Juan,');
  });

  it('shows the code and when it expires in both html and text', () => {
    expect(email.html).toContain('482913');
    expect(email.text).toContain('482913');
    expect(email.html).toContain('10 minutes');
    expect(email.text).toContain('10 minutes');
  });
});

describe('resetPasswordEmailTemplate', () => {
  const email = resetPasswordEmailTemplate({code: '551200', expiresMinutes: 10, recipientName: 'Juan'});

  it('shows the code and tells people who did not ask to ignore it', () => {
    expect(email.subject).toBe('Your CVUS password reset code');
    expect(email.html).toContain('551200');
    expect(email.text).toContain("didn't ask");
  });
});

describe('decisionLetterEmailTemplate', () => {
  const base = {firstName: 'Juan', lastName: 'Dela Cruz', program: 'BSIT'};

  it('qualified: names the program, lists next steps and links to the student page', () => {
    const email = decisionLetterEmailTemplate({...base, status: 'qualified', appUrl: APP_URL});
    expect(email.subject).toBe('You qualified for BSIT at CVUS');
    expect(email.html).toContain('What happens next');
    expect(email.html).toContain(`href="${APP_URL}/student"`);
    expect(email.html).toContain('View my application');
    expect(email.text).toContain(`${APP_URL}/student`);
  });

  it('not qualified: shows escaped remarks and an apply-again link, without next steps', () => {
    const email = decisionLetterEmailTemplate({
      ...base,
      status: 'not_qualified',
      remarks: 'Average below <75>',
      appUrl: APP_URL
    });
    expect(email.subject).toBe('Update on your BSIT application at CVUS');
    expect(email.html).toContain('Average below &lt;75&gt;');
    expect(email.html).toContain(`href="${APP_URL}/student/apply"`);
    expect(email.html).toContain('Apply again');
    expect(email.html).not.toContain('What happens next');
  });

  it('leaves the button out when no site address is configured', () => {
    const email = decisionLetterEmailTemplate({...base, status: 'qualified'});
    expect(email.html).not.toContain('href=');
  });
});
