import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { User, MapPin, Phone, UserCheck, Send, Sprout, ArrowRight } from "lucide-react";
import toast from "react-hot-toast";
import PhotoCapture from "../components/form/PhotoCapture";
import SignaturePad from "../components/form/SignaturePad";
import api from "../api/axios";

interface Department {
  id: number;
  name: string;
  code: string;
}

interface FormData {
  name: string;
  department_id: string;
  emergency_person: string;
  emergency_contact: string;
}

const EmployeeRegistration: React.FC = () => {
  const navigate = useNavigate();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<FormData>({
    name: "",
    department_id: "",
    emergency_person: "",
    emergency_contact: "",
  });
  const [photo, setPhoto] = useState<string | null>(null);
  const [signature, setSignature] = useState<string | null>(null);

  const today = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  useEffect(() => {
    fetchDepartments();
  }, []);

  const fetchDepartments = async () => {
    try {
      const response = await api.get("/departments");
      setDepartments(response.data.data || []);
    } catch (error) {
      console.error("Error fetching departments:", error);
      setDepartments([
        { id: 1, name: "Binondo", code: "BIN" },
        { id: 2, name: "Cebu", code: "CEB" },
        { id: 3, name: "Zapote", code: "ZAP" },
        { id: 4, name: "Legazpi", code: "LEG" },
      ]);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const compressImage = (
    dataUrl: string,
    maxSize: number,
    quality: number
  ): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxSize) {
            height = (height * maxSize) / width;
            width = maxSize;
          }
        } else {
          if (height > maxSize) {
            width = (width * maxSize) / height;
            height = maxSize;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas context not available"));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (blob) resolve(blob);
            else reject(new Error("Compression failed"));
          },
          "image/jpeg",
          quality
        );
      };
      img.onerror = reject;
      img.src = dataUrl;
    });
  };

  const compressSignature = (
    dataUrl: string,
    maxWidth: number
  ): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;

        if (width > maxWidth) {
          height = (height * maxWidth) / width;
          width = maxWidth;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas context not available"));
          return;
        }
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (blob) resolve(blob);
            else reject(new Error("Compression failed"));
          },
          "image/png",
          0.9
        );
      };
      img.onerror = reject;
      img.src = dataUrl;
    });
  };

  const validateForm = (): boolean => {
    if (!formData.name.trim()) {
      toast.error("Please enter your full name");
      return false;
    }
    if (!formData.department_id) {
      toast.error("Please select a site");
      return false;
    }
    if (!formData.emergency_person.trim()) {
      toast.error("Please enter emergency contact person");
      return false;
    }
    if (!formData.emergency_contact.trim()) {
      toast.error("Please enter emergency contact number");
      return false;
    }
    if (!photo) {
      toast.error("Please capture or upload your photo");
      return false;
    }
    if (!signature) {
      toast.error("Please provide your signature");
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    setLoading(true);

    try {
      const submitData = new FormData();
      submitData.append("name", formData.name);
      submitData.append("department_id", formData.department_id);
      submitData.append("emergency_person", formData.emergency_person);
      submitData.append("emergency_contact", formData.emergency_contact);

      const photoBlob = await compressImage(photo!, 500, 0.8);
      const signatureBlob = await compressSignature(signature!, 400);

      submitData.append("photo", photoBlob, "photo.jpg");
      submitData.append("signature", signatureBlob, "signature.png");

      const response = await api.post("/employees/register", submitData, {
        headers: { "Content-Type": "multipart/form-data" },
        timeout: 300000,
      });

      const employee = response.data.data;

      const selectedDept = departments.find(
        (d) => String(d.id) === String(formData.department_id)
      );

      const employeeWithDept = {
        ...employee,
        Department: selectedDept
          ? {
              id: selectedDept.id,
              name: selectedDept.name,
              code: selectedDept.code,
            }
          : employee.Department || null,
      };

      toast.success(`Registration successful! EID: ${employee.eid}`);

      navigate("/registration-success", {
        state: { employee: employeeWithDept },
      });
    } catch (error: any) {
      console.error("Registration error:", error);
      toast.error(
        error.response?.data?.message || "Registration failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-screen flex flex-col bg-gradient-to-br from-blue-50 to-blue-100 overflow-hidden">
      <header className="flex-shrink-0 bg-white border-b border-gray-200 px-6 py-3">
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
            ADMIN LOGIN
            <ArrowRight className="w-3 h-3" strokeWidth={2} />
          </Link>
        </div>
      </header>

      <main className="flex-1 overflow-hidden px-4 py-3">
        <div className="max-w-7xl mx-auto h-full flex flex-col gap-3">
          <div className="flex-shrink-0 flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 bg-primary rounded-lg">
              <UserCheck className="w-5 h-5 text-white" strokeWidth={2} />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-gray-800">
                Company Temporary ID Form
              </h1>
              <p className="text-xs text-gray-500">
                Fill out all fields to register for your temporary ID
              </p>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex-1 grid grid-cols-[35%_65%] gap-2 overflow-hidden"
          >
            <div className="flex flex-col gap-2 overflow-hidden">
              <div className="flex-1 bg-white rounded-xl shadow-card p-4 overflow-hidden flex flex-col">
                <div>
                  <h2 className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider mb-3">
                    Personal Information
                  </h2>

                  <div className="space-y-2.5">
                    <div>
                      <label className="block text-[10px] font-medium text-gray-700 mb-1">
                        Full Name <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <User className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                        <input
                          type="text"
                          name="name"
                          value={formData.name}
                          onChange={handleChange}
                          placeholder="First Name, Middle Initial, Surname"
                          className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-medium text-gray-700 mb-1">
                        Site <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <MapPin className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                        <select
                          name="department_id"
                          value={formData.department_id}
                          onChange={handleChange}
                          className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition bg-white"
                          required
                        >
                          <option value="">Select site</option>
                          {departments.map((dept) => (
                            <option key={dept.id} value={dept.id}>
                              {dept.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center gap-1.5 mb-1">
                        <label className="block text-[10px] font-medium text-gray-700">
                          Date of Hire
                        </label>
                        <span className="text-[9px] font-semibold text-primary bg-primary/10 px-1.5 py-0.5 rounded">
                          AUTO
                        </span>
                      </div>
                      <div className="relative">
                        <User className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                        <input
                          type="text"
                          value={today}
                          readOnly
                          className="w-full pl-9 pr-8 py-2 text-xs border border-gray-200 rounded-lg bg-gray-50 text-gray-500 cursor-not-allowed"
                        />
                        <svg
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={2}
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                          />
                        </svg>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-3 mt-3 border-t border-gray-100">
                  <h2 className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider mb-3">
                    Emergency Contact
                  </h2>

                  <div className="space-y-2.5">
                    <div>
                      <label className="block text-[10px] font-medium text-gray-700 mb-1">
                        Person to Notify <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <UserCheck className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                        <input
                          type="text"
                          name="emergency_person"
                          value={formData.emergency_person}
                          onChange={handleChange}
                          placeholder="Full name"
                          className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-medium text-gray-700 mb-1">
                        Contact Number <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <Phone className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                        <input
                          type="tel"
                          name="emergency_contact"
                          value={formData.emergency_contact}
                          onChange={handleChange}
                          placeholder="0917-123-4567"
                          className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition"
                          required
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-3 mt-3 border-t border-gray-100 flex-1 flex flex-col">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <h2 className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">
                        E-Signature
                      </h2>
                      <p className="text-[9px] text-gray-400 mt-0.5">
                        Use stylus, finger, or mouse
                      </p>
                    </div>
                  </div>
                  <div className="flex-1">
                    <SignaturePad
                      onSave={setSignature}
                      signature={signature}
                      onClear={() => setSignature(null)}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-card p-4 overflow-hidden flex flex-col">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    ID Photo (2x2)
                  </h2>
                  <p className="text-[10px] text-gray-400 mt-0.5">
                    Plain background · Face visible · No hats
                  </p>
                </div>
              </div>
              <div className="flex-1 flex items-center justify-center overflow-hidden">
                <PhotoCapture
                  onCapture={setPhoto}
                  capturedPhoto={photo}
                  onClear={() => setPhoto(null)}
                />
              </div>
            </div>
          </form>

          <div className="flex-shrink-0 flex items-center justify-between">
            <p className="text-xs text-gray-400">
              All information provided must be accurate and complete.
            </p>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={loading}
              className="px-6 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-dark transition-colors disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" strokeWidth={2} />
                  Submit Registration
                </>
              )}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};

export default EmployeeRegistration;