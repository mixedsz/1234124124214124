'use client';

import { ReactNode, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

export interface Option { value: string; label: string; icon?: ReactNode; hint?: string }
export interface OptionGroup { label?: string; options: Option[] }

/** The admin panel's dropdown: groups with headings, search for long lists, arrow keys. */
export function Select({ label, value, onChange, groups, placeholder = 'Choose', className = '', disabled }: {
  label: string; value: string; onChange: (value: string) => void; groups: OptionGroup[]; placeholder?: string; className?: string; disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const all = groups.flatMap(g => g.options);
  const current = all.find(o => o.value === value);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" role="combobox" disabled={disabled} aria-expanded={open} aria-label={label}
          className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg bg-neutral-800/60 border text-sm text-left transition focus:outline-none focus-visible:border-blue-500 disabled:opacity-50 ${open ? 'border-blue-500' : 'border-neutral-700 hover:border-neutral-600'} ${className}`}>
          {current?.icon && <span className="text-neutral-500 flex-shrink-0">{current.icon}</span>}
          <span className={`flex-1 truncate ${current ? 'text-white' : 'text-neutral-500'}`}>{current?.label ?? placeholder}</span>
          <ChevronDown className={`w-4 h-4 text-neutral-500 flex-shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" sideOffset={6} className="p-0 w-[var(--radix-popover-trigger-width)] min-w-56 rounded-xl border-neutral-700 bg-neutral-900 shadow-2xl overflow-hidden">
        <Command className="bg-transparent" defaultValue={current && `${current.label} ${current.value}`}>
          {all.length > 10 && <CommandInput placeholder="Search" className="text-white placeholder:text-neutral-500" />}
          <CommandList className="max-h-80 docs-scrollbar p-1">
            <CommandEmpty className="py-6 text-center text-sm text-neutral-500">Nothing found</CommandEmpty>
            {groups.filter(g => g.options.length > 0).map((g, i) => (
              <CommandGroup key={i} heading={g.label || undefined}
                className="p-0 [&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:pt-3.5 [&_[cmdk-group-heading]]:pb-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:text-neutral-500">
                {g.options.map(o => (
                  <CommandItem key={o.value} value={`${o.label} ${o.value}`} keywords={g.label ? [g.label] : undefined} onSelect={() => { onChange(o.value); setOpen(false); }}
                    className="px-2.5 py-2 rounded-lg gap-2.5 text-neutral-300 cursor-pointer data-[selected=true]:bg-neutral-800 data-[selected=true]:text-white">
                    {o.icon && <span className="text-neutral-500 flex-shrink-0">{o.icon}</span>}
                    <span className="flex-1 min-w-0"><span className="block truncate">{o.label}</span>{o.hint && <span className="block text-xs text-neutral-500 mt-0.5">{o.hint}</span>}</span>
                    {o.value === value && <Check className="w-4 h-4 !text-blue-400 flex-shrink-0" />}
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
