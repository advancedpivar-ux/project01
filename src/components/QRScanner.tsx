import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface QRScannerProps {
  onScan: (result: string) => void;
  onClose?: () => void;
  isOpen: boolean;
}

const QRScanner = ({ onScan, onClose, isOpen }: QRScannerProps) => {
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen && !isScanning) {
      startScanning();
    }
    
    return () => {
      stopScanning();
    };
  }, [isOpen]);

  const startScanning = async () => {
    try {
      setError(null);
      const scannerId = 'qr-reader-' + Date.now();
      
      if (containerRef.current) {
        containerRef.current.innerHTML = '';
        const readerDiv = document.createElement('div');
        readerDiv.id = scannerId;
        containerRef.current.appendChild(readerDiv);
      }

      const html5QrCode = new Html5Qrcode(scannerId);
      scannerRef.current = html5QrCode;

      await html5QrCode.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
        },
        (decodedText) => {
          onScan(decodedText);
          stopScanning();
        },
        () => {}
      );

      setIsScanning(true);
    } catch (err) {
      console.error('Error starting scanner:', err);
      setError('Não foi possível acessar a câmera. Verifique as permissões.');
    }
  };

  const stopScanning = async () => {
    if (scannerRef.current && isScanning) {
      try {
        await scannerRef.current.stop();
        scannerRef.current = null;
      } catch (err) {
        console.error('Error stopping scanner:', err);
      }
    }
    setIsScanning(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/80 backdrop-blur-sm">
      <div className="relative w-full max-w-md mx-4 animate-scale-in">
        <div className="card-premium p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Camera className="w-5 h-5 text-primary" />
              <h3 className="font-display text-lg font-semibold">Escanear QR Code</h3>
            </div>
            {onClose && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => {
                  stopScanning();
                  onClose();
                }}
                className="hover:bg-muted"
              >
                <X className="w-5 h-5" />
              </Button>
            )}
          </div>

          {error ? (
            <div className="text-center py-8">
              <p className="text-destructive mb-4">{error}</p>
              <Button onClick={startScanning} className="btn-gold">
                Tentar Novamente
              </Button>
            </div>
          ) : (
            <div 
              ref={containerRef} 
              className="rounded-lg overflow-hidden bg-foreground/5"
              style={{ minHeight: '300px' }}
            />
          )}

          <p className="text-sm text-muted-foreground text-center mt-4">
            Posicione o QR Code dentro da área de leitura
          </p>
        </div>
      </div>
    </div>
  );
};

export default QRScanner;
