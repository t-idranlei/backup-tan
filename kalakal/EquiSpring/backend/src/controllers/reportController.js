const { Employee, Department } = require("../models");
const { Op } = require("sequelize");
const { resolveSiteFilter } = require("../utils/resolveSiteFilter");

const getDateRange = (startDate, endDate) => {
  const start = startDate
    ? new Date(startDate)
    : new Date(new Date().getFullYear(), 0, 1);
  const end = endDate ? new Date(endDate) : new Date();
  end.setHours(23, 59, 59, 999);
  return { start, end };
};

const getSummary = async (req, res) => {
  try {
    const { startDate, endDate, status } = req.query;
    const { start, end } = getDateRange(startDate, endDate);

    const filter = await resolveSiteFilter(req.admin, req.query.site);
    if (!filter.allowed) {
      return res.json({
        success: true,
        data: { totalIDs: 0, activeIDs: 0, expiredIDs: 0, averageIssuance: 0 },
      });
    }

    const where = {
      ...filter.siteWhere,
      created_at: { [Op.between]: [start, end] },
      deleted_at: null,
    };

    if (status && status !== "all") where.status = status;

    const employees = await Employee.findAll({ where, raw: true });

    const today = new Date();
    const totalIDs = employees.length;
    const activeIDs = employees.filter(
      (e) => e.status === "printed" && new Date(e.validity_end) >= today,
    ).length;
    const expiredIDs = employees.filter(
      (e) => e.status === "printed" && new Date(e.validity_end) < today,
    ).length;

    const daysDiff = Math.max(
      1,
      Math.ceil((end - start) / (1000 * 60 * 60 * 24)),
    );
    const averageIssuance = totalIDs / daysDiff;

    res.json({
      success: true,
      data: {
        totalIDs,
        activeIDs,
        expiredIDs,
        averageIssuance: parseFloat(averageIssuance.toFixed(2)),
      },
    });
  } catch (error) {
    console.error("Get Summary Error:", error.message);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

const getMonthlyTrend = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const { start, end } = getDateRange(startDate, endDate);

    const filter = await resolveSiteFilter(req.admin, req.query.site);
    if (!filter.allowed) return res.json({ success: true, data: [] });

    const where = {
      ...filter.siteWhere,
      created_at: { [Op.between]: [start, end] },
      deleted_at: null,
    };

    const employees = await Employee.findAll({ where, raw: true });

    const months = {};
    const monthNames = [
      "Jan", "Feb", "Mar", "Apr", "May", "Jun",
      "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
    ];

    employees.forEach((e) => {
      const date = new Date(e.created_at);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      if (!months[key]) {
        months[key] = { month: monthNames[date.getMonth()], issued: 0, expired: 0 };
      }
      months[key].issued++;
      if (e.status === "printed" && new Date(e.validity_end) < new Date()) {
        months[key].expired++;
      }
    });

    const sorted = Object.keys(months).sort().map((k) => months[k]);
    res.json({ success: true, data: sorted });
  } catch (error) {
    console.error("Get Monthly Trend Error:", error.message);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

const getStatusBreakdown = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const { start, end } = getDateRange(startDate, endDate);

    const filter = await resolveSiteFilter(req.admin, req.query.site);
    if (!filter.allowed) {
      return res.json({
        success: true,
        data: { active: 0, expired: 0, pending: 0, printed: 0, total: 0 },
      });
    }

    const where = {
      ...filter.siteWhere,
      created_at: { [Op.between]: [start, end] },
      deleted_at: null,
    };

    const employees = await Employee.findAll({ where, raw: true });
    const today = new Date();

    const active = employees.filter(
      (e) => e.status === "printed" && new Date(e.validity_end) >= today,
    ).length;
    const expired = employees.filter(
      (e) => e.status === "printed" && new Date(e.validity_end) < today,
    ).length;
    const pending = employees.filter((e) => e.status === "pending").length;
    const printed = active + expired;

    res.json({
      success: true,
      data: { active, expired, pending, printed, total: employees.length },
    });
  } catch (error) {
    console.error("Get Status Breakdown Error:", error.message);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

const getByDepartment = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const { start, end } = getDateRange(startDate, endDate);

    const filter = await resolveSiteFilter(req.admin, req.query.site);
    if (!filter.allowed) return res.json({ success: true, data: [] });

    const employees = await Employee.findAll({
      where: {
        ...filter.siteWhere,
        created_at: { [Op.between]: [start, end] },
        deleted_at: null,
      },
      include: [{ model: Department, attributes: ["id", "name"] }],
      raw: true,
    });

    const deptCount = {};
    employees.forEach((e) => {
      const deptName = e["Department.name"] || "Unknown";
      deptCount[deptName] = (deptCount[deptName] || 0) + 1;
    });

    const data = Object.keys(deptCount)
      .map((name) => ({ name, count: deptCount[name] }))
      .sort((a, b) => b.count - a.count);

    res.json({ success: true, data });
  } catch (error) {
    console.error("Get By Department Error:", error.message);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

const getBySite = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const { start, end } = getDateRange(startDate, endDate);

    const filter = await resolveSiteFilter(req.admin, req.query.site);
    if (!filter.allowed) return res.json({ success: true, data: [] });

    const employees = await Employee.findAll({
      where: {
        ...filter.siteWhere,
        created_at: { [Op.between]: [start, end] },
        deleted_at: null,
      },
      include: [{ model: Department, attributes: ["id", "name"] }],
      raw: true,
    });

    const siteCount = {};
    employees.forEach((e) => {
      const siteName = e["Department.name"] || "Unknown";
      siteCount[siteName] = (siteCount[siteName] || 0) + 1;
    });

    const data = Object.keys(siteCount)
      .map((name) => ({ name, count: siteCount[name] }))
      .sort((a, b) => b.count - a.count);

    res.json({ success: true, data });
  } catch (error) {
    console.error("Get By Site Error:", error.message);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

const getDailyIssuance = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const { start, end } = getDateRange(startDate, endDate);

    const filter = await resolveSiteFilter(req.admin, req.query.site);
    if (!filter.allowed) return res.json({ success: true, data: [] });

    const where = {
      ...filter.siteWhere,
      created_at: { [Op.between]: [start, end] },
      deleted_at: null,
    };

    const employees = await Employee.findAll({ where, raw: true });

    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const dailyCount = {};

    employees.forEach((e) => {
      const date = new Date(e.created_at);
      const key = date.toISOString().split("T")[0];
      if (!dailyCount[key]) {
        dailyCount[key] = { date: key, day: days[date.getDay()], count: 0 };
      }
      dailyCount[key].count++;
    });

    const sorted = Object.keys(dailyCount).sort().map((k) => dailyCount[k]);
    res.json({ success: true, data: sorted });
  } catch (error) {
    console.error("Get Daily Issuance Error:", error.message);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

const getExpiryPipeline = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const { start, end } = getDateRange(startDate, endDate);

    const filter = await resolveSiteFilter(req.admin, req.query.site);
    if (!filter.allowed) return res.json({ success: true, data: [] });

    const employees = await Employee.findAll({
      where: {
        ...filter.siteWhere,
        created_at: { [Op.between]: [start, end] },
        status: "printed",
        deleted_at: null,
      },
      include: [{ model: Department, attributes: ["id", "name"] }],
      raw: true,
    });

    const today = new Date();
    const pipeline = {};

    employees.forEach((e) => {
      const validityEnd = new Date(e.validity_end);
      const daysLeft = Math.ceil((validityEnd - today) / (1000 * 60 * 60 * 24));

      if (daysLeft < 0) return;

      const deptName = e["Department.name"] || "Unknown";
      const key = `${deptName}-${e.department_id}`;

      if (!pipeline[key]) {
        pipeline[key] = {
          department: deptName,
          site: deptName,
          expiredIDs: 0,
          minDaysLeft: daysLeft,
        };
      }
      pipeline[key].expiredIDs++;
      pipeline[key].minDaysLeft = Math.min(pipeline[key].minDaysLeft, daysLeft);
    });

    const data = Object.values(pipeline).map((item) => {
      let urgency = "LOW";
      if (item.minDaysLeft <= 7) urgency = "HIGH";
      else if (item.minDaysLeft <= 30) urgency = "MEDIUM";

      return {
        department: item.department,
        site: item.site,
        expiredIDs: item.expiredIDs,
        urgency,
      };
    });

    data.sort((a, b) => b.expiredIDs - a.expiredIDs);
    res.json({ success: true, data });
  } catch (error) {
    console.error("Get Expiry Pipeline Error:", error.message);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

module.exports = {
  getSummary,
  getMonthlyTrend,
  getStatusBreakdown,
  getByDepartment,
  getBySite,
  getDailyIssuance,
  getExpiryPipeline,
};