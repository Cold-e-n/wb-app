import * as React from 'react'
import { Check, ChevronsUpDown, Loader2 } from 'lucide-react'
import { Button } from './ui/button'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from './ui/command'
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover'
import { cn } from '@/lib/utils'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ComboboxItem {
  /** Value yang disimpan dan dikembalikan via onChange */
  value: string
  /**
   * Label yang ditampilkan di list dan trigger.
   * Bisa ReactNode statis, atau function(searchTerm) untuk custom JSX label
   * yang perlu ikut nge-highlight teks pencarian (lihat HighlightText).
   */
  label: React.ReactNode | ((searchTerm: string) => React.ReactNode)
  searchValue?: string
  /** Data asli — bisa diakses di onSelect untuk kebutuhan tambahan */
  original?: unknown
  disbale?: boolean
}

interface BaseComboboxProps {
  value?: string
  fieldName?: string
  placeholder?: string
  searchPlaceholder?: string
  emptyText?: string
  disabled?: boolean
  truncateLimit?: number
  onChange?: (value: string, item?: ComboboxItem) => void
}

interface StaticComboboxProps extends BaseComboboxProps {
  /** Data hardcode — gunakan ini untuk data statis */
  items: Array<ComboboxItem>
  isLoading?: never
  error?: never
}

interface AsyncComboboxProps extends BaseComboboxProps {
  /** Data dari API/hook — gunakan ini untuk data dinamis */
  items: Array<ComboboxItem> | undefined
  isLoading?: boolean
  error?: Error | null
}

type ComboboxProps = StaticComboboxProps | AsyncComboboxProps

// ─── Component ────────────────────────────────────────────────────────────────

export const HighlightText = ({
  text,
  highlight,
}: {
  text: string
  highlight: string
}) => {
  if (!highlight.trim()) return <>{text}</>

  const regex = new RegExp(`(${highlight})`, 'gi')
  const parts = text.split(regex)

  return (
    <>
      {parts.map((part, i) =>
        regex.test(part) ? (
          <mark
            key={i}
            className="bg-primary/20 text-primary rounded px-0.5 font-medium"
          >
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  )
}

export const Combobox = ({
  value = '',
  fieldName,
  placeholder = 'Pilih...',
  searchPlaceholder = 'Cari...',
  emptyText = 'Data tidak ditemukan',
  disabled = false,
  items,
  isLoading = false,
  error,
  truncateLimit = 40,
  onChange,
}: ComboboxProps) => {
  const [open, setOpen] = React.useState(false)
  const [selectedValue, setSelectedValue] = React.useState('')
  const [searchTerm, setSearchTerm] = React.useState('')

  // Sync internal state dengan prop value
  React.useEffect(() => {
    if (!items || items.length === 0) {
      setSelectedValue('')
      return
    }

    if (!value) {
      setSelectedValue('')
      return
    }

    // Cari by value exact match
    const found = items.find((item) => item.value === value)
    setSelectedValue(found?.value ?? '')
  }, [items, value])

  const selectedItem = React.useMemo(
    () => items?.find((item) => item.value === selectedValue),
    [items, selectedValue],
  )

  const handleSelect = (currentValue: string) => {
    const newValue = currentValue === selectedValue ? '' : currentValue
    setSelectedValue(newValue)
    setOpen(false)

    const item = items?.find((i) => i.value === newValue)
    // Defer onChange to allow Popover/cmdk to cleanly finish unmounting/event loop
    // before parent re-renders and mutates layout/DOM
    setTimeout(() => {
      onChange?.(newValue, item)
    }, 0)
  }

  if (error) {
    return (
      <Button variant="outline" className="w-full justify-between" disabled>
        Error memuat data
      </Button>
    )
  }

  return (
    <>
      {fieldName && (
        <input type="hidden" name={fieldName} value={selectedValue} />
      )}

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full justify-between"
            disabled={isLoading || disabled}
          >
            {isLoading ? (
              <span className="flex items-center text-muted-foreground">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Loading...
              </span>
            ) : selectedItem ? (
              truncateLimit &&
              selectedItem.searchValue &&
              selectedItem.searchValue.length > truncateLimit ? (
                `${selectedItem.searchValue.slice(0, truncateLimit)}...`
              ) : typeof selectedItem.label === 'function' ? (
                selectedItem.label('')
              ) : (
                selectedItem.label
              )
            ) : (
              <span className="text-muted-foreground">{placeholder}</span>
            )}
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>

        <PopoverContent
          align="start"
          className="p-0"
          style={{ width: 'var(--radix-popover-trigger-width)' }}
        >
          <Command
            value={selectedValue}
            filter={(itemValue, search) => {
              const item = items?.find((i) => i.value === itemValue)
              if (!item) return 0
              const textToSearch =
                item.searchValue ||
                (typeof item.label === 'string' ? item.label : '')
              return textToSearch.toLowerCase().includes(search.toLowerCase())
                ? 1
                : 0
            }}
          >
            <CommandInput
              placeholder={searchPlaceholder}
              value={searchTerm}
              onValueChange={setSearchTerm}
            />
            <CommandList>
              <CommandEmpty>{emptyText}</CommandEmpty>
              <CommandGroup>
                {items?.map((item) => (
                  <CommandItem
                    key={item.value}
                    value={item.value}
                    onSelect={handleSelect}
                    disabled={disabled}
                  >
                    <Check
                      className={cn(
                        'mr-2 h-4 w-4',
                        selectedValue === item.value
                          ? 'opacity-100'
                          : 'opacity-0',
                      )}
                    />
                    {typeof item.label === 'function' ? (
                      item.label(searchTerm)
                    ) : typeof item.label === 'string' && searchTerm ? (
                      <HighlightText text={item.label} highlight={searchTerm} />
                    ) : (
                      item.label
                    )}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </>
  )
}
