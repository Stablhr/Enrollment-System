import mongoose, {Schema, Types} from 'mongoose';
import {
  ApplicationStatus,
  CONTACT_NUMBER_PATTERN,
  DOCUMENT_KINDS,
  DocumentKind,
  PROGRAMS,
  Program,
  STATUSES
} from '../constants/enrollment';

export interface ApplicationDocumentEntry {
  kind: DocumentKind;
  file: Types.ObjectId;
  originalName: string;
  mimeType: string;
  size: number;
}

export interface ApplicationDocument extends mongoose.Document {
  student: Types.ObjectId;
  email: string;
  program: Program;
  firstName: string;
  middleName?: string;
  lastName: string;
  birthDate: Date;
  sex: 'male' | 'female';
  address: string;
  contactNumber: string;
  previousSchool: string;
  yearGraduated: number;
  generalAverage: number;
  documents: ApplicationDocumentEntry[];
  status: ApplicationStatus;
  remarks?: string;
  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  letterSent: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const DocumentEntrySchema = new Schema<ApplicationDocumentEntry>(
  {
    kind: {type: String, enum: DOCUMENT_KINDS, required: true},
    file: {type: Schema.Types.ObjectId, ref: 'ApplicationFile', required: true},
    originalName: {type: String, required: true},
    mimeType: {type: String, required: true},
    size: {type: Number, required: true}
  },
  {_id: false}
);

const ApplicationSchema = new Schema<ApplicationDocument>(
  {
    student: {type: Schema.Types.ObjectId, ref: 'User', required: true},
    email: {type: String, required: true, lowercase: true, trim: true},
    program: {type: String, enum: PROGRAMS, required: true},
    firstName: {type: String, required: true, trim: true},
    middleName: {type: String, trim: true},
    lastName: {type: String, required: true, trim: true},
    birthDate: {type: Date, required: true},
    sex: {type: String, enum: ['male', 'female'], required: true},
    address: {type: String, required: true, trim: true},
    contactNumber: {type: String, required: true, match: CONTACT_NUMBER_PATTERN},
    previousSchool: {type: String, required: true, trim: true},
    yearGraduated: {type: Number, required: true},
    generalAverage: {type: Number, required: true, min: 75, max: 100},
    documents: {type: [DocumentEntrySchema], default: []},
    status: {type: String, enum: STATUSES, default: 'pending'},
    remarks: {type: String, trim: true},
    reviewedBy: {type: Schema.Types.ObjectId, ref: 'Admin'},
    reviewedAt: {type: Date},
    letterSent: {type: Boolean, default: false}
  },
  {timestamps: true}
);

ApplicationSchema.index({student: 1, createdAt: -1});
ApplicationSchema.index({status: 1});
// Closes the race where two simultaneous submits both pass the service's "already active?" check.
ApplicationSchema.index({student: 1}, {unique: true, partialFilterExpression: {status: 'pending'}});

export const ApplicationModel = mongoose.model<ApplicationDocument>(
  'Application',
  ApplicationSchema,
  'applications'
);
