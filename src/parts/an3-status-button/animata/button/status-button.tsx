import { CheckCircle2, CircleDashed } from 'lucide-react';
import type { ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { cn } from '../../lib/utils';

type Props = {
  type?: 'button' | 'submit';
  busy?: boolean;
  checked?: boolean;
  disabled?: boolean;
  label?: string;
  onClick?: () => void;
  /** LexiClear: an icon shown before the label when the button is idle */
  icon?: ReactNode;
};

export default function StatusButton({ type = 'button', busy = false, checked = false, disabled = false, label = 'Analyze competition', onClick, icon }: Props) {
  const reduceMotion = useReducedMotion();
  const status = busy ? 'Checking words' : label;
  return (
    <button id="analyze" type={type} onClick={onClick} disabled={disabled} aria-busy={busy}
      className="group/status analyze-action relative h-10 min-w-40 overflow-hidden rounded-md bg-teal-700 px-6 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={status}
          initial={{ opacity: 0, y: reduceMotion ? 0 : -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: reduceMotion ? 0 : 8 }}
          transition={{ duration: reduceMotion ? 0 : 0.12 }}
          className={cn('flex items-center justify-center gap-2')}>
          {busy ? <CircleDashed aria-hidden className="h-4 w-4 animate-spin motion-reduce:animate-none" /> : checked ? <CheckCircle2 aria-hidden className="h-4 w-4" /> : icon ?? null}
          {status}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}
