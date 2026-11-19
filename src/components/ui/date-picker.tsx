'use client'

import { useEffect, useState } from 'react'
import { CalendarIcon } from 'lucide-react'
import { format, getYear, isValid, parse, setYear } from 'date-fns'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Input } from '@/components/ui/input'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { cn } from '@/lib/utils'

interface DatePickerProps {
  value?: Date
  onChange?: (date: Date | undefined) => void
  id?: string
  className?: string
  inputClassName?: string
  placeholder?: string
  disabled?: boolean
}

export const DatePicker = ({
  value: externalValue,
  onChange,
  id = 'date-picker-input',
  className,
  inputClassName,
  disabled = false,
}: DatePickerProps) => {
  const [open, setOpen] = useState(false)
  const [date, setDate] = useState<Date | undefined>(undefined)
  const [month, setMonth] = useState<Date | undefined>(undefined)
  const [inputValue, setInputValue] = useState('')

  const formatDateStr = (d: Date | undefined) => {
    if (!d) return ''
    return format(d, 'dd-MMM-yy')
  }

  useEffect(() => {
    if (externalValue) {
      const d = new Date(externalValue)
      if (isValid(d)) {
        setDate(d)
        setMonth(d)
        setInputValue(formatDateStr(d))
        return
      }
    }

    setDate(undefined)
    setInputValue('')
  }, [externalValue])

  return (
    <div className={cn('flex w-full flex-col gap-2', className)}>
      <div className="relative flex w-full items-center">
        <Input
          id={id}
          value={inputValue}
          disabled={disabled}
          className={cn('bg-background pr-8', inputClassName)}
          onChange={(e) => {
            // Selagi ngetik, tampung apa adanya — JANGAN reformat di sini,
            // biar user bisa lanjut ngetik tanpa input-nya "lompat".
            setInputValue(e.target.value)
          }}
          onBlur={() => {
            const trimmed = inputValue.trim()

            if (trimmed === '') {
              setDate(undefined)
              onChange?.(undefined)
              return
            }

            const referenceYear = date ? getYear(date) : getYear(new Date())
            const segments = trimmed.split('/')

            // 3 segmen (bulan/tanggal/tahun) -> tahun dari input.
            // 2 segmen (bulan/tanggal) -> tahun dari referenceYear.
            let parsedDate: Date

            if (segments.length === 3) {
              // Terima tahun 2 digit ("06/22/26") maupun 4 digit ("06/22/2026")
              const yearSegment = segments[2]
              const formatStr =
                yearSegment.length <= 2 ? 'MM/dd/yy' : 'MM/dd/yyyy'
              parsedDate = parse(trimmed, formatStr, new Date())
            } else {
              const partial = parse(trimmed, 'MM/dd', new Date())
              parsedDate = isValid(partial)
                ? setYear(partial, referenceYear)
                : partial
            }

            if (isValid(parsedDate)) {
              setDate(parsedDate)
              setMonth(parsedDate)
              setInputValue(formatDateStr(parsedDate))
              onChange?.(parsedDate)
            } else {
              setInputValue(formatDateStr(date))
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              setOpen(true)
            }
            if (e.key === 'Enter') {
              e.currentTarget.blur() // trigger reformat tanpa nunggu blur manual
            }
          }}
        />
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={disabled}
              className="absolute top-1/2 right-1.5 h-5 w-5 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <CalendarIcon className="h-4 w-4" />
              <span className="sr-only">Pick a date</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent
            className="w-auto overflow-hidden p-0"
            align="end"
            alignOffset={-8}
            sideOffset={10}
          >
            <Calendar
              mode="single"
              selected={date}
              month={month}
              onMonthChange={setMonth}
              onSelect={(selectedDate) => {
                if (selectedDate) {
                  setDate(selectedDate)
                  setInputValue(formatDateStr(selectedDate))
                  onChange?.(selectedDate)
                  setOpen(false)
                }
              }}
              captionLayout="dropdown"
            />
          </PopoverContent>
        </Popover>
      </div>
    </div>
  )
}
