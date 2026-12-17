import React from 'react';
import { X } from 'lucide-react';

interface PillProps {
  text: string;
  onClose: () => void;
  className?: string;
}

const Pill: React.FC<PillProps> = ({ text, onClose, className = '' }) => {
  return (
    <span
      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-sm backdrop-blur-sm transition-all duration-200 ${className}`}
    >
      {text}
      <button
        onClick={onClose}
        className="text-blue-300 hover:text-white transition-colors ml-1 hover:bg-white/10 rounded-full p-0.5"
        aria-label={`Remove ${text}`}
      >
        <X size={12} />
      </button>
    </span>
  );
};

export default Pill;
