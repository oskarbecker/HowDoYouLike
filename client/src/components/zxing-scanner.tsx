import { useState, useRef, useEffect } from "react";
import { Camera, X, Scan, Keyboard, Flashlight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { BrowserMultiFormatReader, NotFoundException } from "@zxing/library";

interface ZXingScannerProps {
  onScanResult: (barcode: string) => void;
  onClose: () => void;
}

export function ZXingScanner({ onScanResult, onClose }: ZXingScannerProps) {
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [debugInfo, setDebugInfo] = useState<string>("Ready to scan");
  const [showManualInput, setShowManualInput] = useState(false);
  const [manualBarcode, setManualBarcode] = useState("");
  const [torchEnabled, setTorchEnabled] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const readerRef = useRef<BrowserMultiFormatReader | null>(null);
  const { toast } = useToast();

  const startScanner = async () => {
    try {
      setError(null);
      setIsScanning(true);
      setDebugInfo("Initializing ZXing scanner...");

      // Wait a bit for the video element to be rendered
      await new Promise(resolve => setTimeout(resolve, 100));

      if (!videoRef.current) {
        throw new Error("Video element not found after initialization");
      }

      // Create ZXing reader
      const reader = new BrowserMultiFormatReader();
      readerRef.current = reader;

      console.log("Starting ZXing scanner");
      setDebugInfo("Requesting camera access...");

      // Get camera devices with better error handling
      let videoInputDevices;
      try {
        videoInputDevices = await reader.listVideoInputDevices();
        console.log("Available cameras:", videoInputDevices.length, "cameras found");
        
        if (!videoInputDevices.length) {
          throw new Error("No camera devices found");
        }
      } catch (deviceError) {
        console.error("Camera device error:", deviceError);
        throw new Error("Could not access camera devices. Please grant camera permissions.");
      }

      // Try to find back camera, fallback to first available
      let selectedDeviceId = videoInputDevices[0]?.deviceId;
      for (const device of videoInputDevices) {
        if (device.label.toLowerCase().includes('back') || 
            device.label.toLowerCase().includes('rear') || 
            device.label.toLowerCase().includes('environment')) {
          selectedDeviceId = device.deviceId;
          console.log("Using back camera:", device.label);
          break;
        }
      }

      setDebugInfo("Starting video stream...");

      // Start decoding with improved error handling
      try {
        await reader.decodeFromVideoDevice(selectedDeviceId, videoRef.current, (result, error) => {
          if (result) {
            const code = result.getText();
            console.log("ZXing barcode detected:", code);
            
            // More flexible barcode validation - allow various formats
            if (code && code.length >= 8) {
              setDebugInfo(`Found: ${code}`);
              toast({
                title: "Barcode Detected",
                description: `Found: ${code}`,
              });
              onScanResult(code);
              stopScanner();
              onClose();
              return;
            } else {
              console.log("Short barcode, continuing scan:", code);
              setDebugInfo(`Scanning... (${code.length} chars)`);
            }
          }
          
          if (error && !(error instanceof NotFoundException)) {
            console.log("Scan error (will continue):", error.message);
            setDebugInfo(`Scanning... (${error.name})`);
          } else {
            setDebugInfo("Scanning for barcodes...");
          }
        });

        setDebugInfo("Scanner ready - point at barcode");

        // Store stream reference for torch functionality
        if (videoRef.current.srcObject) {
          streamRef.current = videoRef.current.srcObject as MediaStream;
        }

      } catch (streamError) {
        console.error("Video stream error:", streamError);
        throw new Error("Could not start video stream. Check camera permissions and try again.");
      }

    } catch (err: any) {
      console.error("ZXing scanner start error:", err);
      setError(err.message || "Unable to start scanner. Please check camera permissions.");
      setIsScanning(false);
      setDebugInfo("Scanner failed to start");
    }
  };

  const stopScanner = () => {
    try {
      if (readerRef.current) {
        readerRef.current.reset();
        readerRef.current = null;
      }
      
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }
      
      setIsScanning(false);
      setTorchEnabled(false);
      setDebugInfo("Scanner stopped");
    } catch (err) {
      console.error("Error stopping scanner:", err);
    }
  };

  const toggleTorch = async () => {
    if (streamRef.current) {
      const videoTrack = streamRef.current.getVideoTracks()[0];
      if (videoTrack && videoTrack.getCapabilities) {
        const capabilities = videoTrack.getCapabilities() as any;
        if (capabilities.torch) {
          try {
            await videoTrack.applyConstraints({
              advanced: [{ torch: !torchEnabled } as any]
            });
            setTorchEnabled(!torchEnabled);
          } catch (err) {
            console.log("Torch not supported on this device");
          }
        } else {
          console.log("Torch capability not available");
        }
      }
    }
  };

  useEffect(() => {
    return () => {
      stopScanner();
    };
  }, []);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <CardTitle className="flex items-center gap-2">
            <Scan className="w-5 h-5" />
            ZXing Scanner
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
                ZXing library provides robust barcode detection for mobile devices
              </div>
              <Button onClick={startScanner} className="w-full">
                <Camera className="w-4 h-4 mr-2" />
                Start ZXing Scanner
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
                  Back to Scanner
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Scanner container */}
              <div className="relative">
                <video
                  ref={videoRef}
                  className="w-full h-48 bg-black rounded-lg object-cover"
                  playsInline
                  muted
                  autoPlay
                />
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="w-48 h-24 border-2 border-blue-500 border-solid rounded-lg opacity-90 shadow-lg">
                    <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 text-white text-xs bg-blue-500 px-2 py-1 rounded">
                      ZXing Scanner Active
                    </div>
                    {/* Scanning line animation */}
                    <div className="absolute inset-0 overflow-hidden rounded-lg">
                      <div className="absolute w-full h-0.5 bg-blue-400 animate-pulse"></div>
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
                <Button 
                  variant="outline" 
                  onClick={() => {
                    console.log("Testing with sample barcode");
                    onScanResult("123456789012");
                    stopScanner();
                    onClose();
                  }}
                  className="w-full"
                >
                  Test with Sample Barcode
                </Button>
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