import { Icon } from "../design/icons";

/**
 * Date picker bound to a canonical ISO Gregorian date (`YYYY-MM-DD`).
 */
export function DatePicker({
  value,
  onChange,
  label,
}: {
  value: string | null | undefined;
  onChange: (iso: string | null) => void;
  label: string;
}) {
  return (
    <label className="input date">
      <Icon name="calendar" size={15} />
      <input type="date" aria-label={label} value={value ?? ""} onChange={(e) => onChange(e.target.value || null)} />
    </label>
  );
}
