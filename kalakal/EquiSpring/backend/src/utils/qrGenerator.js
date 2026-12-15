const QRCode = require('qrcode');
const path = require('path');
const fs = require('fs');

const ensureDir = (dir) => {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
};

const generateQR = async (data, eid) => {
    try {
        const dir = './uploads/qrcodes';
        ensureDir(dir);

        const filename = `${eid}-qr.png`;
        const filepath = path.join(dir, filename);

        await QRCode.toFile(filepath, data, {
            errorCorrectionLevel: 'H',
            type: 'png',
            margin: 1,
            width: 300,
            color: {
                dark: '#000000',
                light: '#FFFFFF'
            }
        });

        return `/uploads/qrcodes/${filename}`;
    } catch (error) {
        console.error('QR Generation Error:', error.message);
        throw new Error('Failed to generate QR code');
    }
};

module.exports = { generateQR };