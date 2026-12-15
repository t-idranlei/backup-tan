const authService = require('../services/auth.service');
const response = require('../utils/response');

async function login(req, res, next) {
  try {
    const { username, password } = req.body;
    const result = await authService.login({ username, password });
    return response.success(res, result, 'Login successful');
  } catch (err) {
    return next(err);
  }
}

async function me(req, res, next) {
  try {
    const user = await authService.getCurrentUser(req.user.id);
    return response.success(res, user, 'Current user');
  } catch (err) {
    return next(err);
  }
}

async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    const result = await authService.changePassword({
      userId: req.user.id,
      currentPassword,
      newPassword,
    });
    return response.success(res, result, 'Password updated');
  } catch (err) {
    return next(err);
  }
}

async function logout(req, res, next) {
  try {
    const result = await authService.logout(req.user.id);
    return response.success(res, result, 'Logged out successfully');
  } catch (err) {
    return next(err);
  }
}

module.exports = { login, me, changePassword, logout };
