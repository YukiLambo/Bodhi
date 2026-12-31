import { useApp } from '../store/AppStore';

export default function Toast() {
  const { toast } = useApp();
  if (!toast) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+14px)] z-[60] flex justify-center px-4">
      <div key={toast.id} className="glass glass-thick animate-fadeUp rounded-3xl px-5 py-3 text-[15px] font-medium" role="status">
        {toast.message}
      </div>
    </div>
  );
}
