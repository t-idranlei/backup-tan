import React, { useRef, useState } from "react";
import SignatureCanvas from "react-signature-canvas";
import { Eraser, Check, RefreshCw } from "lucide-react";

interface SignaturePadProps {
  onSave: (dataUrl: string) => void;
  signature: string | null;
  onClear: () => void;
}

const SignaturePad: React.FC<SignaturePadProps> = ({
  onSave,
  signature,
  onClear,
}) => {
  const sigCanvas = useRef<SignatureCanvas>(null);
  const [isEmpty, setIsEmpty] = useState(true);

  const clear = () => {
    sigCanvas.current?.clear();
    setIsEmpty(true);
  };

  const trimCanvas = (canvas: HTMLCanvasElement): string => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return canvas.toDataURL("image/png");

    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = pixels.data;

    let top = canvas.height;
    let bottom = 0;
    let left = canvas.width;
    let right = 0;

    for (let y = 0; y < canvas.height; y++) {
      for (let x = 0; x < canvas.width; x++) {
        const alpha = data[(y * canvas.width + x) * 4 + 3];
        if (alpha > 0) {
          if (y < top) top = y;
          if (y > bottom) bottom = y;
          if (x < left) left = x;
          if (x > right) right = x;
        }
      }
    }

    if (top > bottom || left > right) {
      return canvas.toDataURL("image/png");
    }

    const padding = 5;
    top = Math.max(0, top - padding);
    left = Math.max(0, left - padding);
    bottom = Math.min(canvas.height - 1, bottom + padding);
    right = Math.min(canvas.width - 1, right + padding);

    const trimmedWidth = right - left + 1;
    const trimmedHeight = bottom - top + 1;

    const trimmedCanvas = document.createElement("canvas");
    trimmedCanvas.width = trimmedWidth;
    trimmedCanvas.height = trimmedHeight;

    const trimmedCtx = trimmedCanvas.getContext("2d");
    if (!trimmedCtx) return canvas.toDataURL("image/png");

    trimmedCtx.drawImage(
      canvas,
      left,
      top,
      trimmedWidth,
      trimmedHeight,
      0,
      0,
      trimmedWidth,
      trimmedHeight
    );

    return trimmedCanvas.toDataURL("image/png");
  };

  const save = () => {
    if (!sigCanvas.current) return;
    if (sigCanvas.current.isEmpty()) return;

    try {
      const canvas = sigCanvas.current.getCanvas();
      const dataUrl = trimCanvas(canvas);

      if (dataUrl) {
        onSave(dataUrl);
      }
    } catch (error) {
      console.error("Error saving signature:", error);
    }
  };

  const handleRetake = () => {
    onClear();
    setIsEmpty(true);
    setTimeout(() => {
      sigCanvas.current?.clear();
    }, 100);
  };

  if (signature) {
    return (
      <div className="flex flex-col h-full space-y-2">
        <div className="relative flex-1 bg-white rounded-xl border-2 border-green-500 p-2 flex items-center justify-center min-h-[80px]">
          <img
            src={signature}
            alt="Signature"
            className="max-w-full max-h-full object-contain"
          />
          <div className="absolute top-1 right-1 bg-green-500 text-white p-1 rounded-full">
            <Check className="w-3 h-3" strokeWidth={3} />
          </div>
        </div>
        <div className="flex justify-center flex-shrink-0">
          <button
            type="button"
            onClick={handleRetake}
            className="flex items-center gap-1 px-3 py-1.5 text-xs text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition"
          >
            <RefreshCw className="w-3 h-3" strokeWidth={2} />
            Retake
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full space-y-2">
      <div className="relative flex-1 bg-white rounded-xl border-2 border-dashed border-gray-300 overflow-hidden min-h-[80px]">
        <SignatureCanvas
          ref={sigCanvas}
          penColor="#1e293b"
          minWidth={1}
          maxWidth={3}
          canvasProps={{
            width: 500,
            height: 200,
            className: "w-full h-full cursor-crosshair",
            style: {
              touchAction: "none",
              width: "100%",
              height: "100%",
            },
          }}
          onBegin={() => {
            setIsEmpty(false);
          }}
        />
        {isEmpty && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <p className="text-xs text-gray-400">Sign here</p>
          </div>
        )}
      </div>

      <div className="flex gap-2 justify-center flex-shrink-0">
        <button
          type="button"
          onClick={clear}
          disabled={isEmpty}
          className="flex items-center gap-1 px-3 py-1.5 text-xs text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Eraser className="w-3 h-3" strokeWidth={2} />
          Clear
        </button>
        <button
          type="button"
          onClick={save}
          disabled={isEmpty}
          className="flex items-center gap-1 px-3 py-1.5 text-xs text-white bg-primary hover:bg-primary-dark rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Check className="w-3 h-3" strokeWidth={2} />
          Accept
        </button>
      </div>
    </div>
  );
};

export default SignaturePad;