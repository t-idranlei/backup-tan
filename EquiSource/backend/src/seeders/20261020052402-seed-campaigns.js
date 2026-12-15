'use strict';

const CAMPAIGNS = [
  'PCC Concierge Inbound',
  'Financial Accounts Officer',
  'EqB Customer Service',
  'AUB',
  'CCD Member Services Supervisor',
  'Maxicare Collections',
  'CCD Officer',
  'TLC Officer',
  'Debt Recovery',
  'Globe QA',
  'Singapore Diagnostics',
  'Paylink',
  'Non Voice Email Support',
  'MXT Concierge',
  'TLC QA',
  'Medilink Helpdesk',
  'CCD QA',
  'PSE Non Voice',
  'CCD Account Services Supervisor',
  'Main Hotline (Member Queue)',
  'TLC Specialist',
  'Teleconsult Regular/FTE MD',
  'Account Services Viber Support (Group and Individual)',
  'Oracle Health Insurance Support (OHI Support)',
  'Medilink',
  'ACN-Maxicare Escalation Channel',
  'Member Gateway',
  'IP Claims Processing',
  'Reimbursement Claims Processing',
  'Paylink TL Support',
  'Cashiering and Medical Data Encoding',
  'LOA Clean Up',
  'MVP4',
  'Myhealth',
  'Enrollment Fulfillment',
  'PDTC/PDS',
  'CCD Provider Services Supervisor',
  'Document Processing Center Officer',
  'MXT Concierge Supervisor',
  'Underwriting Officer',
  'Main Hotline (Provider Queue)',
  'MG/KYC/SSO Tier 1 Tech Support',
];

module.exports = {
  async up(queryInterface) {
    const now = new Date();
    const rows = CAMPAIGNS.map((name) => ({ name, created_at: now, updated_at: now }));
    await queryInterface.bulkInsert('campaigns', rows);
  },
  async down(queryInterface) {
    await queryInterface.bulkDelete('campaigns', null, {});
  },
};
