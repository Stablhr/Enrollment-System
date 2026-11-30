import nodemailer from 'nodemailer';
import {verificationCodeEmailTemplate} from '../api/templates/verificationCodeEmail';
import {decisionLetterEmailTemplate} from '../api/templates/decisionLetterEmail';

jest.mock('nodemailer', () => ({createTransport: jest.fn()}));

const sendMail = jest.fn();
jest.mocked(nodemailer.createTransport).mockReturnValue({sendMail} as never);

// email.service reads SMTP settings when it sends, so set them before loading it.
Object.assign(process.env, {
  SMTP_HOST: 'smtp.test',
  SMTP_PORT: '587',
  SMTP_USER: 'user',
  SMTP_PASS: 'pass',
  SMTP_FROM: 'CVUS <no-reply@cvus.test>'
});

function loadEmailService() {
  let service!: typeof import('../api/services/email.service');
  jest.isolateModules(() => {
    service = require('../api/services/email.service');
  });
  return service.emailService;
}

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47]);

describe('school logo in emails', () => {
  it('every email shows the CVUS logo image and name in its header', () => {
    for (const email of [
      verificationCodeEmailTemplate({code: '123456', expiresMinutes: 10}),
      decisionLetterEmailTemplate({firstName: 'Ana', lastName: 'Cruz', program: 'BSIT', status: 'qualified'})
    ]) {
      expect(email.html).toContain('src="cid:cvus-logo"');
      expect(email.html).toContain('alt="CVUS logo"');
      expect(email.html).toContain('>CVUS<');
    }
  });

  it('sendEmail attaches the logo PNG inline when the html uses it', async () => {
    sendMail.mockClear();
    const {html} = verificationCodeEmailTemplate({code: '123456', expiresMinutes: 10});
    await loadEmailService().sendEmail({to: 'a@b.test', subject: 's', text: 't', html});

    const attachments = sendMail.mock.calls[0][0].attachments;
    expect(attachments).toHaveLength(1);
    expect(attachments[0]).toMatchObject({cid: 'cvus-logo', contentType: 'image/png', filename: 'cvus-logo.png'});
    expect(attachments[0].content.subarray(0, 4)).toEqual(PNG_SIGNATURE);
  });

  it('sendEmail adds no attachment for html without the logo', async () => {
    sendMail.mockClear();
    await loadEmailService().sendEmail({to: 'a@b.test', subject: 's', text: 't', html: '<p>hi</p>'});
    expect(sendMail.mock.calls[0][0].attachments).toBeUndefined();
  });
});
