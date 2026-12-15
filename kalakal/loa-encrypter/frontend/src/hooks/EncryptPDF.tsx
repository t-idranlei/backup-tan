import { encryptPDF } from '@pdfsmaller/pdf-encrypt-lite';

export default async function EncryptPDF(pdfBytes: ArrayBuffer, newFilename: string, password: string) {
  const encryptedBytes = await encryptPDF(
    new Uint8Array(pdfBytes),
    password
  );

  const blob = new Blob([encryptedBytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${newFilename}.pdf`;
  a.click();
}