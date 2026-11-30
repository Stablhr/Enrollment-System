import {FilterQuery, Types} from 'mongoose';
import {
  ApplicationDocument,
  ApplicationModel
} from '../models/Application.model';
import {
  ApplicationStatus,
  PROGRAMS,
  Program,
  STATUSES
} from '../constants/enrollment';

export type ApplicationListFilter = {
  status?: ApplicationStatus;
  program?: Program;
  search?: string;
};

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function toQuery(filter: ApplicationListFilter): FilterQuery<ApplicationDocument> {
  const query: FilterQuery<ApplicationDocument> = {};
  if (filter.status) query.status = filter.status;
  if (filter.program) query.program = filter.program;
  if (filter.search) {
    const pattern = new RegExp(escapeRegex(filter.search), 'i');
    query.$or = [{firstName: pattern}, {lastName: pattern}, {email: pattern}];
  }
  return query;
}

async function countBy<K extends string>(
  field: 'status' | 'program',
  keys: readonly K[]
): Promise<Record<K, number>> {
  const rows = await ApplicationModel.aggregate<{_id: K; count: number}>([
    {$group: {_id: `$${field}`, count: {$sum: 1}}}
  ]).exec();
  const result = Object.fromEntries(keys.map(k => [k, 0])) as Record<K, number>;
  for (const row of rows) {
    if (row._id in result) result[row._id] = row.count;
  }
  return result;
}

export const applicationRepository = {
  create: (data: Partial<ApplicationDocument>) => ApplicationModel.create(data),

  findById: (id: string) => ApplicationModel.findById(id).exec(),

  findActiveByStudent: (studentId: string) =>
    ApplicationModel.findOne({
      student: new Types.ObjectId(studentId),
      status: {$in: ['pending', 'qualified']}
    }).exec(),

  listByStudent: (studentId: string) =>
    ApplicationModel.find({student: new Types.ObjectId(studentId)})
      .sort({createdAt: -1})
      .select('-__v')
      .exec(),

  list: (filter: ApplicationListFilter, skip: number, limit: number) =>
    ApplicationModel.find(toQuery(filter))
      .sort({createdAt: -1})
      .skip(skip)
      .limit(limit)
      .select('-__v -documents')
      .lean()
      .exec(),

  count: (filter: ApplicationListFilter) =>
    ApplicationModel.countDocuments(toQuery(filter)).exec(),

  countByStatus: () => countBy<ApplicationStatus>('status', STATUSES),

  countByProgram: () => countBy<Program>('program', PROGRAMS),

  decide: (
    id: string,
    data: {status: ApplicationStatus; remarks?: string; reviewedBy: string}
  ) =>
    ApplicationModel.findOneAndUpdate(
      {_id: id, status: 'pending'},
      {
        status: data.status,
        remarks: data.remarks,
        reviewedBy: new Types.ObjectId(data.reviewedBy),
        reviewedAt: new Date()
      },
      {new: true}
    ).exec(),

  setLetterSent: (id: string, sent: boolean) =>
    ApplicationModel.updateOne({_id: id}, {letterSent: sent}).exec(),

  deletePendingByStudent: (id: string, studentId: string) =>
    ApplicationModel.findOneAndDelete({
      _id: id,
      student: new Types.ObjectId(studentId),
      status: 'pending'
    }).exec()
};
