import React, { useEffect, useState } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { CheckCircle, UserPlus, ArrowRight, Sprout, IdCard } from "lucide-react";
import PrintPreview from "../components/print/PrintPreview";
import { type Employee } from "../api/employees";

const RegistrationSuccess: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [showPrintPreview, setShowPrintPreview] = useState(false);
  // Value is only read by commented-out UI below; keep the setter.
  const [, setAutoPrinted] = useState(false);

  useEffect(() => {
    const state = location.state as { employee: Employee } | null;
    if (state?.employee) {
      setEmployee(state.employee);
    } else {
      navigate("/employee-registration");
    }
  }, [location, navigate]);

  const handlePrint = () => {
    setShowPrintPreview(true);
  };

  const handlePrintClose = () => {
    setShowPrintPreview(false);
    setAutoPrinted(true);
  };

  const handleRegisterAnother = () => {
    navigate("/employee-registration");
  };

  if (!employee) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-blue-100">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="mt-4 text-gray-500">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-blue-100 print:hidden">
        <header className="bg-white border-b border-gray-200 px-6 py-3">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex items-center justify-center w-8 h-8 bg-primary rounded-lg">
                <Sprout className="w-4 h-4 text-white" strokeWidth={2} />
              </div>
              <span className="text-lg font-semibold text-gray-800">
                EquiSpring
              </span>
              <span className="text-xs text-gray-400 ml-2">/ ID MANAGEMENT</span>
            </div>
            <Link
              to="/login"
              className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-gray-500 hover:text-primary bg-gray-50 hover:bg-primary/10 rounded-lg transition"
            >
              ADMIN PORTAL
              <ArrowRight className="w-3 h-3" strokeWidth={2} />
            </Link>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center px-4 py-8">
          <div className="w-full max-w-md">
            <div className="bg-white rounded-xl shadow-card p-8 text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mb-4">
                <CheckCircle className="w-8 h-8 text-green-600" strokeWidth={2} />
              </div>

              <h1 className="text-2xl font-semibold text-gray-800 mb-2">
                Registration Complete!
              </h1>
              <p className="text-sm text-gray-500 mb-6">
                Your temporary ID has been successfully registered.
              </p>

              <div className="bg-blue-50 border border-blue-200 rounded-xl p-6 mb-6">
                <p className="text-xs font-semibold text-blue-600 uppercase tracking-wider mb-2">
                  Your EID Number
                </p>
                <p className="text-4xl font-bold text-primary mb-1">
                  {employee.eid}
                </p>
                <p className="text-xs text-gray-500">
                  Please save this number for future reference
                </p>
              </div>

              <div className="bg-gray-50 rounded-lg p-4 mb-6 text-left">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Name:</span>
                    <span className="font-medium text-gray-800">
                      {employee.name}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Site:</span>
                    <span className="font-medium text-gray-800">
                      {employee.Department?.name || "N/A"}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Date of Hire:</span>
                    <span className="font-medium text-gray-800">
                      {employee.date_of_hire
                        ? new Date(employee.date_of_hire).toLocaleDateString()
                        : "N/A"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <button
                  onClick={handlePrint}
                  className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-dark transition-colors shadow-lg"
                >
                  <IdCard className="w-4 h-4" strokeWidth={2} />
                  View ID
                </button>

                <button
                  onClick={handleRegisterAnother}
                  className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-gray-100 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-200 transition-colors"
                >
                  <UserPlus className="w-4 h-4" strokeWidth={2} />
                  Register Another Employee
                </button>
              </div>

              {/* {autoPrinted && (
                // <p className="text-xs text-green-600 mt-4">
                //   ✅ ID has been printed
                // </p>
              )} */}
            </div>

            <p className="mt-6 text-center text-xs text-gray-400">
              EquiSpring v1.0.0
            </p>
          </div>
        </main>
      </div>

      {showPrintPreview && (
        <PrintPreview
          employees={[employee]}
          onClose={handlePrintClose}
          readOnly={true}
        />
      )}
    </>
  );
};

export default RegistrationSuccess;