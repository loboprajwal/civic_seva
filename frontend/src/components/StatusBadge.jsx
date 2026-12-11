import React from 'react';
import { getCategoryShort, getSeverityStyle, getStatusStyle } from '../utils/civicHelpers';

export const CategoryPill = ({ category }) => (
  <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200/90">
    {getCategoryShort(category)}
  </span>
);

export const SeverityBadge = ({ severity }) => {
  const style = getSeverityStyle(severity);
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-semibold border ${style.badge}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} />
      {style.label}
    </span>
  );
};

export const StatusBadge = ({ status }) => {
  const style = getStatusStyle(status);
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold border ${style.badge}`}
    >
      {style.label}
    </span>
  );
};

const STEPS = ['Reported', 'Assigned', 'In Review', 'Resolved'];

export const ProgressStepper = ({ status }) => {
  const { step } = getStatusStyle(status);

  return (
    <div className="pt-2">
      <div className="grid grid-cols-4 gap-1.5 max-w-md">
        {STEPS.map((label, idx) => {
          const stepNumber = idx + 1;
          const completed = step >= stepNumber;
          return (
            <div key={label} className="space-y-1">
              <div
                className={`h-1.5 rounded-full transition-colors ${
                  completed ? 'bg-teal-600' : 'bg-slate-200'
                }`}
              />
              <p
                className={`text-[10px] font-medium truncate ${
                  completed ? 'text-slate-700' : 'text-slate-400'
                }`}
              >
                {label}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
};
