'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { FilePlus } from 'lucide-react';

export default function CopyToCostingSheetButton({
  id,
  title,
}: {
  id: string;
  title: string;
}) {
  const [creating, setCreating] = useState(false);
  const router = useRouter();

  const handleCopy = async () => {
    setCreating(true);
    try {
      const res = await fetch(`/api/cost-sheets/from-itinerary/${id}`, {
        method: 'POST',
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert(err.error || 'Failed to create cost sheet');
        setCreating(false);
        return;
      }
      const sheet = await res.json();
      router.push(`/dashboard/cost-sheets/${sheet.id}`);
      router.refresh();
    } catch (err: any) {
      console.error('Copy to cost sheet error:', err);
      setCreating(false);
    }
  };

  return (
    <button
      onClick={handleCopy}
      disabled={creating}
      className="btn-secondary text-xs px-2.5 py-1.5"
      title={`Create a costing sheet from "${title}"`}
    >
      {creating ? 'Creating…' : <><FilePlus size={12} className="mr-1" /> Copy to Cost Sheet</>}
    </button>
  );
}
