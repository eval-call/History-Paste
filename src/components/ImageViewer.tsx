import { useEffect } from 'react';

interface ImageViewerProps {
  dataUrl: string;
  onClose: () => void;
}

export default function ImageViewer({ dataUrl, onClose }: ImageViewerProps) {
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [onClose]);

  return (
    <div className="image-viewer-overlay" onClick={onClose}>
      <div className="image-viewer-content" onClick={(e) => e.stopPropagation()}>
        <button className="image-viewer-close" onClick={onClose}>
          {'✕'}
        </button>
        <img src={dataUrl} alt="" className="image-viewer-img" />
      </div>
    </div>
  );
}
