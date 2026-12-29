"use client";
import { toast, ToastContainer } from "react-toastify";

const show = (text: string, bad = false) => {
  if (bad) toast.error(text, { autoClose: 7000 });
  else toast.success(text, { autoClose: 4000 });
};
export const useToast = () => show;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <ToastContainer position="bottom-right" limit={3} newestOnTop />
    </>
  );
}
