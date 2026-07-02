import React from "react";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle, AlertCircle, Info, X } from "lucide-react";
import { useApp } from "../context/AppContext";

export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useApp();

  return (
    <div id="toast-container" className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full">
      <AnimatePresence>
        {toasts.map((toast) => {
          let bgColor = "bg-zinc-900 border-zinc-800 text-zinc-100";
          let icon = <Info className="text-blue-400 w-5 h-5" />;

          if (toast.type === "success") {
            bgColor = "bg-green-950/90 border-green-800 text-green-100";
            icon = <CheckCircle className="text-green-400 w-5 h-5" />;
          } else if (toast.type === "error") {
            bgColor = "bg-red-950/90 border-red-800 text-red-100";
            icon = <AlertCircle className="text-red-400 w-5 h-5" />;
          } else if (toast.type === "info") {
            bgColor = "bg-zinc-900/90 border-zinc-700 text-zinc-100";
            icon = <Info className="text-blue-400 w-5 h-5" />;
          }

          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className={`flex items-center justify-between p-4 rounded-lg border shadow-lg backdrop-blur-sm ${bgColor}`}
              id={`toast-${toast.id}`}
            >
              <div className="flex items-center gap-3">
                {icon}
                <p className="text-sm font-medium">{toast.message}</p>
              </div>
              <button
                onClick={() => removeToast(toast.id)}
                className="text-zinc-400 hover:text-zinc-100 transition-colors p-1"
                id={`toast-close-${toast.id}`}
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
