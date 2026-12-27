import type { ComponentProps } from "react"

/** The error of a control goes under it, tied by `errorProps`. */
export function FieldError({ id, error }: { id: string; error?: string }) {
    if (!error) return null
    return (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-destructive">
            {error}
        </p>
    )
}

/** Attributes of a control that has a `<FieldError>` with the same `id`. */
export const errorProps = (id: string, error?: string) =>
    error ? { "aria-invalid": true, "aria-describedby": `${id}-error` } : {}

interface TextFieldProps extends ComponentProps<"input"> {
    id: string
    label: string
    error?: string
}

/** Name, control and error of a one-line field. */
export function TextField({ id, label, error, ...props }: TextFieldProps) {
    return (
        <div>
            <label htmlFor={id} className="mb-1.5 block w-fit font-semibold">
                {label}
            </label>
            <input
                id={id}
                aria-required
                className="block h-13 w-full rounded-xl border border-muted-foreground bg-background px-4 placeholder:text-muted-foreground aria-invalid:border-destructive"
                {...errorProps(id, error)}
                {...props}
            />
            <FieldError id={id} error={error} />
        </div>
    )
}
