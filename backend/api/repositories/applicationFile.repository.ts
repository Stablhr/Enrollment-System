import {Types} from 'mongoose';
import {ApplicationFileModel} from '../models/ApplicationFile.model';

export type NewApplicationFile = {
  owner: string;
  data: Buffer;
  mimeType: string;
  size: number;
};

export const applicationFileRepository = {
  createMany: (files: NewApplicationFile[]) =>
    ApplicationFileModel.insertMany(
      files.map(f => ({...f, owner: new Types.ObjectId(f.owner)}))
    ),

  findById: (id: string) => ApplicationFileModel.findById(id).exec(),

  deleteMany: (ids: (string | Types.ObjectId)[]) =>
    ApplicationFileModel.deleteMany({_id: {$in: ids}}).exec()
};
