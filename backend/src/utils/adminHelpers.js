const mongoose = require('mongoose');
const { AuditLog, PlatformSettings } = require('../models');

const DEFAULT_PLATFORM_SETTINGS = {
  key: 'global',
  requireRecruiterApproval: false,
  maxActiveJobsPerRecruiter: 25,
  allowStudentRegistration: true,
  allowRecruiterRegistration: true,
  maintenanceBanner: '',
  updatedAt: null,
};

function canQueryModel(Model, methodName) {
  return Model[methodName] !== mongoose.Model[methodName] || mongoose.connection.readyState === 1;
}

/** Persist an admin audit log entry safely without breaking callers when DB is absent in unit tests */
async function recordAdminAction({ req, action, targetType, targetId = '', targetLabel = '', details = '' }) {
  try {
    if (!canQueryModel(AuditLog, 'create')) return null;
    return await AuditLog.create({
      admin: req?.user?._id || null,
      adminUsername: req?.user?.username || 'Admin',
      action,
      targetType,
      targetId: targetId ? String(targetId) : '',
      targetLabel: String(targetLabel || '').slice(0, 200),
      details: String(details || '').slice(0, 500),
    });
  } catch {
    return null;
  }
}

/** Read singleton platform settings with safe defaults */
async function getPlatformSettings() {
  try {
    if (!canQueryModel(PlatformSettings, 'findOne')) {
      return { ...DEFAULT_PLATFORM_SETTINGS };
    }
    let doc = await PlatformSettings.findOne({ key: 'global' });
    if (!doc && canQueryModel(PlatformSettings, 'create')) {
      doc = await PlatformSettings.create({ key: 'global' });
    }
    if (!doc) return { ...DEFAULT_PLATFORM_SETTINGS };
    return {
      key: doc.key || 'global',
      requireRecruiterApproval: Boolean(doc.requireRecruiterApproval),
      maxActiveJobsPerRecruiter:
        typeof doc.maxActiveJobsPerRecruiter === 'number' ? doc.maxActiveJobsPerRecruiter : 25,
      allowStudentRegistration:
        doc.allowStudentRegistration !== undefined ? Boolean(doc.allowStudentRegistration) : true,
      allowRecruiterRegistration:
        doc.allowRecruiterRegistration !== undefined ? Boolean(doc.allowRecruiterRegistration) : true,
      maintenanceBanner: doc.maintenanceBanner || '',
      updatedAt: doc.updatedAt || null,
    };
  } catch {
    return { ...DEFAULT_PLATFORM_SETTINGS };
  }
}

/** Parse pagination and createdAt date filters cleanly */
function parseListQuery(query = {}) {
  const hasPagination = query.page !== undefined || query.limit !== undefined;
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
  const fromDate = query.from ? new Date(query.from) : null;
  const toDate = query.to ? new Date(query.to) : null;

  const dateFilter = {};
  if (fromDate && !Number.isNaN(fromDate.getTime())) {
    dateFilter.$gte = fromDate;
  }
  if (toDate && !Number.isNaN(toDate.getTime())) {
    const endOfDay = new Date(toDate);
    if (String(query.to).length <= 10) {
      endOfDay.setHours(23, 59, 59, 999);
    }
    dateFilter.$lte = endOfDay;
  }

  return {
    hasPagination,
    page,
    limit,
    dateRange: Object.keys(dateFilter).length > 0 ? dateFilter : null,
  };
}

/** Slice array in JS when in-memory filtering/sorting is used and attach pagination envelope */
function buildPaginatedResponse(items, { hasPagination, page, limit }, extra = {}) {
  if (!hasPagination) return items;
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * limit;
  return {
    items: items.slice(start, start + limit),
    pagination: {
      page: safePage,
      limit,
      total,
      total_pages: totalPages,
    },
    ...extra,
  };
}

module.exports = {
  DEFAULT_PLATFORM_SETTINGS,
  canQueryModel,
  recordAdminAction,
  getPlatformSettings,
  parseListQuery,
  buildPaginatedResponse,
};
