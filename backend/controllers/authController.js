const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const Attendance = require('../models/Attendance');
const Department = require('../models/Department');
const Employee = require('../models/Employee');
const Leave = require('../models/Leave');
const Payroll = require('../models/Payroll');
const User = require('../models/User');
const { generateToken } = require('../utils/generateToken');
const { createHttpError, handleServerError, sendError, sendSuccess } = require('../utils/http');
const { deleteProfilePhoto, uploadProfilePhoto } = require('../services/cloudinary');
const {
  createManagedUser,
  findUserByIdentifier,
  getIsActiveFromStatus,
  sanitizeUser,
  updateManagedUser,
} = require('../utils/userAccounts');

function buildAuthPayload(user) {
  return {
    userId: user._id,
    role: user.role,
  };
}

function getManagedAccountInput(body) {
  const { loginId, email, password, name, designation, profileRole, status, joinDate } = body;

  return {
    loginId,
    email,
    password,
    name,
    designation,
    profileRole,
    isActive: getIsActiveFromStatus(status, undefined),
    joinDate,
  };
}

async function postLogin(req, res) {
  const identifier = req.body.identifier || req.body.loginId || req.body.email;
  const { password } = req.body;

  if (!identifier || !password) {
    return sendError(res, 400, 'identifier and password are required');
  }

  try {
    const user = await findUserByIdentifier(identifier);

    if (!user) {
      return sendError(res, 404, 'user not found');
    }

    if (!user.isActive) {
      return sendError(res, 403, 'account is inactive');
    }

    const passwordMatches = await bcrypt.compare(password, user.password);

    if (!passwordMatches) {
      return sendError(res, 400, 'invalid credentials');
    }

    const token = generateToken(buildAuthPayload(user));

    return sendSuccess(res, {
      data: sanitizeUser(user),
      extra: { token },
    });
  } catch (error) {
    return handleServerError(res, error);
  }
}

async function createHRAccount(req, res) {
  try {
    const user = await createManagedUser({
      ...getManagedAccountInput(req.body),
      role: 'hr',
      createdBy: req.userId,
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: 'HR account created successfully',
      data: sanitizeUser(user),
    });
  } catch (error) {
    return handleServerError(res, error);
  }
}

async function createEmployeeAccount(req, res) {
  const { department, salary } = req.body;
  const nameParts = String(req.body.name || '').trim().split(/\s+/).filter(Boolean);
  const firstName = String(req.body.firstName || nameParts[0] || '').trim();
  const lastName = String(req.body.lastName || nameParts.slice(1).join(' ')).trim();
  const designation = String(req.body.designation || '').trim();

  if (!firstName || !designation) {
    return sendError(res, 400, 'name and designation are required');
  }

  try {
    if (department && !mongoose.isValidObjectId(department)) {
      return sendError(res, 400, 'invalid department');
    }

    if (department && !await Department.exists({ _id: department })) {
      return sendError(res, 404, 'department not found');
    }

    const employeeSalary = req.role === 'admin' && salary !== undefined && salary !== ''
      ? Number(salary)
      : undefined;

    if (employeeSalary !== undefined && !Number.isFinite(employeeSalary)) {
      return sendError(res, 400, 'salary must be a valid number');
    }

    const user = await createManagedUser({
      ...getManagedAccountInput(req.body),
      name: String(req.body.name || [firstName, lastName].filter(Boolean).join(' ')).trim(),
      designation,
      role: 'employee',
      createdBy: req.userId,
    });

    try {
      const employee = new Employee({
        User: user._id,
        firstName,
        lastName: lastName || undefined,
        Department: department || undefined,
        designation,
        salary: employeeSalary,
      });

      await employee.save();
    } catch (error) {
      await User.deleteOne({ _id: user._id });
      throw error;
    }

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Employee account created successfully',
      data: sanitizeUser(user),
    });
  } catch (error) {
    return handleServerError(res, error);
  }
}

