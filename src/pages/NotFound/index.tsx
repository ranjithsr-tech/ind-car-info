import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Home, Car } from 'lucide-react';
import { APP_NAME } from '@/constants';

const NotFoundPage: React.FC = () => {
  useEffect(() => {
    document.title = `Page Not Found | ${APP_NAME}`;
    return () => { document.title = APP_NAME; };
  }, []);

  return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center py-16 text-center">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="flex flex-col items-center gap-6"
        >
          {/* 404 heading */}
          <div className="relative select-none">
            <span
              className="text-[9rem] font-black leading-none text-gray-100"
              aria-hidden="true"
            >
              404
            </span>
            <span className="absolute inset-0 flex items-center justify-center text-5xl font-black text-gray-800">
              404
            </span>
          </div>

          {/* Message */}
          <div className="max-w-sm">
            <h1 className="text-2xl font-bold text-gray-900">Page not found</h1>
            <p className="mt-2 text-gray-500">
              The page you're looking for doesn't exist or may have been moved.
            </p>
          </div>

          {/* Links */}
          <div className="flex flex-wrap gap-3">
            <Link
              to="/"
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
            >
              <Home className="h-4 w-4" />
              Back to Home
            </Link>
            <Link
              to="/cars"
              className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors"
            >
              <Car className="h-4 w-4" />
              Browse Cars
            </Link>
          </div>
        </motion.div>
      </div>
    );
};

export default NotFoundPage;
