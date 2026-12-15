const express = require('express');
const router = express.Router();
const {
    createEmployee,
    getEmployees,
    getEmployee,
    updateEmployee,
    deleteEmployee,
    searchEmployees
} = require('../controllers/employeeController');
const { protect, authorize } = require('../middleware/auth');
const { uploadEmployeeFiles } = require('../middleware/upload');

router.post('/register', uploadEmployeeFiles, createEmployee);

router.route('/')
    .get(protect, getEmployees)
    .post(
        protect, 
        authorize('super_admin', 'admin'), 
        uploadEmployeeFiles, 
        createEmployee
    );

router.route('/:id')
    .get(protect, getEmployee)
    .put(protect, authorize('super_admin', 'admin'), updateEmployee)
    .delete(protect, authorize('super_admin'), deleteEmployee);

module.exports = router;