const mongoose = require('mongoose');

const workspaceSettingsSchema = new mongoose.Schema({
  _id: {
    type: String,
    default: 'workspace',
  },
  workspaceName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100,
    default: 'Northstar Studio',
  },
  contactEmail: {
    type: String,
    trim: true,
    lowercase: true,
    default: '',
  },
  workHours: {
    start: { type: String, default: '09:00' },
    end: { type: String, default: '17:00' },
  },
  leaveQuotas: {
    sick: { type: Number, min: 0, default: null },
    casual: { type: Number, min: 0, default: null },
    paid: { type: Number, min: 0, default: null },
  },
  leavePeriod: {
    type: String,
    enum: ['anniversary'],
    default: 'anniversary',
  },
  leaveDayCount: {
    type: String,
    enum: ['calendar'],
    default: 'calendar',
  },
  reservePending: {
    type: Boolean,
    default: true,
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
}, { timestamps: true });

module.exports = mongoose.model('WorkspaceSettings', workspaceSettingsSchema);
