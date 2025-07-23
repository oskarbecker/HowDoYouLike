import { useState, useRef, useEffect } from "react";
import { Camera, X, Scan, Keyboard, Flashlight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";

interface HybridScannerProps {
  onScanResult: (barcode: string) => void;
  onClose: () => void;
}

export function HybridScanner({ onScanResult, onClose }: HybridScannerProps) {
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [debugInfo, setDebugInfo] = useState<string>("Ready to scan");
  const [showManualInput, setShowManualInput] = useState(false);
  const [manualBarcode, setManualBarcode] = useState("");
  const [torchEnabled, setTorchEnabled] = useState(false);
  const [scannerType, setScannerType] = useState<'zxing' | 'jsqr' | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const readerRef = useRef<any>(null);
  const animationRef = useRef<number | null>(null);
  const { toast } = useToast();

  // Try ZXing first, fallback to jsQR
  const tryZXingScanner = async () => {
    try {
      const { BrowserMultiFormatReader, NotFoundException } = await import("@zxing/library");
      
      if (!videoRef.current) {
        throw new Error("Video element not ready");
      }

      const reader = new BrowserMultiFormatReader();
      readerRef.current = reader;

      setDebugInfo("Using ZXing scanner...");
      
      const videoInputDevices = await reader.listVideoInputDevices();
      if (!videoInputDevices.length) {
        throw new Error("No cameras found");
      }

      let selectedDeviceId = videoInputDevices[0]?.deviceId;
      for (const device of videoInputDevices) {
        if (device.label.toLowerCase().includes('back') || 
            device.label.toLowerCase().includes('environment')) {
          selectedDeviceId = device.deviceId;
          break;
        }
      }

      await reader.decodeFromVideoDevice(selectedDeviceId, videoRef.current, (result, error) => {
        if (result) {
          const code = result.getText();
          // Accept wider range of barcode lengths - some products have shorter codes
          if (code && code.length >= 6 && code.match(/^\d+$/)) {
            handleBarcodeDetected(code, 'ZXing');
          } else if (code) {
            setDebugInfo(`Found: ${code} (${code.length} chars) - checking...`);
            // Still try with non-numeric codes in case they're valid
            if (code.length >= 8) {
              handleBarcodeDetected(code, 'ZXing');
            }
          }
        }
        
        if (error && !(error.name === 'NotFoundException')) {
          setDebugInfo(`Scanning... (${error.name})`);
        }
      });

      setScannerType('zxing');
      setDebugInfo("ZXing scanner active - point at barcode");
      return true;

    } catch (error) {
      console.log("ZXing failed, trying jsQR:", error);
      return false;
    }
  };

  const tryJsQRScanner = async () => {
    try {
      const jsQR = (await import("jsqr")).default;
      
      if (!videoRef.current || !canvasRef.current) {
        throw new Error("Video/canvas elements not ready");
      }

      // Start camera stream manually for jsQR with enhanced constraints
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1920, max: 1920, min: 640 },
          height: { ideal: 1080, max: 1080, min: 480 },
          frameRate: { ideal: 30, min: 15 },
          focusMode: { ideal: "continuous" },
          exposureMode: { ideal: "continuous" },
          whiteBalanceMode: { ideal: "continuous" }
        }
      });

      streamRef.current = stream;
      videoRef.current.srcObject = stream;
      await videoRef.current.play();

      const scanWithJsQR = () => {
        if (!videoRef.current || !canvasRef.current) return;

        const video = videoRef.current;
        const canvas = canvasRef.current;
        const context = canvas.getContext("2d");

        if (video.readyState === video.HAVE_ENOUGH_DATA && context) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          context.drawImage(video, 0, 0, canvas.width, canvas.height);
          
          const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
          
          // Try multiple scanning approaches for better detection
          const scanOptions = [
            { inversionAttempts: "attemptBoth" },
            { inversionAttempts: "invertFirst" },
            { inversionAttempts: "dontInvert" }
          ];

          for (const options of scanOptions) {
            const code = jsQR(imageData.data, imageData.width, imageData.height, options);
            
            // Accept numeric codes 6+ chars or any codes 8+ chars
            if (code && ((code.data.length >= 6 && code.data.match(/^\d+$/)) || code.data.length >= 8)) {
              handleBarcodeDetected(code.data, 'jsQR');
              return;
            } else if (code && code.data.length >= 4) {
              setDebugInfo(`jsQR found: ${code.data} (${code.data.length} chars) - checking...`);
            }
          }
          
          // Update scanning status
          setDebugInfo("jsQR scanning...");
        }

        animationRef.current = requestAnimationFrame(scanWithJsQR);
      };

      scanWithJsQR();
      setScannerType('jsqr');
      setDebugInfo("jsQR scanner active - point at barcode");
      return true;

    } catch (error) {
      console.log("jsQR also failed:", error);
      return false;
    }
  };

  const handleBarcodeDetected = (code: string, scanner: string) => {
    console.log(`Barcode detected by ${scanner}:`, code);
    setDebugInfo(`Found: ${code}`);
    toast({
      title: "Barcode Detected",
      description: `Found: ${code} (${scanner})`,
    });
    onScanResult(code);
    stopScanner();
    onClose();
  };

  const startScanner = async () => {
    try {
      setError(null);
      setIsScanning(true);
      setDebugInfo("Initializing scanner...");

      // Small delay to ensure video element is rendered
      await new Promise(resolve => setTimeout(resolve, 100));

      // Try ZXing first, then jsQR as fallback
      let success = await tryZXingScanner();
      if (!success) {
        setDebugInfo("ZXing failed, trying jsQR...");
        success = await tryJsQRScanner();
      }

      if (!success) {
        throw new Error("Both ZXing and jsQR scanners failed to initialize");
      }

      // Store stream reference for torch
      if (videoRef.current?.srcObject) {
        streamRef.current = videoRef.current.srcObject as MediaStream;
      }

    } catch (err: any) {
      console.error("All scanners failed:", err);
      setError(`Scanner initialization failed: ${err.message}`);
      setIsScanning(false);
      setDebugInfo("All scanners failed to start");
    }
  };

  const stopScanner = () => {
    try {
      // Stop ZXing
      if (readerRef.current && scannerType === 'zxing') {
        readerRef.current.reset();
      }

      // Stop jsQR animation
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
      }

      // Stop camera stream
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }

      readerRef.current = null;
      setIsScanning(false);
      setTorchEnabled(false);
      setScannerType(null);
      setDebugInfo("Scanner stopped");
    } catch (err) {
      console.error("Error stopping scanner:", err);
    }
  };

  const toggleTorch = async () => {
    if (streamRef.current) {
      const videoTrack = streamRef.current.getVideoTracks()[0];
      if (videoTrack?.getCapabilities) {
        const capabilities = videoTrack.getCapabilities() as any;
        if (capabilities.torch) {
          try {
            await videoTrack.applyConstraints({
              advanced: [{ torch: !torchEnabled } as any]
            });
            setTorchEnabled(!torchEnabled);
          } catch (err) {
            console.log("Torch not supported");
          }
        }
      }
    }
  };

  useEffect(() => {
    return () => stopScanner();
  }, []);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <CardTitle className="flex items-center gap-2">
            <Scan className="w-5 h-5" />
            Smart Scanner
          </CardTitle>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </CardHeader>
        
        <CardContent className="space-y-4">
          {error ? (
            <div className="text-center space-y-4">
              <div className="text-red-500 text-sm">{error}</div>
              <Button onClick={startScanner} className="w-full">
                <Camera className="w-4 h-4 mr-2" />
                Try Again
              </Button>
            </div>
          ) : !isScanning && !showManualInput ? (
            <div className="text-center space-y-4">
              <div className="text-slate-600 text-sm">
                Smart scanner tries ZXing first, falls back to jsQR if needed
              </div>
              <Button onClick={startScanner} className="w-full">
                <Camera className="w-4 h-4 mr-2" />
                Start Smart Scanner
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
                  Back to Scanner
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
                  autoPlay
                />
                <canvas
                  ref={canvasRef}
                  className="hidden"
                />
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className={`w-48 h-24 border-2 border-solid rounded-lg opacity-90 shadow-lg ${
                    scannerType === 'zxing' ? 'border-blue-500' : 'border-green-500'
                  }`}>
                    <div className={`absolute -top-6 left-1/2 transform -translate-x-1/2 text-white text-xs px-2 py-1 rounded ${
                      scannerType === 'zxing' ? 'bg-blue-500' : 'bg-green-500'
                    }`}>
                      {scannerType === 'zxing' ? 'ZXing Active' : 'jsQR Active'}
                    </div>
                    <div className="absolute inset-0 overflow-hidden rounded-lg">
                      <div className={`absolute w-full h-0.5 animate-pulse ${
                        scannerType === 'zxing' ? 'bg-blue-400' : 'bg-green-400'
                      }`}></div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="text-center space-y-2">
                <div className="text-sm text-slate-600">
                  Point your camera at a barcode
                </div>
                <div className="text-xs text-slate-500">
                  {debugInfo}
                </div>
                <div className="text-xs text-slate-400">
                  Tips: Hold steady, ensure good lighting, try different angles
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    onClick={toggleTorch}
                    className="flex-1"
                  >
                    <Flashlight className={`w-4 h-4 mr-2 ${torchEnabled ? 'text-yellow-500' : ''}`} />
                    {torchEnabled ? 'Flash Off' : 'Flash On'}
                  </Button>
                  <Button 
                    variant="outline" 
                    onClick={() => {
                      stopScanner();
                      setShowManualInput(true);
                    }}
                    className="flex-1"
                  >
                    <Keyboard className="w-4 h-4 mr-2" />
                    Manual
                  </Button>
                </div>
                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    onClick={() => {
                      stopScanner();
                      startScanner();
                    }}
                    className="flex-1"
                  >
                    Retry Scanner
                  </Button>
                  <Button 
                    variant="outline" 
                    onClick={() => {
                      onScanResult("123456789012");
                      stopScanner();
                      onClose();
                    }}
                    className="flex-1"
                  >
                    Test Sample
                  </Button>
                </div>
                <Button 
                  variant="outline" 
                  onClick={() => { 
                    stopScanner(); 
                    onClose(); 
                  }}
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