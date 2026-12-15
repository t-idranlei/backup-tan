const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { sequelize } = require('./src/config/database');

dotenv.config();

const app = express();

app.use(cors({
    origin: process.env.CLIENT_URL || process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

app.use('/uploads', express.static('uploads'));

app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        message: 'EquiSpring API is running!'
    });
});

app.get('/', (req, res) => {
    res.json({
        name: 'EquiSpring API',
        version: '1.0.0',
        status: 'running'
    });
});

app.post('/api/test-upload', (req, res) => {
    const { uploadEmployeeFiles } = require('./src/middleware/upload');

    uploadEmployeeFiles(req, res, (err) => {
        if (err) {
            return res.status(400).json({ error: err.message });
        }
        res.json({
            success: true,
            files: req.files,
            body: req.body
        });
    });
});

const authRoutes = require('./src/routes/authRoutes');
const employeeRoutes = require('./src/routes/employeeRoutes');
const departmentRoutes = require('./src/routes/departmentRoutes');
const reportRoutes = require('./src/routes/reportRoutes');
const siteRoutes = require('./src/routes/siteRoutes');
const settingsRoutes = require('./src/routes/settingsRoutes');

app.use('/api/auth', authRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/sites', siteRoutes);
app.use('/api/settings', settingsRoutes);

const PORT = process.env.PORT || 7000;
// Bind to loopback in production: Apache reverse-proxies /EquiSpring/api here,
// and the host has no firewall, so the port must not be reachable off-box.
const HOST = process.env.HOST || '0.0.0.0';

async function startServer() {
    try {
        await sequelize.authenticate();
        console.log('✅ Database connected successfully');
        console.log(`📊 Database: ${process.env.DB_NAME}`);

        app.listen(PORT, HOST, () => {
            console.log(`🚀 Server running on http://${HOST}:${PORT}`);
            console.log(`📊 Health: http://${HOST}:${PORT}/api/health`);
        });
    } catch (error) {
        console.error('❌ Database connection failed:', error.message);
        process.exit(1);
    }
}

startServer();