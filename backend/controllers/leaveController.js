const Employee = require('../models/Employee');
const Leave = require('../models/Leave');
require('../models/User');
const WorkspaceSettings = require('../models/WorkspaceSettings');
const { handleServerError, sendError, sendSuccess } = require('../utils/http');

const DAY_MS = 24 * 60 * 60 * 1000;
const leaveTypes = ['sick', 'casual', 'paid'];
const reservedStatuses = ['pending', 'approved'];
const legacyTypeNames = {
  'annual leave': 'paid',
  'paid leave': 'paid',
  'sick leave': 'sick',
  'personal leave': 'casual',
  'casual leave': 'casual',
};

function parseCalendarDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function anniversaryDate(year, anchor) {
  const month = anchor.getUTCMonth();
  const day = anchor.getUTCDate();
  const lastDayOfMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month, Math.min(day, lastDayOfMonth)));
}

function getAnniversaryWindow(date, anchor) {
  let start = anniversaryDate(date.getUTCFullYear(), anchor);
  if (start > date) start = anniversaryDate(date.getUTCFullYear() - 1, anchor);
  return {
    start,
    endExclusive: anniversaryDate(start.getUTCFullYear() + 1, anchor),
  };
}

function inclusiveDays(start, end) {
  return Math.floor((end.getTime() - start.getTime()) / DAY_MS) + 1;
}

function normalizedLeaveType(value) {
  const type = String(value || '').trim().toLowerCase().replace(/[_-]+/g, ' ');
  if (leaveTypes.includes(type)) return type;
  return legacyTypeNames[type] || '';
}

function getLeaveDates(leave) {
  const start = parseCalendarDate(leave.startDate);
  const end = parseCalendarDate(leave.endDate);
  return start && end && start <= end ? { start, end } : null;
}

function quotaIsConfigured(quotas) {
  return leaveTypes.every((type) => Number.isInteger(quotas?.[type]) && quotas[type] >= 0);
}

function reservedDaysForPeriod(leaves, type, periodStart, periodEndExclusive) {
  return leaves.reduce((total, leave) => {
    if (leave.leaveType !== type || !reservedStatuses.includes(leave.status)) return total;
    const dates = getLeaveDates(leave);
    if (!dates) return total;
    const start = dates.start > periodStart ? dates.start : periodStart;
    const end = dates.end < new Date(periodEndExclusive.getTime() - DAY_MS)
      ? dates.end
      : new Date(periodEndExclusive.getTime() - DAY_MS);
    return start <= end ? total + inclusiveDays(start, end) : total;
  }, 0);
}

async function findEmployeeForUser(userId) {
  return Employee.findOne({ User: userId }).populate('User', 'joinDate createdAt name email');
}

async function populateLeaveEmployee(query) {
  return query.populate({
    path: 'employeeId',
    select: 'firstName lastName designation User',
    populate: { path: 'User', select: 'name email' },
  });
}

async function applyForLeave(req, res) {
  const leaveType = normalizedLeaveType(req.body.leaveType || req.body.leave_type);
  const startDate = parseCalendarDate(req.body.startDate || req.body.start_date);
  const endDate = parseCalendarDate(req.body.endDate || req.body.end_date);
  const reason = typeof req.body.reason === 'string' ? req.body.reason.trim() : '';

  if (!leaveType) return sendError(res, 400, 'Choose sick, casual, or paid leave');
  if (!startDate || !endDate || startDate > endDate) {
    return sendError(res, 400, 'Enter a valid start and end date');
  }
  if (reason.length > 1000) return sendError(res, 400, 'The note must be 1000 characters or fewer');

  try {
    const employee = await findEmployeeForUser(req.userId);
    if (!employee) return sendError(res, 404, 'Employee profile not found');

    const employeeIds = [employee._id, req.userId];
    const overlaps = await Leave.exists({
      employeeId: { $in: employeeIds },
      status: { $in: reservedStatuses },
      startDate: { $lte: endDate },
      endDate: { $gte: startDate },
    });
    if (overlaps) {
      return sendError(res, 409, 'These dates overlap an existing pending or approved leave request');
    }

    const settings = await WorkspaceSettings.findById('workspace').lean();
    const quotas = settings?.leaveQuotas;
    if (quotaIsConfigured(quotas)) {
      const anchor = parseCalendarDate(employee.User?.joinDate || employee.User?.createdAt || employee.createdAt);
      if (!anchor) return sendError(res, 400, 'The employee anniversary date is unavailable');

      const existingLeaves = await Leave.find({
        employeeId: { $in: employeeIds },
        status: { $in: reservedStatuses },
        leaveType,
        startDate: { $lte: endDate },
        endDate: { $gte: startDate },
      }).lean();

      let segmentStart = startDate;
      while (segmentStart <= endDate) {
        const period = getAnniversaryWindow(segmentStart, anchor);
        const segmentEnd = endDate < new Date(period.endExclusive.getTime() - DAY_MS)
          ? endDate
          : new Date(period.endExclusive.getTime() - DAY_MS);
        const usedDays = reservedDaysForPeriod(existingLeaves, leaveType, period.start, period.endExclusive);
        const requestedDays = inclusiveDays(segmentStart, segmentEnd);
        const allowance = quotas[leaveType];

        if (usedDays + requestedDays > allowance) {
          const remaining = Math.max(0, allowance - usedDays);
          return sendError(res, 400, `Only ${remaining} ${leaveType} leave day(s) remain in this anniversary year`);
        }

        segmentStart = new Date(segmentEnd.getTime() + DAY_MS);
      }
    }

    const leave = new Leave({
      employeeId: employee._id,
      leaveType,
      startDate,
      endDate,
      reason,
    });
    await leave.save();

    return sendSuccess(res, {
      statusCode: 201,
      data: leave,
    });
  } catch (error) {
    return handleServerError(res, error);
  }
}

