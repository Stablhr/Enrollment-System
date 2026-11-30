import mongoose, {Schema, Types} from 'mongoose';

export interface ApplicationFileDocument extends mongoose.Document {
  owner: Types.ObjectId;
  data: Buffer;
  mimeType: string;
  size: number;
}

const ApplicationFileSchema = new Schema<ApplicationFileDocument>(
  {
    owner: {type: Schema.Types.ObjectId, ref: 'User', required: true},
    data: {type: Buffer, required: true},
    mimeType: {type: String, required: true},
    size: {type: Number, required: true}
  },
  {timestamps: true}
);

export const ApplicationFileModel = mongoose.model<ApplicationFileDocument>(
  'ApplicationFile',
  ApplicationFileSchema,
  'application_files'
);
