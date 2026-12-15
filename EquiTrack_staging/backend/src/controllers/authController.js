const authService = require("../services/authService");
const auditService = require("../services/auditService");
const { User } = require("../models");
const { Op } = require("sequelize");

async function login(req, res) {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res
        .status(400)
        .json({ error: "username and password are required" });
    }

    const result = await authService.login({ username, password });

    // Log success
    await auditService.log({
      userId: result.user.id,
      action: "login",
      entityType: "User",
      entityId: result.user.id,
      req,
      status: "success",
    });

    res.json(result);
  } catch (err) {
    // Log failure
    await auditService.log({
      action: "login",
      entityType: "User",
      req,
      status: "failure",
      errorMessage: err.message,
    });

    res.status(401).json({ error: err.message });
  }
}

async function me(req, res) {
  const u = req.user;
  res.json({
    id: u.id,
    username: u.username,
    email: u.email,
    full_name: u.full_name,
    role: u.role,
    site_id: u.site_id,
    site: u.site,
    must_change_password: u.must_change_password,
  });
}

async function changePassword(req, res) {
  try {
    const { current_password, new_password } = req.body;
    if (!current_password || !new_password) {
      return res
        .status(400)
        .json({ error: "current_password and new_password are required" });
    }

    await authService.changePassword(req.user.id, {
      current_password,
      new_password,
    });

    await auditService.log({
      userId: req.user.id,
      action: "change_password",
      entityType: "User",
      entityId: req.user.id,
      req,
      status: "success",
    });

    res.json({ success: true });
  } catch (err) {
    await auditService.log({
      userId: req.user?.id,
      action: "change_password",
      entityType: "User",
      entityId: req.user?.id,
      req,
      status: "failure",
      errorMessage: err.message,
    });

    res.status(400).json({ error: err.message });
  }
}

async function listInterviewers(req, res) {
  try {
    const users = await User.findAll({
      where: {
        role: 'recruiter',
        is_active: true,
      },
      attributes: ['id', 'full_name', 'role'],
      order: [['full_name', 'ASC']],
    });
    res.json({ data: users });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

module.exports = { login, me, changePassword, listInterviewers };
