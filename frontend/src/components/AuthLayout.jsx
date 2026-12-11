import React from 'react';
import { CheckCircle2, MapPin, ShieldCheck, Users } from 'lucide-react';

const HIGHLIGHTS = [
  {
    icon: MapPin,
    title: 'Geotagged & AI-Structured Reports',
    description:
      'Capture exact coordinates, attach photo evidence, or dictate complaints in multiple languages.',
  },
  {
    icon: Users,
    title: 'Department & Volunteer Dispatch',
    description:
      'Municipal officers and approved community volunteers coordinate on active neighborhood backlogs.',
  },
  {
    icon: CheckCircle2,
    title: 'Proof-Backed Verification',
    description:
      'Tickets only close after resolution photo proof is reviewed and approved by the original reporter.',
  },
];

const AuthLayout = ({ title, subtitle, children }) => {
  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Left Architectural Editorial Panel */}
      <div className="hidden lg:flex lg:w-[46%] xl:w-[44%] bg-slate-900 text-white p-10 xl:p-14 flex-col justify-between relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.06] pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />

        <div className="relative z-10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center font-display font-extrabold text-base shadow-sm">
            CS
          </div>
          <div>
            <span className="font-display text-xl font-bold tracking-tight text-white">
              Civic<span className="text-teal-400">Seva</span>
            </span>
            <p className="text-[11px] uppercase tracking-widest text-slate-400 font-medium">
              Public Infrastructure Portal
            </p>
          </div>
        </div>

        <div className="relative z-10 space-y-8 my-auto py-12">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-500/15 border border-teal-400/25 text-teal-300 text-xs font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              Transparent Municipal Operations
            </span>
            <h1 className="font-display text-3xl xl:text-4xl font-bold leading-tight text-white">
              Civic resolution built on accountability, not black boxes.
            </h1>
            <p className="text-slate-300 text-sm xl:text-base leading-relaxed max-w-md">
              Connect citizens, municipal departments, and local volunteers on a single geospatial ledger.
            </p>
          </div>

          <div className="space-y-5 pt-2">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                    <Icon className="w-4 h-4 text-teal-400" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white">{item.title}</h3>
                    <p className="text-xs text-slate-400 mt-0.5 leading-relaxed max-w-sm">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="relative z-10 pt-6 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <span>Citizens • Department Officers • Administrators</span>
          <span className="font-mono text-slate-500">2dsphere GIS</span>
        </div>
      </div>

      {/* Right Form Area */}
      <div className="flex-1 flex flex-col justify-center items-center px-4 sm:px-8 py-10">
        <div className="w-full max-w-md">
          {/* Mobile Brand Header */}
          <div className="lg:hidden flex items-center justify-center gap-2.5 mb-8">
            <div className="w-9 h-9 rounded-xl bg-teal-700 text-white flex items-center justify-center font-display font-extrabold text-sm">
              CS
            </div>
            <span className="font-display text-xl font-bold text-slate-900">
              Civic<span className="text-teal-700">Seva</span>
            </span>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 sm:p-8">
            <div className="mb-6">
              <h2 className="font-display text-2xl font-bold text-slate-900">{title}</h2>
              <p className="text-sm text-slate-500 mt-1">{subtitle}</p>
            </div>
            {children}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;
