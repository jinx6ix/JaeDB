'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Copy } from 'lucide-react';

export default function CopyCostSheetButton({
  id,
  title,
}: {
  id: string;
  title: string;
}) {
  const [copying, setCopying] = useState(false);
  const router = useRouter();

  const handleCopy = async () => {
    setCopying(true);
    try {
      const res = await fetch(`/api/cost-sheets/${id}/copy`, {
        method: 'POST',
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert(err.error || 'Failed to copy cost sheet');
        setCopying(false);
        return;
      }
      const copy = await res.json();
      router.push(`/dashboard/cost-sheets/${copy.id}`);
      router.refresh();
    } catch (err: any) {
      console.error('Copy cost sheet error:', err);
      setCopying(false);
    }
  };

  return (
    <button
      onClick={handleCopy}
      disabled={copying}
      className="btn-secondary text-xs px-2.5 py-1.5"
      title={`Duplicate cost sheet "${title}"`}
    >
      {copying ? 'Copying…' : <><Copy size={12} className="mr-1" /> Copy</>}
    </button>
  );
}
