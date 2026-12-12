const User = require('./user.model');

const findById = (id) => User.findById(id);
const findByIdentifier = (identifier) => User.findOne({
  $or: [{ loginId: identifier.toUpperCase() }, { email: identifier.toLowerCase() }],
});
const findConflicting = ({ loginId, email, excludeUserId }) => {
  const duplicateQuery = [];
  if (loginId) duplicateQuery.push({ loginId });
  if (email) duplicateQuery.push({ email });
  if (duplicateQuery.length === 0) return null;

  const query = { $or: duplicateQuery };
  if (excludeUserId) query._id = { $ne: excludeUserId };
  return User.findOne(query);
};
const findAccountsByRole = (role) => User.find({ role });
const findHrAccounts = () => User.find({ role: { $in: ['admin', 'hr'] } }).sort({ createdAt: 1 });
const findEmployeeAccounts = () => User.find({ role: 'employee' }).sort({ createdAt: -1 });
const countAdmins = () => User.countDocuments({ role: 'admin' });
const findAdmin = () => User.findOne({ role: 'admin' });
const save = (user) => user.save();
const removeById = (id) => User.findByIdAndDelete(id);

module.exports = {
  findById,
  findByIdentifier,
  findConflicting,
  findAccountsByRole,
  findHrAccounts,
  findEmployeeAccounts,
  countAdmins,
  findAdmin,
  save,
  removeById,
};
