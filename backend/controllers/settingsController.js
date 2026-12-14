const WorkspaceSettings = require('../models/WorkspaceSettings');
const { handleServerError, sendError, sendSuccess } = require('../utils/http');

const SETTINGS_ID = 'workspace';
const leaveTypes = ['sick', 'casual', 'paid'];

function isTime(value) {
  return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

async function getWorkspaceSettings(req, res) {
  try {
    const settings = await WorkspaceSettings.findById(SETTINGS_ID).lean()
      || new WorkspaceSettings({ _id: SETTINGS_ID }).toObject();

    return sendSuccess(res, { data: settings });
  } catch (error) {
    return handleServerError(res, error);
  }
}

async function updateWorkspaceSettings(req, res) {
  const { workspaceName, contactEmail, workHours, leaveQuotas } = req.body;

  if (typeof workspaceName !== 'string' || !workspaceName.trim()) {
    return sendError(res, 400, 'Workspace name is required');
  }

  const normalizedEmail = typeof contactEmail === 'string' ? contactEmail.trim().toLowerCase() : '';
  if (normalizedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return sendError(res, 400, 'Enter a valid contact email address');
  }

  if (!isTime(workHours?.start) || !isTime(workHours?.end) || workHours.start >= workHours.end) {
    return sendError(res, 400, 'Enter valid work hours with an end time after the start time');
  }

  const normalizedQuotas = {};
  for (const leaveType of leaveTypes) {
    const value = leaveQuotas?.[leaveType];
    if (value === '' || value === null || typeof value === 'undefined') {
      normalizedQuotas[leaveType] = null;
      continue;
    }

    const days = Number(value);
    if (!Number.isInteger(days) || days < 0 || days > 365) {
      return sendError(res, 400, `The ${leaveType} leave allowance must be a whole number from 0 to 365`);
    }
    normalizedQuotas[leaveType] = days;
  }

  try {
    const settings = await WorkspaceSettings.findByIdAndUpdate(
      SETTINGS_ID,
      {
        $set: {
          workspaceName: workspaceName.trim(),
          contactEmail: normalizedEmail,
          workHours: { start: workHours.start, end: workHours.end },
          leaveQuotas: normalizedQuotas,
          leavePeriod: 'anniversary',
          leaveDayCount: 'calendar',
          reservePending: true,
          updatedBy: req.userId,
        },
      },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );

    return sendSuccess(res, {
      data: settings,
      message: 'Workspace settings saved',
    });
  } catch (error) {
    return handleServerError(res, error);
  }
}

module.exports = {
  getWorkspaceSettings,
  updateWorkspaceSettings,
};
