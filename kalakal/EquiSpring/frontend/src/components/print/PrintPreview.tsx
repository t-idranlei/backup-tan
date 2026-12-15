import React, { useState } from "react";
import { X, Printer, ChevronLeft, ChevronRight } from "lucide-react";
import { type Employee } from "../../api/employees";
import { mediaUrl } from "../../api/media";

interface PrintPreviewProps {
  employees: Employee[];
  onClose: () => void;
  readOnly?: boolean;
}

const PrintPreview: React.FC<PrintPreviewProps> = ({
  employees,
  onClose,
  readOnly = false,
}) => {
  const [currentPage, setCurrentPage] = useState(1);
  const idsPerPage = 2;
  const totalPages = Math.ceil(employees.length / idsPerPage);
  const startIndex = (currentPage - 1) * idsPerPage;
  const currentEmployees = employees.slice(startIndex, startIndex + idsPerPage);

  const handlePrint = () => {
    setTimeout(() => {
      window.print();
    }, 100);
  };

  const IDCardFront = ({ employee }: { employee: Employee }) => (
    <div className="id-card-print id-card-front">
      <div className="id-card-brand">
        <img
          src={`${import.meta.env.BASE_URL}equiserve_blue_logo.png`}
          alt="EquiServe"
          className="id-card-logo"
        />
      </div>
      <div className="id-card-sub">TEMPORARY ID</div>
      <div className="id-card-body">
        <div className="id-card-photo">
          {employee.photo_url ? (
            <img src={mediaUrl(employee.photo_url) || ""} alt="Photo" />
          ) : (
            <span className="id-card-photo-placeholder">PHOTO</span>
          )}
        </div>
        <div className="id-card-details">
          <div className="id-card-signature">
            {employee.signature_url ? (
              <img
                src={mediaUrl(employee.signature_url) || ""}
                alt="Signature"
              />
            ) : (
              <span className="id-card-signature-placeholder">Signature</span>
            )}
          </div>
          <div className="id-card-name">{employee.name}</div>
          <div className="id-card-eid">EID No. {employee.eid}</div>
        </div>
      </div>
    </div>
  );

  const IDCardBack = ({ employee }: { employee: Employee }) => (
    <div className="id-card-print id-card-back">
      <div className="id-card-qr-label">
        Scan below QR for Emergency Contact Number:
      </div>
      <div className="id-card-qr">
        {employee.qr_code ? (
          <img src={mediaUrl(employee.qr_code) || ""} alt="QR Code" />
        ) : (
          <div className="id-card-qr-placeholder">QR Code</div>
        )}
      </div>
      <div className="id-card-company">
        <div className="id-card-company-name">Equicom Services, Inc.</div>
        <div className="id-card-company-address">
          3308 EQUICOM CENTER BLDG. ZAPOTE STREET
          <br />
          BRGY. STA CRUZ, MAKATI CITY 1205
        </div>
        <div className="id-card-company-contact">
          Contact Number: (632) 8548 4766
          Website: www.equicomservices.com
        </div>
        <div className="id-card-loss-contact">
          In case of loss, please call:{" "}
          {employee.Department?.contact_number || "N/A"}
        </div>
      </div>
      <div className="id-card-signatory">
        <div className="id-card-signatory-signature">
          <img src={`${import.meta.env.BASE_URL}BossHope_Signature.png`} alt="Authorized Signature" />
        </div>
        <div className="id-card-signatory-line"></div>
        <div className="id-card-signatory-name">Hope Yuson</div>
        <div className="id-card-signatory-label">Authorized Signatory</div>
      </div>
    </div>
  );

  const paginatedEmployees: Employee[][] = [];
  for (let i = 0; i < employees.length; i += idsPerPage) {
    paginatedEmployees.push(employees.slice(i, i + idsPerPage));
  }

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 print:hidden">
        <div className="bg-white rounded-xl shadow-modal w-full max-w-4xl max-h-[90vh] flex flex-col">
          <div className="flex items-center justify-between p-4 border-b border-gray-100 flex-shrink-0">
            <div>
              <h2 className="text-lg font-semibold text-gray-800">
                {readOnly ? "ID Preview" : "Print Preview"}
              </h2>
              <p className="text-sm text-gray-500">
                {employees.length} ID{employees.length > 1 ? "s" : ""} ·{" "}
                {totalPages} page{totalPages > 1 ? "s" : ""}
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-1 text-gray-400 hover:text-gray-600 transition"
            >
              <X className="w-5 h-5" strokeWidth={2} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-6 bg-gray-50">
            <div className="flex flex-col gap-8 items-center">
              {currentEmployees.map((emp) => (
                <div key={emp.id} className="flex flex-col gap-4 items-center">
                  <div className="flex gap-4 justify-center">
                    <IDCardFront employee={emp} />
                    <IDCardBack employee={emp} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between p-4 border-t border-gray-100 flex-shrink-0">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                <ChevronLeft
                  className="w-4 h-4 text-gray-500"
                  strokeWidth={2}
                />
              </button>
              <span className="text-sm text-gray-500">
                Page {currentPage} of {totalPages}
              </span>
              <button
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                disabled={currentPage === totalPages}
                className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                <ChevronRight
                  className="w-4 h-4 text-gray-500"
                  strokeWidth={2}
                />
              </button>
            </div>
            {!readOnly && (
              <button
                onClick={handlePrint}
                className="flex items-center gap-2 px-6 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-dark transition-colors"
              >
                <Printer className="w-4 h-4" strokeWidth={2} />
                Print
              </button>
            )}
          </div>
        </div>
      </div>

      {!readOnly && (
        <div id="print-area">
          {paginatedEmployees.map((pageEmployees, pageIndex) => (
            <div key={pageIndex} className="id-page">
              {pageEmployees.map((emp) => (
                <div key={emp.id} className="id-row">
                  <IDCardFront employee={emp} />
                  <IDCardBack employee={emp} />
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </>
  );
};

export default PrintPreview;
