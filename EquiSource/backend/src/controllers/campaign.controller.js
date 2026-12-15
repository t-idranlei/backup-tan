const db = require('../models');
const response = require('../utils/response');

async function list(req, res, next) {
  try {
    const campaigns = await db.Campaign.findAll({ order: [['name', 'ASC']] });
    
    // Deduplicate by name
    const uniqueCampaigns = Array.from(new Map(campaigns.map(c => [c.name, c])).values());
    
    return response.success(res, uniqueCampaigns, 'Campaigns fetched');
  } catch (err) { 
    return next(err); 
  }
}
module.exports = { list };