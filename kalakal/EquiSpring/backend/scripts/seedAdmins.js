// Run with: node scripts/seedAdmins.js
require('dotenv').config();
const path = require('path');
const bcrypt = require('bcryptjs');
const { sequelize, Admin } = require(path.join(__dirname, '..', 'src', 'models'));
const { sendAccountCredentials } = require('../src/services/notificationService');

const DEFAULT_PW = '12345678';

const admins = [
    {
        full_name: 'System Administrator',
        username: 'admin',
        email: null,
        password: 'admin123',
        role: 'super_admin',
        site: null,
        must_change_password: false,
    },
    {
        full_name: 'Hope Yuson',
        username: 'hyuson',
        email: 'hope.yuson@equicomservices.com',
        password: DEFAULT_PW,
        role: 'super_admin',
        site: null,
        is_dept_head: true,
        must_change_password: true,
    },
    {
        full_name: 'Sarahlyn Mae Mapula',
        username: 'smapula',
        email: 'sarahlynmae.mapula@equicomservices.com',
        password: DEFAULT_PW,
        role: 'admin',
        site: 'Zapote',
        must_change_password: true,
    },
    {
        full_name: 'Raiza Jane Maya',
        username: 'rmaya',
        email: 'raizajane.maya@equicomservices.com',
        password: DEFAULT_PW,
        role: 'admin',
        site: 'Zapote',
        must_change_password: true,
    },
    {
        full_name: 'Reynaldo Macaranas',
        username: 'rmacaranas',
        email: 'reynaldo.macaranas@equicomservices.com',
        password: DEFAULT_PW,
        role: 'admin',
        site: 'Binondo',
        must_change_password: true,
    },
    {
        full_name: 'Vivien Bucad',
        username: 'vbucad',
        email: 'vivien.bucad@equicomservices.com',
        password: DEFAULT_PW,
        role: 'admin',
        site: 'Binondo',
        must_change_password: true,
    },
    {
        full_name: 'Ria Otico',
        username: 'rotico',
        email: 'ria.otico@equicomservices.com',
        password: DEFAULT_PW,
        role: 'admin',
        site: 'Cebu',
        must_change_password: true,
    },
    {
        full_name: 'Marlon Tiotangco',
        username: 'mtiotangco',
        email: 'marlon.tiotangco@equicomservices.com',
        password: DEFAULT_PW,
        role: 'admin',
        site: 'Legazpi',
        must_change_password: true,
    },
];

(async () => {
    try {
        await sequelize.authenticate();
        console.log('✅ DB connected\n');

        for (const a of admins) {
            const existing = await Admin.findOne({ where: { username: a.username } });
            if (existing) {
                console.log(`⏭️  Skipped (exists): ${a.username}`);
                continue;
            }

            const password_hash = await bcrypt.hash(a.password, 10);
            const newAdmin = await Admin.create({
                full_name: a.full_name,
                username: a.username,
                email: a.email,
                password_hash,
                role: a.role,
                site: a.site,
                is_dept_head: a.is_dept_head || false,
                must_change_password: a.must_change_password,
            });

            const tag = a.site ? `${a.role} - ${a.site}` : a.role;
            console.log(`✅ Seeded: ${a.username.padEnd(12)} (${tag})`);

            if (newAdmin.email) {
                try {
                    const result = await sendAccountCredentials({
                        admin: newAdmin,
                        plainPassword: a.password,
                    });

                    if (result.success) {
                        console.log(`   📧 Credentials sent to ${newAdmin.email}`);
                    } else {
                        console.log(`   ⚠️  Email failed: ${result.reason || result.error}`);
                    }
                } catch (emailErr) {
                    console.log(`   ⚠️  Email error: ${emailErr.message}`);
                }
            } else {
                console.log(`   ⏭️  No email address, skipped notification`);
            }
        }

        console.log('\n🎉 Seeding complete.');
        process.exit(0);
    } catch (err) {
        console.error('❌ Seed error:', err);
        process.exit(1);
    }
})();