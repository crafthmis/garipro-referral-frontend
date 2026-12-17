'use client';

import React from 'react';
import { AlertTriangle } from 'lucide-react';

interface ErrorDisplayProps {
  title?: string;
  description?: string;
  callToAction?: React.ReactNode;
}

const ErrorDisplay: React.FC<ErrorDisplayProps> = ({
  title = "An Error Occurred",
  description = "Something went wrong. Please try again later.",
  callToAction
}) => {
  return (
    <div className="min-h-screen flex items-center justify-center text-white p-8">
      <div className="max-w-3xl mx-auto text-center">
        <div className="flex justify-center mb-6">
          <AlertTriangle className="w-16 h-16 text-red-500" />
        </div>
        <h1 className="text-4xl md:text-5xl font-bold mb-6">{title}</h1>
        <p className="text-xl text-[var(--amx-slate-400)] mb-8">{description}</p>
        {callToAction && (
          <div className="bg-[var(--amx-slate-800)]/50 p-8 rounded-lg border border-[var(--amx-slate-700)] inline-block">
            {callToAction}
          </div>
        )}
      </div>
    </div>
  );
};

export default ErrorDisplay; 