async function getAllLeaves(req, res) {
  try {
    const leaves = await populateLeaveEmployee(Leave.find().sort({ createdAt: -1 }));
    return sendSuccess(res, { data: leaves });
  } catch (error) {
    return handleServerError(res, error);
  }
}

async function getEmployeeLeaves(req, res) {
  try {
    let employee;
    if (req.params.id) {
      employee = await Employee.findById(req.params.id);
      if (!employee) return sendError(res, 404, 'Employee profile not found');
    } else {
      employee = await findEmployeeForUser(req.userId);
      if (!employee) return sendError(res, 404, 'Employee profile not found');
    }

    const leaves = await populateLeaveEmployee(Leave.find({
      employeeId: { $in: [employee._id, employee.User] },
    }).sort({ createdAt: -1 }));
    return sendSuccess(res, { data: leaves });
  } catch (error) {
    return handleServerError(res, error);
  }
}

async function getLeaveBalance(req, res) {
  try {
    const employee = await findEmployeeForUser(req.userId);
    if (!employee) return sendError(res, 404, 'Employee profile not found');

    const settings = await WorkspaceSettings.findById('workspace').lean();
    const quotas = settings?.leaveQuotas || { sick: null, casual: null, paid: null };
    const anchor = parseCalendarDate(employee.User?.joinDate || employee.User?.createdAt || employee.createdAt);
    const now = parseCalendarDate(new Date());
    if (!anchor || !now) return sendError(res, 400, 'The employee anniversary date is unavailable');

    const period = getAnniversaryWindow(now, anchor);
    const leaves = await Leave.find({
      employeeId: { $in: [employee._id, employee.User?._id] },
      status: { $in: reservedStatuses },
      startDate: { $lt: period.endExclusive },
      endDate: { $gte: period.start },
    }).lean();
    const used = {};
    const remaining = {};
    for (const type of leaveTypes) {
      used[type] = reservedDaysForPeriod(leaves, type, period.start, period.endExclusive);
      remaining[type] = Number.isInteger(quotas[type]) ? Math.max(0, quotas[type] - used[type]) : null;
    }

    return sendSuccess(res, {
      data: {
        active: quotaIsConfigured(quotas),
        periodStart: period.start,
        periodEnd: new Date(period.endExclusive.getTime() - DAY_MS),
        quotas,
        used,
        remaining,
      },
    });
  } catch (error) {
    return handleServerError(res, error);
  }
}

async function updateLeaveStatus(req, res) {
  const status = String(req.body.status || '').trim().toLowerCase();
  if (!['pending', 'approved', 'rejected'].includes(status)) {
    return sendError(res, 400, 'Choose pending, approved, or rejected');
  }

  try {
    const leave = await Leave.findById(req.params.id);
    if (!leave) return sendError(res, 404, 'Leave record not found');

    leave.status = status;
    await leave.save();
    return sendSuccess(res, { data: leave });
  } catch (error) {
    return handleServerError(res, error);
  }
}

module.exports = {
  applyForLeave,
  getAllLeaves,
  getEmployeeLeaves,
  getLeaveBalance,
  updateLeaveStatus,
};
