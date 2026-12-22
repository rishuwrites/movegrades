import React from 'react';
import { Compass, Home } from 'lucide-react';
import { Link } from 'react-router-dom';

export const NotFoundView: React.FC = () => (
  <div className="mx-auto max-w-lg rounded-3xl border border-borderSubtle bg-surface p-8 text-center">
    <Compass className="mx-auto mb-3 h-12 w-12 text-gold" />
    <h1 className="text-2xl font-extrabold text-white">404 — Square Not Found</h1>
    <p className="mt-2 text-xs text-slate-400">
      This route does not exist on the MoveGrades board.
    </p>
    <Link
      to="/"
      className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gold px-5 py-2.5 text-xs font-bold text-slate-950"
    >
      <Home className="h-4 w-4" />
      Back to Home
    </Link>
  </div>
);
