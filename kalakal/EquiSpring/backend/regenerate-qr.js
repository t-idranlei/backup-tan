const { sequelize } = require('./src/config/database');
const { Employee } = require('./src/models');
const { generateQR } = require('./src/utils/qrGenerator');

async function regenerateQRs() {
    try {
        await sequelize.authenticate();
        console.log('✅ Database connected');

        const employees = await Employee.findAll();
        console.log(`📊 Found ${employees.length} total employees\n`);

        let updated = 0;
        let skipped = 0;
        let errors = 0;

        for (const emp of employees) {
            try {
                if (!emp.emergency_contact) {
                    skipped++;
                    continue;
                }

                const remarks = emp.remarks || '';
                const personMatch = remarks.match(/Emergency Person:\s*([^|]+)/);
                const emergencyPerson = personMatch ? personMatch[1].trim() : null;

                const qrData = emergencyPerson && emergencyPerson !== 'N/A'
                    ? `${emergencyPerson} | ${emp.emergency_contact}`
                    : emp.emergency_contact;

                const qrPath = await generateQR(qrData, emp.eid);
                await emp.update({ qr_code: qrPath });
                console.log(`✅ ${emp.eid} - ${emp.name}: ${qrData}`);
                updated++;
            } catch (err) {
                console.error(`❌ Failed for ${emp.eid}:`, err.message);
                errors++;
            }
        }

        console.log(`\n========================================`);
        console.log(`📊 REGENERATION SUMMARY`);
        console.log(`========================================`);
        console.log(`   ✅ Updated: ${updated}`);
        console.log(`   ⏭️ Skipped: ${skipped}`);
        console.log(`   ❌ Errors: ${errors}`);
        console.log(`   📋 Total: ${employees.length}`);
        console.log(`========================================`);

        process.exit(0);
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

regenerateQRs();