async function updateEmployeeAccount(req, res) {
  const { department, salary, status } = req.body;
  const nameParts = String(req.body.name || '').trim().split(/\s+/).filter(Boolean);
  const firstName = String(req.body.firstName || nameParts[0] || '').trim();
  const lastName = String(req.body.lastName || nameParts.slice(1).join(' ')).trim();
  const name = String(req.body.name || [firstName, lastName].filter(Boolean).join(' ')).trim();
  const designation = String(req.body.designation || '').trim();

  if (!mongoose.isValidObjectId(req.params.id)) {
    return sendError(res, 400, 'Invalid employee account ID');
  }

  if (!req.body.loginId?.trim() || !name || !designation) {
    return sendError(res, 400, 'Employee ID, name, and designation are required');
  }

  if (status !== undefined && !['Active', 'Inactive'].includes(status)) {
    return sendError(res, 400, 'Status must be Active or Inactive');
  }

  if (department && !mongoose.isValidObjectId(department)) {
    return sendError(res, 400, 'Invalid department');
  }

  const employeeSalary = salary === undefined || salary === '' ? undefined : Number(salary);
  if (employeeSalary !== undefined && (!Number.isFinite(employeeSalary) || employeeSalary < 0)) {
    return sendError(res, 400, 'Salary must be a non-negative number');
  }

  const session = await mongoose.startSession();
  let updatedUser;

  try {
    await session.withTransaction(async () => {
      const user = await User.findById(req.params.id).session(session);
      if (!user || user.role !== 'employee') {
        throw createHttpError('Employee account not found', 404);
      }

      if (department && !await Department.exists({ _id: department }).session(session)) {
        throw createHttpError('Department not found', 404);
      }

      updatedUser = await updateManagedUser(
        user,
        { ...getManagedAccountInput(req.body), name },
        { session }
      );

      let employee = await Employee.findOne({ User: user._id }).session(session);
      if (!employee) {
        employee = new Employee({ User: user._id });
      }

      employee.firstName = firstName;
      employee.lastName = lastName || undefined;
      employee.Department = department || undefined;
      employee.designation = designation;
      if (salary !== undefined) employee.salary = employeeSalary;
      await employee.save({ session });
    });

    return sendSuccess(res, {
      message: 'Employee updated successfully',
      data: sanitizeUser(updatedUser),
    });
  } catch (error) {
    return handleServerError(res, error);
  } finally {
    await session.endSession();
  }
}

async function deleteEmployeeAccount(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return sendError(res, 400, 'Invalid employee account ID');
  }

  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const user = await User.findById(req.params.id).session(session);
      if (!user || user.role !== 'employee') {
        throw createHttpError('Employee account not found', 404);
      }

      const employeeProfiles = await Employee.find({ User: user._id })
        .select('_id')
        .session(session);
      const employeeIds = employeeProfiles.map((employee) => employee._id);

      await Attendance.deleteMany({ employeeId: user._id }, { session });
      if (employeeIds.length) {
        await Leave.deleteMany({ employeeId: { $in: employeeIds } }, { session });
        await Payroll.deleteMany({ employeeId: { $in: employeeIds } }, { session });
        await Department.updateMany(
          { head: { $in: employeeIds } },
          { $unset: { head: 1 } },
          { session }
        );
        await Employee.deleteMany({ _id: { $in: employeeIds } }, { session });
      }
      await User.deleteOne({ _id: user._id }, { session });
    });

    return sendSuccess(res, {
      message: 'Employee and related records deleted successfully',
    });
  } catch (error) {
    return handleServerError(res, error);
  } finally {
    await session.endSession();
  }
}

async function saveProfilePhoto(user, file) {
  const uploadedPhoto = await uploadProfilePhoto(file.buffer);
  const previousPhotoPublicId = user.photoPublicId;

  user.photoUrl = uploadedPhoto.photoUrl;
  user.photoPublicId = uploadedPhoto.photoPublicId;

  try {
    await user.save();
  } catch (error) {
    try {
      await deleteProfilePhoto(uploadedPhoto.photoPublicId);
    } catch (cleanupError) {
      console.error(`Cloudinary cleanup failed after profile photo save error (${cleanupError.name || 'Error'})`);
    }
    throw error;
  }

  if (previousPhotoPublicId && previousPhotoPublicId !== uploadedPhoto.photoPublicId) {
    try {
      await deleteProfilePhoto(previousPhotoPublicId);
      return false;
    } catch (error) {
      console.error(`Cloudinary could not remove a previous profile photo (${error.name || 'Error'})`);
      return true;
    }
  }

  return false;
}

