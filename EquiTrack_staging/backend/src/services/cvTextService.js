const { PDFParse } = require('pdf-parse');
const WordExtractor = require('word-extractor');

// Turns an uploaded CV (PDF, DOC or DOCX) into plain text for the AI.
// The format is decided from the file's first bytes, not its extension, because
// people often rename files (a .docx saved as .doc, a PDF with no extension).

class CvTextError extends Error {}

function detectFormat(buffer) {
  const head = buffer.subarray(0, 8);
  if (head.subarray(0, 4).toString('latin1') === '%PDF') return 'pdf';
  if (head[0] === 0x50 && head[1] === 0x4b) return 'docx'; // ZIP container ("PK")
  if (head.toString('hex') === 'd0cf11e0a1b11ae1') return 'doc'; // OLE2, Word 97-2003
  if (head.subarray(0, 5).toString('latin1') === '{\\rtf') return 'rtf';
  return 'unknown';
}

async function pdfText(buffer) {
  const parser = new PDFParse({ data: buffer });
  try {
    const result = await parser.getText();
    return result.text;
  } finally {
    await parser.destroy();
  }
}

// word-extractor reads both .doc and .docx. Many CV templates put the name and
// contact details in the page header or in text boxes, so read those as well.
async function wordText(buffer) {
  const doc = await new WordExtractor().extract(buffer);
  return [
    doc.getHeaders({ includeFooters: false }),
    doc.getTextboxes({ includeHeadersAndFooters: true, includeBody: true }),
    doc.getBody(),
    doc.getFooters(),
  ].join('\n');
}

function tidy(text) {
  return text
    .replace(/\r\n?/g, '\n')
    .replace(/^\s*-- \d+ of \d+ --\s*$/gm, '') // pdf-parse page markers
    .replace(/[ \t ]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

async function extractCvText(buffer) {
  const format = detectFormat(buffer);
  let text;
  try {
    if (format === 'pdf') text = await pdfText(buffer);
    else if (format === 'doc' || format === 'docx') text = await wordText(buffer);
  } catch (err) {
    throw new CvTextError(`Could not read the CV file (${format.toUpperCase()}): ${err.message}`);
  }

  if (format === 'rtf') {
    throw new CvTextError('This file is an RTF document saved as .doc. Save it as .docx or PDF and try again.');
  }
  if (text === undefined) {
    throw new CvTextError('Unrecognised CV file. Upload a PDF or Word (.doc, .docx) file.');
  }

  text = tidy(text);
  if (text.length < 30) {
    throw new CvTextError(
      format === 'pdf'
        ? 'No text found in this PDF. It is probably a scanned image, which is not supported yet.'
        : 'No text found in this Word file.',
    );
  }
  return { text, format };
}

module.exports = { extractCvText, CvTextError };
