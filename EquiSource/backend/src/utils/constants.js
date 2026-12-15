const DEPARTMENTS = Object.freeze([
  'Operations', 'WFM', 'DIO', 'IT', 'Finance',
  'Sales&BD', 'HR', 'Executive', 'Admin', 'Recruitment', 'IMS',
]);

const POSITIONS = Object.freeze([
  'Assistant Manager',
  'Manager',
  'Senior Manager',
  'Recruitment Head',
  'SysAd',
]);

const ROLES = Object.freeze([
  'Requestor', 'Viewer', 'Approver', 'SuperAdmin', 'SysAdmin',
]);

function deriveRoles(position) {
  if (position === 'SysAd') return ['SysAdmin'];
  if (position === 'Recruitment Head') return ['Viewer', 'Requestor', 'Approver', 'SuperAdmin'];
  if (['Manager', 'Senior Manager'].includes(position)) return ['Approver', 'Requestor'];
  if (position === 'Assistant Manager') return ['Requestor'];
  return [];
}

function getAccessLevel(position) {
  if (position === 'Assistant Manager') return 'L3';
  if (['Manager', 'Senior Manager', 'Recruitment Head', 'SysAd'].includes(position)) return 'L4';
  return null;
}

module.exports = {
  DEPARTMENTS,
  POSITIONS,
  ROLES,
  deriveRoles,
  getAccessLevel,
};