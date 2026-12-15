// Contact details shown in emails sent to applicants.

// Full office address for an onsite interview, keyed by sites.code.
const SITE_ADDRESSES = {
  ZAP: {
    label: 'Makati – Head Office',
    lines: ['2nd & 3rd Floor, EQUICOM Center 3308', 'Zapote Street, Barangay Sta. Cruz', 'Makati City 1205'],
    contact: '(+632) 8 548 4766',
  },
  BND: {
    label: 'Manila Site',
    lines: ['8th Floor, Equitable Bldg. 262', 'Juan Luna Street, Binondo', 'City of Manila 1006'],
    contact: '(+632) 8 548 4766',
  },
  LGP: {
    label: 'Legazpi City Site',
    lines: ['2nd Floor, Gregorian Mall, Rizal Avenue', 'Old Albay District', 'Legazpi City, Albay, Philippines'],
    contact: '(+632) 8 548 4766',
  },
  CEB: {
    label: 'Cebu City Site',
    lines: ['Unit 804, Apple One, Equicom Tower Mindanao Avenue', 'cor. Biliran St. Cebu Business Park', 'Cebu City 6000'],
    contact: '(+032) 494 9200',
  },
};

// The recruitment team's email signature, copied from the one the team uses.
const SIGNATURE = {
  title: 'EQUISERVE RECRUITMENT',
  email: 'equiserve.recruitment@equicomservices.com',
  offices: [
    { name: 'Makati', phone: '+639 209 438 158', address: '3/F Equicom Center, 3308 Zapote Street Santa Cruz, Makati City' },
    { name: 'Binondo', phone: '+639 209 438 158', address: '8/F Equitable Bldg. 262 Juan Luna St. Binondo, Manila' },
    { name: 'Cebu', phone: '+639 171 234 002', address: '8/F Appleone Equicom Tower, Cebu Business Park, Cebu City' },
    { name: 'Legaspi', phone: '+639 178 411 901', address: '2/F Gregorian Mall Rizal St., Brgy 7 Bano, Old Albay District, Legazpi City' },
  ],
};

module.exports = { SITE_ADDRESSES, SIGNATURE };
