'use client';

import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';

export default function ScrollToTop() {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const onScroll = () => {
            setVisible(window.scrollY > 300);
        };
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    if (!visible) return null;

    return (
        <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="Back to top"
            title="Back to top"
            className="fixed bottom-6 left-5 z-40 h-12 w-12 rounded-full bg-white text-emerald-700 border border-emerald-200 shadow-lg hover:bg-emerald-600 hover:text-white hover:border-emerald-600 active:scale-95 transition-all flex items-center justify-center"
        >
            <ArrowUp className="h-5 w-5 stroke-[2.5px]" />
        </button>
    );
}
