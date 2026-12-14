const express = require('express');
const {
  createEmployeeAccount,
  createHRAccount,
  deleteEmployeeAccount,
  deleteManagedAccount,
  getEmployeeAccounts,
  getHRAccounts,
  postLogin,
  postRegister,
  updateEmployeeProfilePhoto,
  updateMyProfilePhoto,
  updateEmployeeAccount,
  updateManagedAccount,
} = require('../controllers/authController');
const protect = require('../middleware/authMiddleware');
const { handleProfilePhotoUploadError, profilePhotoUpload } = require('../middleware/profilePhotoUpload');
const verifyRole = require('../middleware/roleMiddleware');

const router = express.Router();

router.post('/login', postLogin);
router.post('/register', postRegister);
router.get('/hr-accounts', protect, verifyRole(['admin', 'hr']), getHRAccounts);
router.get('/employee-accounts', protect, verifyRole(['admin', 'hr']), getEmployeeAccounts);
router.post('/create-hr', protect, verifyRole(['admin']), createHRAccount);
router.post('/create-employee', protect, verifyRole(['admin', 'hr']), createEmployeeAccount);
router.put('/me/photo', protect, profilePhotoUpload.single('photo'), handleProfilePhotoUploadError, updateMyProfilePhoto);
router.put('/employee-accounts/:id', protect, verifyRole(['admin']), updateEmployeeAccount);
router.delete('/employee-accounts/:id', protect, verifyRole(['admin']), deleteEmployeeAccount);
router.put('/employee-accounts/:id/photo', protect, verifyRole(['admin']), profilePhotoUpload.single('photo'), handleProfilePhotoUploadError, updateEmployeeProfilePhoto);
router.put('/hr-accounts/:id', protect, verifyRole(['admin']), updateManagedAccount);
router.delete('/hr-accounts/:id', protect, verifyRole(['admin']), deleteManagedAccount);

module.exports = router;
