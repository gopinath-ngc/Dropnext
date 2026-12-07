import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export interface AccordionItem {
  id: string;
  question: string;
  answer: string;
}

export interface AccordionProps {
  items: AccordionItem[];
}

export const Accordion: React.FC<AccordionProps> = ({ items }) => {
  const [openId, setOpenId] = useState<string | null>(items[0]?.id ?? null);

  return (
    <div className="space-y-3">
      {items.map((item) => {
        const isOpen = openId === item.id;
        return (
          <div
            key={item.id}
            className="overflow-hidden rounded-2xl border border-dn-border bg-white shadow-sm transition-colors hover:border-dn-blue/30"
          >
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenId(isOpen ? null : item.id)}
              className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left font-heading text-base font-bold text-dn-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-dn-blue/40"
            >
              <span>{item.question}</span>
              <ChevronDown
                className={`h-5 w-5 shrink-0 text-dn-muted transition-transform duration-200 ${
                  isOpen ? 'rotate-180 text-dn-blue' : ''
                }`}
              />
            </button>
            {isOpen && (
              <div className="border-t border-dn-border/60 px-6 pb-5 pt-3 text-sm leading-relaxed text-dn-muted">
                {item.answer}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
