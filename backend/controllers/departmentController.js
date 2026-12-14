const Department = require('../models/Department');
const Employee = require('../models/Employee');
const User = require('../models/User');
const { handleServerError, sendError, sendSuccess } = require('../utils/http');

async function addDepartmentMembers(departments) {
  if (!departments.length) return [];

  const departmentIds = departments.map((department) => department._id);
  const profiles = await Employee.find({ Department: { $in: departmentIds } })
    .sort({ firstName: 1, lastName: 1 })
    .populate({ path: 'User', model: User, select: 'name email loginId isActive photoUrl' })
    .lean();
  const membersByDepartment = new Map();

  profiles.forEach((profile) => {
    const departmentId = String(profile.Department);
    const members = membersByDepartment.get(departmentId) || [];
    const account = profile.User;
    members.push({
      id: String(profile._id),
      name: account?.name || [profile.firstName, profile.lastName].filter(Boolean).join(' ') || 'Team member',
      email: account?.email || '',
      loginId: account?.loginId || '',
      photoUrl: account?.photoUrl || '',
      designation: profile.designation,
      isActive: account?.isActive !== false,
    });
    membersByDepartment.set(departmentId, members);
  });

  return departments.map((department) => {
    const members = membersByDepartment.get(String(department._id)) || [];
    const teamLead = members.find((member) => /team lead/i.test(member.designation || ''));
    return {
      ...department,
      members,
      employee_count: members.length,
      manager: teamLead?.name || null,
    };
  });
}

async function createDepartment(req, res) {
  const { name, description } = req.body;

  try {
    const existingDepartment = await Department.findOne({ name });

    if (existingDepartment) {
      return sendError(res, 400, 'department already exists');
    }

    const department = new Department({
      name,
      description,
    });

    await department.save();

    return sendSuccess(res, {
      statusCode: 201,
      data: department,
    });
  } catch (error) {
    return handleServerError(res, error);
  }
}

async function getAllDepartments(req, res) {
  try {
    const departments = await addDepartmentMembers(await Department.find().sort({ name: 1 }).lean());

    return sendSuccess(res, {
      data: departments,
    });
  } catch (error) {
    return handleServerError(res, error);
  }
}

async function getDepartmentById(req, res) {
  try {
    const department = await Department.findById(req.params.id);

    if (!department) {
      return sendError(res, 404, 'department not found');
    }

    const [departmentWithMembers] = await addDepartmentMembers([department.toObject()]);

    return sendSuccess(res, {
      data: departmentWithMembers,
    });
  } catch (error) {
    return handleServerError(res, error);
  }
}

module.exports = {
  createDepartment,
  getAllDepartments,
  getDepartmentById,
};
