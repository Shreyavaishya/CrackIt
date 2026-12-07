
"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import type {
  Control,
  FieldValues,
  Path,
} from "react-hook-form";

import {
  FormField as ControlledFormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";

import { Input } from "@/components/ui/input";

interface FormFieldProps<T extends FieldValues> {
  control: Control<T>;
  name: Path<T>;
  label: string;
  placeholder?: string;
  type?: "text" | "email" | "password";
  autoComplete?: string;
  disabled?: boolean;
}

const FormField = <T extends FieldValues>({
  control,
  name,
  label,
  placeholder,
  type = "text",
  autoComplete,
  disabled = false,
}: FormFieldProps<T>) => {
  const [showPassword, setShowPassword] = useState(false);

  const isPassword = type === "password";

  return (
    <ControlledFormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className="gap-2">

          <FormLabel className="text-sm font-medium">
            {label}
          </FormLabel>

          <div className="relative">
            <FormControl>
              <Input
                {...field}
                type={
                  isPassword && showPassword
                    ? "text"
                    : type
                }
                placeholder={placeholder}
                autoComplete={autoComplete}
                disabled={disabled}
                className={isPassword ? "pr-12" : undefined}
              />
            </FormControl>

            {isPassword && (
              <button
                type="button"
                disabled={disabled}
                onClick={() =>
                  setShowPassword((previous) => !previous)
                }
                aria-label={
                  showPassword
                    ? "Hide password"
                    : "Show password"
                }
                className="absolute right-1 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
              >
                {showPassword ? (
                  <EyeOff className="size-4" />
                ) : (
                  <Eye className="size-4" />
                )}
              </button>
            )}
          </div>

          <FormMessage
            role="alert"
            className="text-xs leading-relaxed"
          />

        </FormItem>
      )}
    />
  );
};

export default FormField;
