import { useState, useRef, useEffect } from "react";
import { Camera, X, Scan } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import jsQR from "jsqr";

interface BarcodeScannerProps {
  onScanResult: (barcode: string) => void;
  onClose: () => void;
}

export function BarcodeScanner({ onScanResult, onClose }: BarcodeScannerProps) {
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [debugInfo, setDebugInfo] = useState<string>("Ready to scan");
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationRef = useRef<number | null>(null);
  const scanCountRef = useRef<number>(0);
  const { toast } = useToast();

  const startCamera = async () => {
    try {
      setError(null);
      setIsScanning(true);

      // Check if camera is available
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error("Camera access is not supported in this browser");
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "environment", // Use back camera on mobile
          width: { ideal: 1280, min: 640 },
          height: { ideal: 720, min: 480 }
        }
      });

      streamRef.current = stream;
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        startScanning();
      }
    } catch (err) {
      console.error("Camera error:", err);
      setError("Unable to access camera. Please ensure camera permissions are granted.");
      setIsScanning(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
    }
    setIsScanning(false);
  };

  const startScanning = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    
    if (!video || !canvas) return;

    const context = canvas.getContext("2d");
    if (!context) return;

    const scanFrame = () => {
      if (video.readyState === video.HAVE_ENOUGH_DATA) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
        scanCountRef.current++;
        
        // Try multiple detection approaches
        let code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: "dontInvert",
        });
        
        if (!code) {
          // Try with inversion
          code = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: "attemptBoth",
          });
        }
        
        // Update debug info every 30 frames
        if (scanCountRef.current % 30 === 0) {
          setDebugInfo(`Scanning... (${scanCountRef.current} frames)`);
        }
        
        if (code) {
          console.log("Barcode detected:", code.data);
          setDebugInfo(`Found: ${code.data}`);
          toast({
            title: "Barcode Detected",
            description: `Found: ${code.data}`,
          });
          onScanResult(code.data);
          stopCamera();
          onClose();
          return;
        }
      } else {
        setDebugInfo("Waiting for camera...");
      }
      
      animationRef.current = requestAnimationFrame(scanFrame);
    };

    // Start scanning with higher frequency
    scanFrame();
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <CardTitle className="flex items-center gap-2">
            <Scan className="w-5 h-5" />
            Barcode Scanner
          </CardTitle>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </CardHeader>
        
        <CardContent className="space-y-4">
          {error ? (
            <div className="text-center space-y-4">
              <div className="text-red-500 text-sm">{error}</div>
              <Button onClick={startCamera} className="w-full">
                <Camera className="w-4 h-4 mr-2" />
                Try Again
              </Button>
            </div>
          ) : !isScanning ? (
            <div className="text-center space-y-4">
              <div className="text-slate-600 text-sm">
                Position a barcode in front of your camera to scan
              </div>
              <Button onClick={startCamera} className="w-full">
                <Camera className="w-4 h-4 mr-2" />
                Start Camera
              </Button>
              <Button 
                variant="outline" 
                onClick={() => {
                  console.log("Testing with sample barcode");
                  onScanResult("123456789012");
                  onClose();
                }}
                className="w-full"
              >
                Test with Sample Barcode
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="relative">
                <video
                  ref={videoRef}
                  className="w-full h-48 bg-black rounded-lg object-cover"
                  playsInline
                  muted
                />
                <canvas
                  ref={canvasRef}
                  className="hidden"
                />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-48 h-32 border-2 border-white border-dashed rounded-lg opacity-75"></div>
                </div>
              </div>
              <div className="text-center space-y-2">
                <div className="text-sm text-slate-600">
                  Point your camera at a barcode
                </div>
                <div className="text-xs text-slate-500">
                  {debugInfo}
                </div>
              </div>
              <div className="space-y-2">
                <Button 
                  variant="outline" 
                  onClick={() => {
                    // Test with a sample barcode
                    console.log("Testing with sample barcode");
                    onScanResult("123456789012");
                    stopCamera();
                    onClose();
                  }}
                  className="w-full"
                >
                  Test with Sample Barcode
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => { stopCamera(); onClose(); }}
                  className="w-full"
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}