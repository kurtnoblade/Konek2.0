import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { QrCode } from 'lucide-react';

interface QrDisplayProps {
  value: string;
  imageUrl?: string;
  size: number;
  alt: string;
  fgColor?: string;
  bgColor?: string;
}

export function QrDisplay({
  value,
  imageUrl,
  size,
  alt,
  fgColor = '#09090B',
  bgColor = '#FFFFFF',
}: QrDisplayProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [imageUrl]);

  if (imageUrl && !imgFailed) {
    return (
      <img
        src={imageUrl}
        alt={alt}
        width={size}
        height={size}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className="block rounded-md object-contain"
        style={{ width: size, height: size, backgroundColor: bgColor }}
      />
    );
  }

  if (imageUrl && imgFailed) {
    return (
      <div
        className="flex flex-col items-center justify-center rounded-md bg-[#F4F4F5] p-3 text-center text-[#52525B]"
        style={{ width: size, height: size }}
      >
        <QrCode className="mb-1.5 h-8 w-8 opacity-70" />
        <span className="text-xs font-medium">QR unavailable</span>
      </div>
    );
  }

  return (
    <QRCodeSVG
      value={value || 'https://konek.co'}
      size={size}
      level="M"
      bgColor={bgColor}
      fgColor={fgColor}
      includeMargin={false}
    />
  );
}
