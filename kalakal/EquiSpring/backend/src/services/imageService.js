const { execFile } = require('child_process');
const path = require('path');
const fs = require('fs');
const sharp = require('sharp');

const scriptsDir = path.join(__dirname, '..', '..', 'scripts');

const VENV_PYTHON = path.join(__dirname, '..', '..', 'venv', 'bin', 'python');

const processPhoto = (inputPath) => {
  return new Promise((resolve, reject) => {
    const parsed = path.parse(inputPath);
    const outputPath = path.join(parsed.dir, `${parsed.name}-processed.jpg`);

    const scriptPath = path.join(scriptsDir, 'remove_bg.py');

    execFile(
      VENV_PYTHON,
      [scriptPath, inputPath, outputPath, 'photo'],
      (error, stdout, stderr) => {
        if (error) {
          console.error('Photo processing error:', stderr || error.message);
          reject(error);
          return;
        }

        if (fs.existsSync(inputPath)) {
          fs.unlinkSync(inputPath);
        }

        console.log('Photo output:', stdout);
        resolve(outputPath);
      }
    );
  });
};

const processSignature = (inputPath) => {
  return new Promise((resolve, reject) => {
    const parsed = path.parse(inputPath);
    const outputPath = path.join(parsed.dir, `${parsed.name}-processed.png`);

    const scriptPath = path.join(scriptsDir, 'remove_bg.py');

    execFile(
      VENV_PYTHON,
      [scriptPath, inputPath, outputPath, 'signature'],
      (error, stdout, stderr) => {
        if (error) {
          console.error('Signature processing error:', stderr || error.message);
          reject(error);
          return;
        }

        if (fs.existsSync(inputPath)) {
          fs.unlinkSync(inputPath);
        }

        console.log('Signature output:', stdout);
        resolve(outputPath);
      }
    );
  });
};

module.exports = {
  processPhoto,
  processSignature,
};