async function updateMyProfilePhoto(req, res) {
  if (!req.file) {
    return sendError(res, 400, 'Choose a profile photo to upload');
  }

  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return sendError(res, 404, 'User account not found');
    }

    const cleanupWarning = await saveProfilePhoto(user, req.file);
    return sendSuccess(res, {
      data: sanitizeUser(user),
      message: cleanupWarning
        ? 'Profile photo updated, but the previous Cloudinary image could not be removed'
        : 'Profile photo updated successfully',
    });
  } catch (error) {
    return handleServerError(res, error);
  }
}

async function updateEmployeeProfilePhoto(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return sendError(res, 400, 'Invalid employee account ID');
  }

  if (!req.file) {
    return sendError(res, 400, 'Choose a profile photo to upload');
  }

  try {
    const user = await User.findById(req.params.id);
    if (!user || user.role !== 'employee') {
      return sendError(res, 404, 'Employee account not found');
    }

    const cleanupWarning = await saveProfilePhoto(user, req.file);
    return sendSuccess(res, {
      data: sanitizeUser(user),
      message: cleanupWarning
        ? 'Profile photo updated, but the previous Cloudinary image could not be removed'
        : 'Employee photo updated successfully',
    });
  } catch (error) {
    return handleServerError(res, error);
  }
}

function postRegister(req, res) {
  return sendError(
    res,
    403,
    'Public registration is disabled. Admin creates HR accounts and HR/Admin create employee accounts.'
  );
}

async function getHRAccounts(req, res) {
  try {
    const users = await User.find({ role: { $in: ['admin', 'hr'] } }).sort({ createdAt: 1 });

    return sendSuccess(res, {
      data: users.map((user) => sanitizeUser(user)),
    });
  } catch (error) {
    return handleServerError(res, error);
  }
}

async function getEmployeeAccounts(req, res) {
  try {
    const users = await User.find({ role: 'employee' }).sort({ createdAt: -1 });

    return sendSuccess(res, {
      data: users.map((user) => sanitizeUser(user)),
    });
  } catch (error) {
    return handleServerError(res, error);
  }
}

async function updateManagedAccount(req, res) {
  try {
    const user = await User.findById(req.params.id);

    if (!user || !['admin', 'hr'].includes(user.role)) {
      return sendError(res, 404, 'Profile not found');
    }

    const updatedUser = await updateManagedUser(user, getManagedAccountInput(req.body));

    return sendSuccess(res, {
      message: 'Profile updated successfully',
      data: sanitizeUser(updatedUser),
    });
  } catch (error) {
    return handleServerError(res, error);
  }
}

async function deleteManagedAccount(req, res) {
  try {
    const user = await User.findById(req.params.id);

    if (!user || !['admin', 'hr'].includes(user.role)) {
      return sendError(res, 404, 'Profile not found');
    }

    if (String(user._id) === String(req.userId)) {
      return sendError(res, 400, 'You cannot delete your current account');
    }

    if (user.role === 'admin') {
      const adminCount = await User.countDocuments({ role: 'admin' });

      if (adminCount <= 1) {
        return sendError(res, 400, 'You cannot delete the last admin account');
      }
    }

    await User.findByIdAndDelete(req.params.id);

    return sendSuccess(res, {
      message: 'Profile deleted successfully',
    });
  } catch (error) {
    return handleServerError(res, error);
  }
}

module.exports = {
  postLogin,
  postRegister,
  createHRAccount,
  createEmployeeAccount,
  updateEmployeeAccount,
  deleteEmployeeAccount,
  updateMyProfilePhoto,
  updateEmployeeProfilePhoto,
  getHRAccounts,
  getEmployeeAccounts,
  updateManagedAccount,
  deleteManagedAccount,
};
