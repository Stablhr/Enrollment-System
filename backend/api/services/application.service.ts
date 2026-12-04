import mongoose from 'mongoose';
import {applicationRepository} from '../repositories/application.repository';
import {applicationFileRepository} from '../repositories/applicationFile.repository';
import {userRepository} from '../repositories/user.repository';
import {ApiError} from '../utils/error';
import {ErrorCodes} from '../constants/errorCodes';
import {ApplicationStatus, DOCUMENT_KINDS, DocumentKind, STATUSES} from '../constants/enrollment';
import {CreateApplicationInput, DecisionInput, ListQueryInput} from '../dtos/application.dto';
import {JwtPayload} from '../middleware/auth';
import {ApplicationDocument} from '../models/Application.model';
import {emailService} from './email.service';
import {decisionLetterEmailTemplate} from '../templates/decisionLetterEmail';
import {logger} from '../logging/logger';
import {env} from '../config/env';

export type UploadedDocuments = Partial<Record<DocumentKind, Express.Multer.File[]>>;

function notFound() {
  return new ApiError(404, ErrorCodes.APPLICATION_NOT_FOUND, 'Application not found');
}

function applicationExists() {
  return new ApiError(409, ErrorCodes.APPLICATION_EXISTS, 'You already have an active application');
}

function assertId(id: string) {
  if (!mongoose.isValidObjectId(id)) throw notFound();
}

const PAGE_SIZE = 10;

async function sendLetter(application: ApplicationDocument) {
  const letter = decisionLetterEmailTemplate({
    firstName: application.firstName,
    lastName: application.lastName,
    program: application.program,
    status: application.status as 'qualified' | 'not_qualified',
    remarks: application.remarks,
    appUrl: env.APP_URL
  });
  await emailService.sendEmail({to: application.email, ...letter});
  await applicationRepository.setLetterSent(application.id, true);
  application.letterSent = true;
}

export const applicationService = {
  async create(studentId: string, input: CreateApplicationInput, uploaded: UploadedDocuments) {
    const docs = DOCUMENT_KINDS.map(kind => ({kind, file: uploaded[kind]?.[0]}));
    if (docs.some(d => !d.file)) {
      throw new ApiError(400, ErrorCodes.VALIDATION_ERROR, 'All four documents are required');
    }

    if (await applicationRepository.findActiveByStudent(studentId)) throw applicationExists();

    const student = await userRepository.findById(studentId);
    if (!student) throw new ApiError(401, ErrorCodes.UNAUTHORIZED, 'Account not found');

    const saved = await applicationFileRepository.createMany(
      docs.map(d => ({owner: studentId, data: d.file!.buffer, mimeType: d.file!.mimetype, size: d.file!.size}))
    );
    const fileIds = saved.map(f => f._id);

    try {
      return await applicationRepository.create({
        ...input,
        student: new mongoose.Types.ObjectId(studentId),
        email: student.email,
        documents: docs.map((d, i) => ({
          kind: d.kind,
          file: fileIds[i],
          originalName: d.file!.originalname,
          mimeType: d.file!.mimetype,
          size: d.file!.size
        }))
      });
    } catch (error) {
      await applicationFileRepository.deleteMany(fileIds);
      if ((error as {code?: number}).code === 11000) throw applicationExists();
      throw error;
    }
  },

  listMine(studentId: string) {
    return applicationRepository.listByStudent(studentId);
  },

  async withdraw(studentId: string, id: string) {
    assertId(id);
    const deleted = await applicationRepository.deletePendingByStudent(id, studentId);
    if (deleted) {
      await applicationFileRepository.deleteMany(deleted.documents.map(d => d.file.toString()));
      return;
    }

    const existing = await applicationRepository.findById(id);
    if (!existing || existing.student.toString() !== studentId) throw notFound();
    throw new ApiError(409, ErrorCodes.APPLICATION_NOT_PENDING, 'Only pending applications can be withdrawn');
  },

  async stats() {
    const byProgram = await applicationRepository.countByProgramAndStatus();
    const byStatus = Object.fromEntries(STATUSES.map(s => [s, 0])) as Record<ApplicationStatus, number>;
    for (const counts of Object.values(byProgram)) {
      for (const s of STATUSES) byStatus[s] += counts[s];
    }
    const total = Object.values(byStatus).reduce((sum, n) => sum + n, 0);
    return {total, byStatus, byProgram};
  },

  async list(query: ListQueryInput) {
    const {page, ...filter} = query;
    const [items, total] = await Promise.all([
      applicationRepository.list(filter, (page - 1) * PAGE_SIZE, PAGE_SIZE),
      applicationRepository.count(filter)
    ]);
    return {items, total, page, pageSize: PAGE_SIZE};
  },

  async getById(id: string) {
    assertId(id);
    const application = await applicationRepository.findById(id);
    if (!application) throw notFound();
    return application;
  },

  async decide(id: string, facultyId: string, input: DecisionInput) {
    assertId(id);
    const application = await applicationRepository.decide(id, {...input, reviewedBy: facultyId});
    if (!application) {
      if (!(await applicationRepository.findById(id))) throw notFound();
      throw new ApiError(409, ErrorCodes.APPLICATION_NOT_PENDING, 'This application has already been decided');
    }

    try {
      await sendLetter(application);
    } catch (error) {
      logger.error({err: error, applicationId: id}, 'Failed to send decision letter');
    }
    return application;
  },

  async resendLetter(id: string) {
    const application = await this.getById(id);
    if (application.status === 'pending') {
      throw new ApiError(409, ErrorCodes.APPLICATION_NOT_PENDING, 'This application has not been decided yet');
    }
    // Resending is allowed even after a successful send, e.g. to replace an email with an outdated link.
    try {
      await sendLetter(application);
    } catch (error) {
      logger.error({err: error, applicationId: id}, 'Failed to resend decision letter');
      throw new ApiError(502, ErrorCodes.INTERNAL_ERROR, 'Could not send the letter, try again');
    }
    return application;
  },

  async getFile(auth: JwtPayload, applicationId: string, fileId: string) {
    assertId(applicationId);
    assertId(fileId);

    const application = await applicationRepository.findById(applicationId);
    const canSee =
      application && (auth.type === 'admin' || application.student.toString() === auth.userId);
    const entry = canSee ? application.documents.find(d => d.file.toString() === fileId) : undefined;
    if (!entry) throw notFound();

    const file = await applicationFileRepository.findById(fileId);
    if (!file) throw notFound();

    return {data: file.data, mimeType: file.mimeType, originalName: entry.originalName};
  }
};
