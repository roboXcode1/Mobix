"use client";
import { createContext, useCallback, useContext, useRef, useState } from "react";

type Toast = { id: number; text: string; bad: boolean };
const ToastContext = createContext<(text: string, bad?: boolean) => void>(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(0);
  const show = useCallback((text: string, bad = false) => {
    const id = nextId.current++;
    setToasts((list) => [...list.slice(-2), { id, text, bad }]);
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), bad ? 7000 : 4000);
  }, []);

  return (
    <ToastContext value={show}>
      {children}
      <div role="status" className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-center gap-2">
        {toasts.map((t) => (
          <p key={t.id} className={`max-w-md rounded-md px-4 py-3 text-sm text-white shadow-lg ${t.bad ? "bg-danger" : "bg-ink"}`}>{t.text}</p>
        ))}
      </div>
    </ToastContext>
  );
}
