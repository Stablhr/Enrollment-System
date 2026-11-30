import mongoose from 'mongoose';
import {applicationRepository} from '../repositories/application.repository';
import {applicationFileRepository} from '../repositories/applicationFile.repository';
import {userRepository} from '../repositories/user.repository';
import {ApiError} from '../utils/error';
import {ErrorCodes} from '../constants/errorCodes';
import {DOCUMENT_KINDS, DocumentKind} from '../constants/enrollment';
import {CreateApplicationInput} from '../dtos/application.dto';
import {JwtPayload} from '../middleware/auth';

export type UploadedDocuments = Partial<Record<DocumentKind, Express.Multer.File[]>>;

function notFound() {
  return new ApiError(404, ErrorCodes.APPLICATION_NOT_FOUND, 'Application not found');
}

function assertId(id: string) {
  if (!mongoose.isValidObjectId(id)) throw notFound();
}

export const applicationService = {
  async create(studentId: string, input: CreateApplicationInput, uploaded: UploadedDocuments) {
    const docs = DOCUMENT_KINDS.map(kind => ({kind, file: uploaded[kind]?.[0]}));
    if (docs.some(d => !d.file)) {
      throw new ApiError(400, ErrorCodes.VALIDATION_ERROR, 'All four documents are required');
    }

    if (await applicationRepository.findActiveByStudent(studentId)) {
      throw new ApiError(409, ErrorCodes.APPLICATION_EXISTS, 'You already have an active application');
    }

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
