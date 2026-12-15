const APPROVAL_CHAINS = {
  Additional: ['Manager', 'Sales', 'HR Head', 'Finance Head', 'Recruitment'],
  'New Position': ['Manager', 'Sales', 'HR Head', 'Finance Head', 'Recruitment'],
  Replacement: ['Manager', 'HR Head', 'Recruitment'],
};

const JD_APPROVAL_CHAIN = ['Manager', 'Sales', 'Finance', 'HR'];

function getApprovalChain(requestType) {
  const chain = APPROVAL_CHAINS[requestType];
  if (!chain) {
    const err = new Error(`Unknown request type: ${requestType}`);
    err.statusCode = 400;
    throw err;
  }
  return chain;
}

function buildApprovalSteps(requestType) {
  const chain = getApprovalChain(requestType);
  return chain.map((role, index) => ({
    step: index + 1,
    role,
    decision: 'Pending',
  }));
}

// function buildJdApprovalSteps() {
//   return JD_APPROVAL_CHAIN.map((role, index) => ({
//     step: index + 1,
//     role,
//     decision: 'Pending',
//   }));
// }

module.exports = {
  getApprovalChain,
  buildApprovalSteps,
  // buildJdApprovalSteps,
  APPROVAL_CHAINS,
  JD_APPROVAL_CHAIN,
};