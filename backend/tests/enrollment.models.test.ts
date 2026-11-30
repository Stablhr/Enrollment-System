import {Types} from 'mongoose';
import {ApplicationModel} from '../api/models/Application.model';
import {DOCUMENT_KINDS} from '../api/constants/enrollment';

function validApplication(overrides: Record<string, unknown> = {}) {
  return {
    student: new Types.ObjectId(),
    email: 'student@example.com',
    program: 'BSIT',
    firstName: 'Juan',
    lastName: 'Dela Cruz',
    birthDate: new Date('2006-05-01'),
    sex: 'male',
    address: '123 Rizal St, Manila',
    contactNumber: '09123456789',
    previousSchool: 'Manila Science High School',
    yearGraduated: 2024,
    generalAverage: 90,
    documents: DOCUMENT_KINDS.map(kind => ({
      kind,
      file: new Types.ObjectId(),
      originalName: `${kind}.pdf`,
      mimeType: 'application/pdf',
      size: 1000
    })),
    ...overrides
  };
}

describe('ApplicationModel validation', () => {
  it('valid application passes validation', () => {
    expect(new ApplicationModel(validApplication()).validateSync()).toBeUndefined();
  });

  it('rejects unknown program', () => {
    const err = new ApplicationModel(validApplication({program: 'BSN'})).validateSync();
    expect(err?.errors.program).toBeDefined();
  });

  it.each([74, 101])('rejects generalAverage %d', value => {
    const err = new ApplicationModel(validApplication({generalAverage: value})).validateSync();
    expect(err?.errors.generalAverage).toBeDefined();
  });

  it("rejects contactNumber '9123456789'", () => {
    const err = new ApplicationModel(
      validApplication({contactNumber: '9123456789'})
    ).validateSync();
    expect(err?.errors.contactNumber).toBeDefined();
  });

  it('has a unique index allowing one pending application per student', () => {
    const index = ApplicationModel.schema
      .indexes()
      .find(([fields, opts]) => fields.student === 1 && opts?.unique);
    expect(index?.[1]).toMatchObject({unique: true, partialFilterExpression: {status: 'pending'}});
  });

  it('status defaults to pending and letterSent to false', () => {
    const app = new ApplicationModel(validApplication());
    expect(app.status).toBe('pending');
    expect(app.letterSent).toBe(false);
  });
});
