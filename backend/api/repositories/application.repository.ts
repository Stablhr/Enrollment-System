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

export type StatusCounts = Record<ApplicationStatus, number>;

const zeroStatusCounts = (): StatusCounts =>
  Object.fromEntries(STATUSES.map(s => [s, 0])) as StatusCounts;

/** One query for the dashboard: every program, each with a count per status (zero-filled). */
async function countByProgramAndStatus(): Promise<Record<Program, StatusCounts>> {
  const rows = await ApplicationModel.aggregate<{_id: {program: Program; status: ApplicationStatus}; count: number}>([
    {$group: {_id: {program: '$program', status: '$status'}, count: {$sum: 1}}}
  ]).exec();
  const result = Object.fromEntries(PROGRAMS.map(p => [p, zeroStatusCounts()])) as Record<Program, StatusCounts>;
  for (const {_id, count} of rows) {
    if (result[_id.program] && _id.status in result[_id.program]) result[_id.program][_id.status] = count;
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

  countByProgramAndStatus,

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
