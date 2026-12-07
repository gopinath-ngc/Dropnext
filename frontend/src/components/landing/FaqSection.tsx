import React from 'react';
import { Accordion, type AccordionItem } from '@/components/ui/Accordion';

const FAQ_ITEMS: AccordionItem[] = [
  {
    id: 'how-large-files',
    question: 'How does DropNext handle 8 GB to 100 GB+ files without crashing the browser?',
    answer:
      'DropNext reads files in small chunks (1 MB to 4 MB) using File.slice() and monitors RTCDataChannel backpressure rather than loading the whole file into RAM. On supported browsers, the File System Access API streams chunks directly to disk. For browsers without File System Access support or sustained 100 GB workflows, DropNext documents browser limits honestly and includes an extensible desktop architecture.',
  },
  {
    id: 'cloud-storage',
    question: 'Are my files ever stored on DropNext servers?',
    answer:
      'No. File contents never pass through the signaling WebSocket server or any cloud bucket. The only exception when data traverses external infrastructure is if two restrictive firewalls require a TURN relay—and DropNext always indicates when a connection is relayed.',
  },
  {
    id: 'approval-security',
    question: 'Can someone push files to my device without my permission?',
    answer:
      'Never. The receiver sees the sender device name, file names, file sizes, total transfer size, and available storage status first. Actual byte transmission does not start until the receiver explicitly clicks Accept Transfer.',
  },
  {
    id: 'interrupted-resume',
    question: 'What happens if Wi-Fi disconnects midway through a large transfer?',
    answer:
      'DropNext tracks confirmed chunks and preserves incomplete transfer metadata safely. Once peers reconnect and re-authenticate on a fresh WebRTC DataChannel, only the missing chunks are transferred rather than restarting from zero.',
  },
  {
    id: 'phase-status',
    question: 'What is active in this Phase 1 release?',
    answer:
      'Phase 1 establishes the DropNext design system, original logo and illustrations, responsive Landing Page, and real browser file/folder selection and storage quota checks on the Create Transfer and Join Transfer screens. Live signaling (Phase 3) and WebRTC DataChannel transfers (Phase 4–5) are implemented in upcoming phases—no fake transfers or simulated progress are used.',
  },
];

export const FaqSection: React.FC = () => {
  return (
    <section id="faq" className="py-16 sm:py-20">
      <div className="dn-container max-w-4xl">
        <div className="text-center">
          <span className="dn-section-eyebrow">FAQ</span>
          <h2 className="mt-4 font-display text-3xl font-extrabold text-dn-navy sm:text-4xl">
            Common questions, honest answers
          </h2>
          <p className="mt-3 text-base text-dn-muted">
            Clear technical details about memory handling, privacy, browser limits, and recovery.
          </p>
        </div>

        <div className="mt-10">
          <Accordion items={FAQ_ITEMS} />
        </div>
      </div>
    </section>
  );
};
