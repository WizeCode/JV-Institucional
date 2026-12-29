import { Fragment, type ComponentProps } from "react"
import { cn } from "@/lib/utils"

/** The error of a control goes under it, tied by `errorProps`. */
export function FieldError({ id, error }: { id: string; error?: string }) {
    if (!error) return null
    return (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-destructive">
            {error}
        </p>
    )
}

/**
 * Attributes of a control that has a `<FieldError>` with the same `id`, and
 * maybe a hint with the id `<id>-hint`.
 */
export const errorProps = (id: string, error?: string, hint?: string) => {
    const description = [hint && `${id}-hint`, error && `${id}-error`]
        .filter(Boolean)
        .join(" ")
    return {
        ...(error && { "aria-invalid": true }),
        ...(description && { "aria-describedby": description }),
    }
}

const BOX =
    "block w-full rounded-xl border border-muted-foreground bg-background px-4 placeholder:text-muted-foreground aria-invalid:border-destructive"

interface TextFieldProps extends ComponentProps<"input"> {
    id: string
    label: string
    error?: string
}

/** Name, control and error of a one-line field. */
export function TextField({
    id,
    label,
    error,
    className,
    ...props
}: TextFieldProps) {
    return (
        <div className={className}>
            <label htmlFor={id} className="mb-1.5 block w-fit font-semibold">
                {label}
            </label>
            <input
                id={id}
                aria-required
                className={cn(BOX, "h-13")}
                {...errorProps(id, error)}
                {...props}
            />
            <FieldError id={id} error={error} />
        </div>
    )
}

interface TextAreaFieldProps extends ComponentProps<"textarea"> {
    id: string
    label: string
    error?: string
}

/** Name, control and error of a field of free text, which may be left empty. */
export function TextAreaField({
    id,
    label,
    error,
    className,
    ...props
}: TextAreaFieldProps) {
    return (
        <div className={className}>
            <label htmlFor={id} className="mb-1.5 block w-fit font-semibold">
                {label}
            </label>
            <textarea
                id={id}
                rows={3}
                className={cn(BOX, "py-3")}
                {...errorProps(id, error)}
                {...props}
            />
            <FieldError id={id} error={error} />
        </div>
    )
}

interface ChoiceFieldProps extends ComponentProps<"input"> {
    id: string
    label: string
    /** Why it is asked, under the question. */
    hint?: string
    error?: string
    options: { value: string; label: string }[]
    className?: string
}

/** A question with one answer among a few, none of them chosen at first. */
export function ChoiceField({
    id,
    label,
    hint,
    error,
    options,
    className,
    ...props
}: ChoiceFieldProps) {
    return (
        <fieldset
            role="radiogroup"
            aria-required
            {...errorProps(id, error, hint)}
            className={className}
        >
            <legend className="font-semibold">{label}</legend>
            {hint && (
                <p
                    id={`${id}-hint`}
                    className="mt-1 text-sm text-muted-foreground"
                >
                    {hint}
                </p>
            )}
            <div className="mt-2">
                {options.map((option) => (
                    <Fragment key={option.value}>
                        <label className="mr-6 inline-block py-1">
                            <input
                                type="radio"
                                value={option.value}
                                className="mr-2 size-5 align-text-bottom accent-chrome"
                                {...props}
                            />
                            {option.label}
                        </label>{" "}
                    </Fragment>
                ))}
            </div>
            <FieldError id={id} error={error} />
        </fieldset>
    )
}
