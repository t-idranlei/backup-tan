const { Employee, Department, Position, AuditLog } = require("../models");
const eidGenerator = require("../utils/eidGenerator");
const { generateQR } = require("../utils/qrGenerator");
const { processPhoto, processSignature } = require("../services/imageService");
const path = require("path");
const { Op } = require("sequelize");
const { buildSiteWhere } = require("../utils/siteScope");
const { resolveSiteFilter } = require("../utils/resolveSiteFilter");

const createEmployee = async (req, res) => {
  try {
    const {
      name,
      department_id,
      position_id,
      emergency_contact,
      emergency_person,
    } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        message: "Name is required",
      });
    }

    const eid = await eidGenerator.generateNextEID();

    const hireDate = new Date();
    const validityStart = hireDate.toISOString().split("T")[0];
    const validityEnd = new Date(hireDate);
    validityEnd.setMonth(validityEnd.getMonth() + 6);
    const validityEndStr = validityEnd.toISOString().split("T")[0];

    const duplicateKey = `${name.toLowerCase().trim().replace(/\s+/g, "_")}_${eid}`;

    const processPhotoPromise = (async () => {
      if (!req.files?.photo) return null;
      try {
        const originalPath = req.files.photo[0].path;
        const processedPath = await processPhoto(originalPath);
        return `/uploads/photos/${path.basename(processedPath)}`;
      } catch (err) {
        console.error("Photo processing failed:", err.message);
        return `/uploads/photos/${req.files.photo[0].filename}`;
      }
    })();

    const processSignaturePromise = (async () => {
      if (!req.files?.signature) return null;
      try {
        const originalPath = req.files.signature[0].path;
        const processedPath = await processSignature(originalPath);
        return `/uploads/signatures/${path.basename(processedPath)}`;
      } catch (err) {
        console.error("Signature processing failed:", err.message);
        return `/uploads/signatures/${req.files.signature[0].filename}`;
      }
    })();

    const qrPromise = (async () => {
      if (!emergency_contact) return null;
      try {
        const qrData = emergency_person
          ? `${emergency_person} | ${emergency_contact}`
          : emergency_contact;
        return await generateQR(qrData, eid);
      } catch (qrError) {
        console.error("QR generation failed:", qrError.message);
        return null;
      }
    })();

    const [photoUrl, signatureUrl, qrCodeUrl] = await Promise.all([
      processPhotoPromise,
      processSignaturePromise,
      qrPromise,
    ]);

    const employeeData = {
      eid,
      original_eid: eid,
      name,
      birthdate: "1990-01-01",
      department_id: department_id || null,
      position_id: position_id || null,
      date_of_hire: validityStart,
      validity_start: validityStart,
      validity_end: validityEndStr,
      photo_url: photoUrl,
      signature_url: signatureUrl,
      qr_code: qrCodeUrl,
      emergency_contact: emergency_contact || null,
      duplicate_key: duplicateKey,
      resubmit_count: 0,
      status: "pending",
      remarks: `Emergency Person: ${emergency_person || "N/A"}`,
    };

    const employee = await Employee.create(employeeData);

    const employeeWithDept = await Employee.findOne({
      where: { id: employee.id },
      include: [
        {
          model: Department,
          attributes: ["id", "name", "code", "contact_number"],
        },
      ],
    });

    if (req.admin?.id) {
      try {
        await AuditLog.create({
          admin_id: req.admin.id,
          action: "CREATE_EMPLOYEE",
          details: { eid: employee.eid, name: employee.name },
          ip_address: req.ip || req.connection.remoteAddress,
        });
      } catch (auditErr) {
        console.error("Audit log failed (non-critical):", auditErr.message);
      }
    }

    try {
      const { notifyNewEmployee } = require("../services/notificationService");
      const siteName = employeeWithDept?.Department?.name || null;
      await notifyNewEmployee({
        employee: employeeWithDept,
        siteName,
        departmentName: siteName,
      });
    } catch (emailErr) {
      console.error(
        "Notify new employee failed (non-critical):",
        emailErr.message,
      );
    }

    res.status(201).json({
      success: true,
      data: employeeWithDept,
    });
  } catch (error) {
    console.error("Create Employee Error:", error.message);
    console.error("Stack:", error.stack);
    res.status(500).json({
      success: false,
      message: error.message || "Server error creating employee",
    });
  }
};

