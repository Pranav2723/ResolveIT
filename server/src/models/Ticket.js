import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';

const commentSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    body: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 3000,
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

// ticketId is generated using a random UUID at document creation.
// A unique database index enforces ticket ID uniqueness.
// Duplicate-key (E11000) errors must be handled at the API layer.
const ticketSchema = new mongoose.Schema(
  {
    ticketId: {
      type: String,
      required: true,
      immutable: true,
      default: () => `RIT-${randomUUID().toUpperCase()}`,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 120,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 5000,
    },
    category: {
      type: String,
      required: true,
      enum: ['Hardware', 'Software', 'Network', 'Account Access', 'Other'],
    },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Critical'],
      default: 'Medium',
    },
    status: {
      type: String,
      enum: ['Open', 'In Progress', 'Resolved', 'Closed'],
      default: 'Open',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      immutable: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    comments: {
      type: [commentSchema],
      default: [],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

// Enforces uniqueness of public ticket identifiers.
ticketSchema.index({ ticketId: 1 }, { unique: true });

// Supports querying tickets by creator, ordered newest first.
ticketSchema.index({ createdBy: 1, createdAt: -1 });

// Supports ticket queue filtering and ordering by
// status, priority and creation date.
ticketSchema.index({ status: 1, priority: 1, createdAt: -1 });

export const Ticket = mongoose.model('Ticket', ticketSchema);

