import { useState, useRef, useEffect } from "react";
import { Camera, X, Scan, Keyboard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
  const [showManualInput, setShowManualInput] = useState(false);
  const [manualBarcode, setManualBarcode] = useState("");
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

      // Try with back camera first, fallback to any camera
      let constraints = {
        video: {
          facingMode: { ideal: "environment" }, // Use back camera on mobile
          width: { ideal: 1280, min: 480 },
          height: { ideal: 720, min: 320 }
        }
      };

      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia(constraints);
      } catch (backCameraError) {
        console.log("Back camera failed, trying any camera:", backCameraError);
        // Fallback to any available camera
        constraints = {
          video: {
            facingMode: { ideal: "user" }, // front camera as fallback
            width: { ideal: 1280, min: 480 },
            height: { ideal: 720, min: 320 }
          }
        };
        stream = await navigator.mediaDevices.getUserMedia(constraints);
      }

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
    
    if (!video || !canvas) {
      console.error("Video or canvas not found");
      setDebugInfo("Camera initialization error");
      return;
    }

    const context = canvas.getContext("2d");
    if (!context) {
      console.error("Canvas context not available");
      setDebugInfo("Canvas error");
      return;
    }

    const scanFrame = () => {
      if (video.readyState === video.HAVE_ENOUGH_DATA) {
        const { videoWidth, videoHeight } = video;
        
        if (videoWidth === 0 || videoHeight === 0) {
          setDebugInfo("Waiting for video dimensions...");
          animationRef.current = requestAnimationFrame(scanFrame);
          return;
        }

        canvas.width = videoWidth;
        canvas.height = videoHeight;
        context.drawImage(video, 0, 0, videoWidth, videoHeight);
        
        const imageData = context.getImageData(0, 0, videoWidth, videoHeight);
        scanCountRef.current++;
        
        // Enhanced debugging
        if (scanCountRef.current % 60 === 0) {
          console.log(`Scanning frame ${scanCountRef.current}, dimensions: ${videoWidth}x${videoHeight}`);
          setDebugInfo(`Scanning... (${scanCountRef.current} frames, ${videoWidth}x${videoHeight})`);
        }
        
        // Try multiple detection approaches with different options
        let code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: "dontInvert",
        });
        
        if (!code) {
          // Try with inversion
          code = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: "attemptBoth",
          });
        }
        
        if (!code) {
          // Try with more aggressive scanning options
          code = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: "attemptBoth",
          });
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
        setDebugInfo(`Camera loading... (readyState: ${video.readyState})`);
      }
      
      animationRef.current = requestAnimationFrame(scanFrame);
    };

    // Wait for video to be ready before starting
    if (video.readyState >= video.HAVE_ENOUGH_DATA) {
      scanFrame();
    } else {
      const onVideoReady = () => {
        console.log("Video ready, starting scan");
        scanFrame();
        video.removeEventListener("loadeddata", onVideoReady);
      };
      video.addEventListener("loadeddata", onVideoReady);
    }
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
          ) : !isScanning && !showManualInput ? (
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
                onClick={() => setShowManualInput(true)}
                className="w-full"
              >
                <Keyboard className="w-4 h-4 mr-2" />
                Enter Barcode Manually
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
          ) : showManualInput ? (
            <div className="space-y-4">
              <div className="text-center text-slate-600 text-sm">
                Enter the barcode number manually
              </div>
              <Input
                type="text"
                placeholder="Enter barcode (e.g., 123456789012)"
                value={manualBarcode}
                onChange={(e) => setManualBarcode(e.target.value)}
                className="text-center font-mono"
              />
              <div className="flex gap-2">
                <Button 
                  onClick={() => {
                    if (manualBarcode.trim()) {
                      onScanResult(manualBarcode.trim());
                      onClose();
                    }
                  }}
                  disabled={!manualBarcode.trim()}
                  className="flex-1"
                >
                  Submit
                </Button>
                <Button 
                  variant="outline"
                  onClick={() => setShowManualInput(false)}
                  className="flex-1"
                >
                  Back to Camera
                </Button>
              </div>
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