import React, { useRef, useState, useEffect } from "react";
import SignatureCanvas from "react-signature-canvas";
import trimCanvas from "trim-canvas";
import toast from "react-hot-toast";
import { Pen, Upload, Trash2, Save } from "lucide-react";
import {
  uploadSignature,
  deleteSignature,
} from "../../api/settings";
import { mediaUrl } from "../../api/media";

interface SignaturePadProps {
  initialUrl: string | null;
  onUpdate: (newUrl: string | null) => void;
}

type Mode = "draw" | "upload";

const SignaturePad: React.FC<SignaturePadProps> = ({ initialUrl, onUpdate }) => {
  const sigCanvasRef = useRef<SignatureCanvas | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [mode, setMode] = useState<Mode>("draw");
  const [previewUrl, setPreviewUrl] = useState<string | null>(initialUrl);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadPreview, setUploadPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [clearing, setClearing] = useState(false);

  useEffect(() => {
    setPreviewUrl(initialUrl);
  }, [initialUrl]);

  const handleClearCanvas = () => {
    sigCanvasRef.current?.clear();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }

    setUploadFile(file);
    const url = URL.createObjectURL(file);
    setUploadPreview(url);
  };

  const canvasToBlob = (): Promise<Blob | null> => {
    return new Promise((resolve) => {
      const canvas = sigCanvasRef.current?.getCanvas();
      if (!canvas) return resolve(null);

      trimCanvas(canvas);

      canvas.toBlob((blob) => resolve(blob), "image/png");
    });
  };

  const handleSave = async () => {
    try {
      setSaving(true);

      let blob: Blob | File | null = null;

      if (mode === "draw") {
        if (sigCanvasRef.current?.isEmpty()) {
          toast.error("Please draw your signature first");
          setSaving(false);
          return;
        }
        blob = await canvasToBlob();
      } else {
        if (!uploadFile) {
          toast.error("Please select an image to upload");
          setSaving(false);
          return;
        }
        blob = uploadFile;
      }

      if (!blob) {
        toast.error("Failed to prepare signature");
        setSaving(false);
        return;
      }

      const res = await uploadSignature(blob);
      const newUrl = res.data.signature_url;
      setPreviewUrl(newUrl);
      onUpdate(newUrl);
      toast.success("Signature saved");

      sigCanvasRef.current?.clear();
      setUploadFile(null);
      setUploadPreview(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (error) {
      console.error("Error saving signature:", error);
      toast.error("Failed to save signature");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!previewUrl) return;
    if (!window.confirm("Remove your signature?")) return;

    try {
      setClearing(true);
      await deleteSignature();
      setPreviewUrl(null);
      onUpdate(null);
      toast.success("Signature removed");
    } catch (error) {
      console.error("Error deleting signature:", error);
      toast.error("Failed to remove signature");
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
      <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold text-gray-400 tracking-wider uppercase mb-1">
            Department Head
          </p>
          <h2 className="text-lg font-semibold text-gray-800">Official signature</h2>
          <p className="text-sm text-gray-500 mt-1">
            Your signature will be embedded on all temporary IDs issued under your department.
          </p>
        </div>
        <span className="text-xs font-medium bg-amber-100 text-amber-700 px-3 py-1 rounded-full whitespace-nowrap">
          Department Head only
        </span>
      </div>

      <div className="p-6 space-y-5">
        {previewUrl && (
          <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
            <p className="text-xs font-medium text-gray-500 mb-2">Current signature</p>
            <img
              src={mediaUrl(previewUrl) || ""}
              alt="Current signature"
              className="max-h-24 object-contain"
            />
          </div>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setMode("draw")}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border transition ${
              mode === "draw"
                ? "bg-primary text-white border-primary"
                : "bg-white text-gray-600 border-gray-200 hover:border-primary/50"
            }`}
          >
            <Pen className="w-4 h-4" />
            Draw
          </button>
          <button
            type="button"
            onClick={() => setMode("upload")}
            className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border transition ${
              mode === "upload"
                ? "bg-primary text-white border-primary"
                : "bg-white text-gray-600 border-gray-200 hover:border-primary/50"
            }`}
          >
            <Upload className="w-4 h-4" />
            Upload
          </button>
        </div>

        {mode === "draw" && (
          <div className="border-2 border-dashed border-gray-200 rounded-lg overflow-hidden">
            <SignatureCanvas
              ref={sigCanvasRef}
              penColor="black"
              canvasProps={{
                className: "w-full h-40 bg-gray-50 cursor-crosshair",
              }}
            />
          </div>
        )}

        {mode === "upload" && (
          <div className="space-y-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg"
              onChange={handleFileChange}
              className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-primary/10 file:text-primary hover:file:bg-primary/20"
            />
            {uploadPreview && (
              <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                <p className="text-xs font-medium text-gray-500 mb-2">Preview</p>
                <img
                  src={uploadPreview}
                  alt="Upload preview"
                  className="max-h-24 object-contain"
                />
              </div>
            )}
          </div>
        )}

        <div className="flex items-center gap-2 pt-2">
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-dark transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Save className="w-4 h-4" />
            {saving ? "Saving..." : "Save signature"}
          </button>

          {mode === "draw" && (
            <button
              type="button"
              onClick={handleClearCanvas}
              className="px-5 py-2.5 bg-white text-gray-600 text-sm font-medium rounded-lg border border-gray-200 hover:bg-gray-50 transition"
            >
              Clear
            </button>
          )}

          {previewUrl && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={clearing}
              className="flex items-center gap-2 px-5 py-2.5 bg-white text-red-600 text-sm font-medium rounded-lg border border-red-200 hover:bg-red-50 transition disabled:opacity-50"
            >
              <Trash2 className="w-4 h-4" />
              {clearing ? "Removing..." : "Remove"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default SignaturePad;