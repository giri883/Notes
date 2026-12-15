import mongoose, { type Document, type Model, Schema } from 'mongoose';

export interface INote extends Document {
  _id: mongoose.Types.ObjectId;
  title: string;
  content: string;
  user: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const noteSchema = new Schema<INote>(
  {
    title: {
      type: String,
      required: [true, 'Note title is required'],
      trim: true,
      minlength: [1, 'Note title cannot be empty'],
      maxlength: [160, 'Note title cannot exceed 160 characters'],
    },
    content: {
      type: String,
      required: [true, 'Note content is required'],
      trim: true,
      minlength: [1, 'Note content cannot be empty'],
      maxlength: [20000, 'Note content cannot exceed 20,000 characters'],
    },
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      index: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

// Compound index for fast per-user listing sorted by latest updatedAt
noteSchema.index({ user: 1, updatedAt: -1 });

export const Note: Model<INote> =
  (mongoose.models.Note as Model<INote>) || mongoose.model<INote>('Note', noteSchema);
