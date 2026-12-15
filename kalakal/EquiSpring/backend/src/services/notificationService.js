const { Admin } = require('../models');
const {
  sendEmail,
  newEmployeeHtml,
  accountCreatedHtml,
  loginUrl,
} = require('./emailService');

const getAdminDeptEmail = () => process.env.ADMIN_DEPT_EMAIL || null;

const getSiteAdmins = async (siteName) => {
  if (!siteName) return [];

  const admins = await Admin.findAll({
    where: {
      site: siteName,
      is_active: true,
    },
    attributes: ['id', 'full_name', 'username', 'email'],
  });

  return admins
    .filter((a) => a.email)
    .map((a) => a.email);
};

const formatDateTime = (date = new Date()) => {
  return new Date(date).toLocaleString('en-PH', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const notifyNewEmployee = async ({ employee, siteName, departmentName }) => {
  try {
    const to = await getSiteAdmins(siteName);
    const cc = getAdminDeptEmail();

    if (to.length === 0 && !cc) {
      console.warn('notifyNewEmployee: no recipients for site', siteName);
      return { success: false, reason: 'no-recipients' };
    }

    const html = newEmployeeHtml({
      employeeName: employee.name,
      eid: employee.eid,
      department: departmentName || 'N/A',
      site: siteName || 'N/A',
      registeredAt: formatDateTime(employee.created_at || new Date()),
    });

    const recipients = [...to];
    if (cc) recipients.push(cc);

    const result = await sendEmail({
      to: recipients,
      subject: `New Employee Registered — ${employee.name} (${siteName || 'N/A'})`,
      html,
    });

    return { success: true, data: result };
  } catch (error) {
    console.error('notifyNewEmployee failed:', error.message);
    return { success: false, error: error.message };
  }
};

const sendAccountCredentials = async ({ admin, plainPassword }) => {
  try {
    if (!admin?.email) {
      return { success: false, reason: 'no-email' };
    }

    const html = accountCreatedHtml({
      name: admin.full_name,
      username: admin.username,
      password: plainPassword,
      url: loginUrl(),
    });

    const result = await sendEmail({
      to: admin.email,
      subject: 'Your EquiSpring account is ready',
      html,
    });

    return { success: true, data: result };
  } catch (error) {
    console.error('sendAccountCredentials failed:', error.message);
    return { success: false, error: error.message };
  }
};

module.exports = {
  getSiteAdmins,
  getAdminDeptEmail,
  notifyNewEmployee,
  sendAccountCredentials,
};