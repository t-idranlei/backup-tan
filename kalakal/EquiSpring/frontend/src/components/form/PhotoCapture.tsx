import React, { useRef, useState, useCallback } from "react";
import Webcam from "react-webcam";
import { Camera, RefreshCw, Check, X, Upload, Image as ImageIcon } from "lucide-react";

interface PhotoCaptureProps {
  onCapture: (dataUrl: string) => void;
  capturedPhoto: string | null;
  onClear: () => void;
}

const PhotoCapture: React.FC<PhotoCaptureProps> = ({
  onCapture,
  capturedPhoto,
  onClear,
}) => {
  const webcamRef = useRef<Webcam>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [mode, setMode] = useState<"capture" | "upload">("capture");
  const [error, setError] = useState<string | null>(null);

  const videoConstraints = {
    width: 720,
    height: 720,
    facingMode: "user",
  };

  const handleCapture = useCallback(() => {
    if (webcamRef.current) {
      const imageSrc = webcamRef.current.getScreenshot();
      if (imageSrc) {
        onCapture(imageSrc);
        setIsCameraOn(false);
      }
    }
  }, [webcamRef, onCapture]);

  const handleStartCamera = () => {
    setError(null);
    setIsCameraOn(true);
  };

  const handleRetake = () => {
    onClear();
    if (mode === "capture") {
      setIsCameraOn(true);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Please select an image file");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("File size must be less than 5MB");
      return;
    }

    setError(null);
    const reader = new FileReader();
    reader.onloadend = () => {
      onCapture(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const switchMode = (newMode: "capture" | "upload") => {
    setMode(newMode);
    setError(null);
    setIsCameraOn(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  if (capturedPhoto) {
    return (
      <div className="space-y-4">
        <div className="relative w-full max-w-md mx-auto">
          <img
            src={capturedPhoto}
            alt="Captured"
            className="w-full aspect-square object-cover rounded-xl border-2 border-green-500"
          />
          <div className="absolute top-2 right-2 bg-green-500 text-white p-1.5 rounded-full">
            <Check className="w-4 h-4" strokeWidth={3} />
          </div>
        </div>
        <div className="flex gap-3 justify-center">
          <button
            type="button"
            onClick={handleRetake}
            className="flex items-center gap-2 px-4 py-2 text-sm text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition"
          >
            <RefreshCw className="w-4 h-4" strokeWidth={2} />
            Retake
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2 justify-center">
        <button
          type="button"
          onClick={() => switchMode("capture")}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition ${
            mode === "capture"
              ? "bg-primary text-white"
              : "bg-gray-100 text-gray-600 hover:bg-gray-200"
          }`}
        >
          <Camera className="w-4 h-4" strokeWidth={2} />
          Capture
        </button>
        <button
          type="button"
          onClick={() => switchMode("upload")}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition ${
            mode === "upload"
              ? "bg-primary text-white"
              : "bg-gray-100 text-gray-600 hover:bg-gray-200"
          }`}
        >
          <Upload className="w-4 h-4" strokeWidth={2} />
          Upload
        </button>
      </div>

      <div className="relative w-full max-w-md mx-auto aspect-square bg-gray-100 rounded-xl overflow-hidden border-2 border-dashed border-gray-300">
        {mode === "capture" ? (
          isCameraOn ? (
            <>
              <Webcam
                ref={webcamRef}
                audio={false}
                screenshotFormat="image/jpeg"
                videoConstraints={videoConstraints}
                className="w-full h-full object-cover"
                onUserMediaError={() => {
                  setError("Cannot access camera. Please check permissions.");
                  setIsCameraOn(false);
                }}
              />
              <div className="absolute bottom-4 left-0 right-0 flex justify-center">
                <button
                  type="button"
                  onClick={handleCapture}
                  className="w-16 h-16 bg-white rounded-full border-4 border-primary shadow-lg hover:scale-105 transition"
                />
              </div>
            </>
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
              <Camera className="w-12 h-12 text-gray-400" strokeWidth={1.5} />
              <p className="text-sm text-gray-500 text-center px-4">
                Center your face in the frame
              </p>
              <button
                type="button"
                onClick={handleStartCamera}
                className="px-6 py-2.5 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-dark transition flex items-center gap-2"
              >
                <Camera className="w-4 h-4" strokeWidth={2} />
                Open Camera
              </button>
            </div>
          )
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-4">
            <ImageIcon className="w-12 h-12 text-gray-400" strokeWidth={1.5} />
            <p className="text-sm text-gray-500 text-center px-4">
              Upload a 2x2 ID photo
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-6 py-2.5 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-dark transition flex items-center gap-2"
            >
              <Upload className="w-4 h-4" strokeWidth={2} />
              Choose File
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-center gap-2 justify-center text-sm text-red-500">
          <X className="w-4 h-4" strokeWidth={2} />
          {error}
        </div>
      )}

      <p className="text-xs text-gray-400 text-center">
        {mode === "capture"
          ? "Make sure your face is well-lit and centered"
          : "Use a clear 2x2 photo with white background"}
      </p>
    </div>
  );
};

export default PhotoCapture;