import { Input, Label, TextField } from "@heroui/react";
import type { ReactNode } from "react";

export function Field({
  label,
  name,
  type = "text",
  placeholder,
  value,
  onChange,
  autoComplete,
  trailing,
}: {
  label: string;
  name: string;
  type?: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete?: string;
  trailing?: ReactNode;
}) {
  return (
    <TextField className="form-field" name={name} isRequired>
      <Label>{label}</Label>
      <div className="input-wrap">
        <Input
          type={type}
          placeholder={placeholder}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoComplete={autoComplete}
        />
        {trailing}
      </div>
    </TextField>
  );
}
