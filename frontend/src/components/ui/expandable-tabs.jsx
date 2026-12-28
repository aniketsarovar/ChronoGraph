/**
 * Expandable Tabs
 * Adapted from @victorwelander (21st.dev) to JavaScript/JSX for ChronoGraph.
 *
 * Uses the already-installed `motion/react` package (successor to framer-motion)
 * so the frontend does not bundle two duplicate animation libraries.
 */

import * as React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useOnClickOutside } from 'usehooks-ts';
import { cn } from '../../lib/utils';

const buttonVariants = {
  initial: {
    gap: 0,
    paddingLeft: '.5rem',
    paddingRight: '.5rem',
  },
  animate: (isSelected) => ({
    gap: isSelected ? '.5rem' : 0,
    paddingLeft: isSelected ? '0.9rem' : '.55rem',
    paddingRight: isSelected ? '0.9rem' : '.55rem',
  }),
};

const spanVariants = {
  initial: { width: 0, opacity: 0 },
  animate: { width: 'auto', opacity: 1 },
  exit: { width: 0, opacity: 0 },
};

const transition = { delay: 0.05, type: 'spring', bounce: 0, duration: 0.45 };

function TabSeparator() {
  return <div className="mx-1 h-[22px] w-[1px] bg-border" aria-hidden="true" />;
}

export function ExpandableTabs({
  tabs,
  className,
  activeColor = 'text-primary',
  defaultSelected = null,
  value,
  collapseOnOutsideClick = true,
  onChange,
}) {
  const isControlled = value !== undefined;
  const [internalSelected, setInternalSelected] = React.useState(defaultSelected);
  const selected = isControlled ? value : internalSelected;
  const outsideClickRef = React.useRef(null);

  useOnClickOutside(outsideClickRef, () => {
    if (!collapseOnOutsideClick) return;
    if (!isControlled) setInternalSelected(null);
    onChange?.(null);
  });

  const handleSelect = (index) => {
    if (!isControlled) setInternalSelected(index);
    onChange?.(index);
  };

  return (
    <div
      ref={outsideClickRef}
      role="tablist"
      className={cn(
        'inline-flex flex-wrap items-center gap-1 rounded-2xl border border-border bg-card p-1 shadow-sm',
        className
      )}
    >
      {tabs.map((tab, index) => {
        if (tab.type === 'separator') {
          return <TabSeparator key={`separator-${index}`} />;
        }

        const Icon = tab.icon;
        const isSelected = selected === index;

        return (
          <motion.button
            key={tab.title}
            type="button"
            role="tab"
            aria-selected={isSelected}
            aria-label={tab.title}
            title={tab.title}
            variants={buttonVariants}
            initial={false}
            animate="animate"
            custom={isSelected}
            onClick={() => handleSelect(index)}
            transition={transition}
            className={cn(
              'relative flex items-center whitespace-nowrap rounded-xl px-3 py-2 text-xs font-medium transition-colors duration-200 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring',
              isSelected
                ? cn('bg-muted', activeColor)
                : 'text-muted-foreground hover:bg-muted/70 hover:text-foreground'
            )}
          >
            <Icon size={17} aria-hidden="true" className="shrink-0" />
            <AnimatePresence initial={false}>
              {isSelected && (
                <motion.span
                  variants={spanVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  transition={transition}
                  className="overflow-hidden whitespace-nowrap"
                >
                  {tab.title}
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        );
      })}
    </div>
  );
}
