import { useState, useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, Calendar } from "lucide-react";

const monthNames = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

interface CalendarPickerProps {
  value: string;
  onChange: (value: string) => void;
  label: string;
  min?: string;
  required?: boolean;
}

export default function CalendarPicker({
  value,
  onChange,
  label,
  min,
  required = false,
}: CalendarPickerProps) {
  const [open, setOpen] = useState(false);
  const [viewDate, setViewDate] = useState(value ? new Date(value) : new Date());
  const inputRef = useRef<HTMLInputElement>(null);
  const calendarRef = useRef<HTMLDivElement>(null);

  const selectedDate = value ? new Date(value) : null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  useEffect(() => {
    if (!open) return;
    function handleClickOutside(event: MouseEvent) {
      if (
        inputRef.current &&
        !inputRef.current.contains(event.target as Node) &&
        calendarRef.current &&
        !calendarRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  function prevMonth() {
    setViewDate((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1));
  }
  function nextMonth() {
    setViewDate((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1));
  }
  function selectDay(day: number) {
    const d = new Date(year, month, day);
    const iso = d.toISOString().slice(0, 10);
    onChange(iso);
    setOpen(false);
  }
  function isDisabled(day: number) {
    if (!min) return false;
    const d = new Date(year, month, day);
    d.setHours(12, 0, 0, 0);
    const minDate = new Date(min);
    minDate.setHours(12, 0, 0, 0);
    return d < minDate;
  }
  function isSelected(day: number) {
    if (!selectedDate) return false;
    return (
      selectedDate.getFullYear() === year &&
      selectedDate.getMonth() === month &&
      selectedDate.getDate() === day
    );
  }

  return (
    <div className="calendar-picker-wrapper" ref={inputRef}>
      <label className="calendar-picker-label">{label}{required && " <span className=\"required\">*</span>"}</label>
      <div className="calendar-picker-input" onClick={() => setOpen(true)}>
        <Calendar size={14} aria-hidden="true" />
        <span>{value || "Select date"}</span>
        <button type="button" className="calendar-picker-toggle" aria-label="Open calendar">
          <span aria-hidden="true">&#9660;</span>
        </button>
      </div>
      {open && (
        <div className="calendar-picker-dropdown" ref={calendarRef}>
          <div className="calendar-header">
            <button type="button" className="calendar-nav" onClick={prevMonth} aria-label="Previous month">
              <ChevronLeft size={16} />
            </button>
            <span className="calendar-month-year">
              {monthNames[month]} {year}
            </span>
            <button type="button" className="calendar-nav" onClick={nextMonth} aria-label="Next month">
              <ChevronRight size={16} />
            </button>
          </div>
          <div className="calendar-grid">
            <div className="calendar-weekday">Sun</div>
            <div className="calendar-weekday">Mon</div>
            <div className="calendar-weekday">Tue</div>
            <div className="calendar-weekday">Wed</div>
            <div className="calendar-weekday">Thu</div>
            <div className="calendar-weekday">Fri</div>
            <div className="calendar-weekday">Sat</div>
            {[...Array(firstDay)].map((_, i) => (
              <div key={`empty-${i}`} className="calendar-day empty" />
            ))}
            {[...Array(daysInMonth)].map((_, day) => {
              const d = day + 1;
              const disabled = isDisabled(d);
              const selected = isSelected(d);
              return (
                <button
                  key={d}
                  type="button"
                  className={`calendar-day ${selected ? "selected" : ""} ${disabled ? "disabled" : ""}`}
                  onClick={() => !disabled && selectDay(d)}
                  disabled={disabled}
                  aria-label={new Date(year, month, d).toLocaleDateString()}
                >
                  {d}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}