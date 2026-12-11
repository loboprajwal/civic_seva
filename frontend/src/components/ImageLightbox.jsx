import React from 'react';
import { X } from 'lucide-react';

const ImageLightbox = ({ src, title, onClose }) => {
  if (!src) return null;

  return (
    <div
      className="fixed inset-0 z-[9999] bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="relative max-w-3xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h4 className="text-sm font-semibold text-slate-900 truncate pr-4">
            {title || 'Evidence Photo'}
          </h4>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition"
            aria-label="Close preview"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="bg-slate-100 flex items-center justify-center max-h-[75vh] overflow-hidden p-4">
          <img
            src={src}
            alt={title || 'Evidence Photo'}
            className="max-h-[68vh] w-auto object-contain rounded-lg"
          />
        </div>
      </div>
    </div>
  );
};

export default ImageLightbox;