const getEmployees = async (req, res) => {
  try {
    const { status, site, search, page = 1, limit = 50 } = req.query;

    const filter = await resolveSiteFilter(req.admin, site);
    if (!filter.allowed) {
      return res.json({
        success: true,
        data: {
          employees: [],
          pagination: {
            total: 0,
            page: parseInt(page),
            limit: parseInt(limit),
            totalPages: 0,
          },
        },
      });
    }

    const where = { ...filter.siteWhere };
    if (status) where.status = status;

    if (search) {
      where[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { eid: { [Op.like]: `%${search}%` } },
      ];
    }

    const offset = (page - 1) * limit;
    const { count, rows } = await Employee.findAndCountAll({
      where,
      include: [
        {
          model: Department,
          attributes: ["id", "name", "code", "contact_number"],
        },
      ],
      order: [["created_at", "DESC"]],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    res.json({
      success: true,
      data: {
        employees: rows,
        pagination: {
          total: count,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(count / limit),
        },
      },
    });
  } catch (error) {
    console.error("Get Employees Error:", error.message);
    res
      .status(500)
      .json({ success: false, message: "Server error fetching employees" });
  }
};

const getEmployee = async (req, res) => {
  try {
    const { id } = req.params;
    const siteWhere = await buildSiteWhere(req.admin);

    const employee = await Employee.findOne({
      where: {
        [Op.and]: [{ [Op.or]: [{ id }, { eid: id }] }, siteWhere],
      },
      include: [
        {
          model: Department,
          attributes: ["id", "name", "code", "contact_number"],
        },
        { model: Position, attributes: ["id", "name"] },
      ],
    });

    if (!employee) {
      return res
        .status(404)
        .json({ success: false, message: "Employee not found" });
    }

    res.json({ success: true, data: employee });
  } catch (error) {
    console.error("Get Employee Error:", error.message);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

const updateEmployee = async (req, res) => {
  try {
    const { id } = req.params;
    const siteWhere = await buildSiteWhere(req.admin);

    const employee = await Employee.findOne({
      where: { [Op.and]: [{ id }, siteWhere] },
    });

    if (!employee) {
      return res
        .status(404)
        .json({ success: false, message: "Employee not found" });
    }

    const allowedFields = [
      "status",
      "reprint_count",
      "name",
      "department_id",
      "position_id",
      "emergency_contact",
      "remarks",
    ];
    const updateData = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    }

    await employee.update(updateData);

    await AuditLog.create({
      admin_id: req.admin.id,
      action: "UPDATE_EMPLOYEE",
      details: { eid: employee.eid, name: employee.name },
      ip_address: req.ip || req.connection.remoteAddress,
    });

    res.json({ success: true, data: employee });
  } catch (error) {
    console.error("Update Employee Error:", error.message);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

const deleteEmployee = async (req, res) => {
  try {
    const { id } = req.params;
    const siteWhere = await buildSiteWhere(req.admin);

    const employee = await Employee.findOne({
      where: { [Op.and]: [{ id }, siteWhere] },
    });

    if (!employee) {
      return res
        .status(404)
        .json({ success: false, message: "Employee not found" });
    }

    await employee.destroy();

    await AuditLog.create({
      admin_id: req.admin.id,
      action: "DELETE_EMPLOYEE",
      details: { eid: employee.eid, name: employee.name },
      ip_address: req.ip || req.connection.remoteAddress,
    });

    res.json({ success: true, message: "Employee deleted successfully" });
  } catch (error) {
    console.error("Delete Employee Error:", error.message);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

const searchEmployees = async (req, res) => {
  try {
    const { q } = req.query;

    if (!q || q.trim().length < 2) {
      return res.json({ success: true, data: [] });
    }

    const searchTerm = `%${q.trim()}%`;

    const employees = await Employee.findAll({
      where: {
        company_eid: null,
        name: { [Op.like]: searchTerm },
      },
      attributes: ['id', 'name', 'eid'],
      limit: 10,
      order: [['name', 'ASC']],
    });

    res.json({ success: true, data: employees });
  } catch (error) {
    console.error('Search Employees Error:', error.message);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};

module.exports = {
  createEmployee,
  getEmployees,
  getEmployee,
  updateEmployee,
  deleteEmployee,
  searchEmployees,
};
