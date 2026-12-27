import { zodResolver } from "@hookform/resolvers/zod"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { buttonVariants } from "@/lib/button-variants"
import type { Link } from "@/lib/link"
import {
    registrationSchema,
    type FieldProblem,
    type RegistrationData,
    type RegistrationValues,
} from "@/lib/registration/schema"
import { cn } from "@/lib/utils"
import {
    errorProps,
    FieldError,
    TextField,
} from "@/site/components/forms/fields/field"
import {
    FormError,
    type FormErrorData,
} from "@/site/components/forms/form-error"
import {
    SecurityCheck,
    type SecurityCheckData,
} from "@/site/components/forms/security-check"
import { postForm, type FormFailure } from "@/site/lib/forms"

type TextName = Exclude<keyof RegistrationValues, "consent">

export interface RegistrationFormData {
    /** Name of the form for screen readers. */
    title: string
    fields: Record<TextName, { label: string; placeholder: string }>
    required: string
    tooLong: string
    /** Only for the fields that have a format to respect. */
    invalid: Partial<Record<TextName, string>>
    consent: { before: string; link: Link; after: string; error: string }
    submit: { idle: string; sending: string }
    success: { title: string; description: string }
}

interface RegistrationFormProps {
    data: RegistrationFormData
    securityCheck: SecurityCheckData
    formError: FormErrorData
}

/** Use through `registration-form.astro`, which brings the texts. */
export function RegistrationForm({
    data,
    securityCheck,
    formError,
}: RegistrationFormProps) {
    const { title, fields, consent, submit, success } = data
    const [token, setToken] = useState<string | null>(null)
    // A token works once: a new widget brings another after each submission.
    const [checkKey, setCheckKey] = useState(0)
    const [outcome, setOutcome] = useState<"saved" | FormFailure>()

    // No default values: they would erase what was typed before the JavaScript
    // loaded.
    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<RegistrationValues, unknown, RegistrationData>({
        resolver: zodResolver(registrationSchema),
    })

    function textField(name: TextName) {
        const problem = errors[name]?.message as FieldProblem | undefined
        return {
            id: name,
            ...fields[name],
            error:
                problem &&
                (problem === "invalid" ? data.invalid[name] : data[problem]),
            ...register(name),
        }
    }

    async function onSubmit(values: RegistrationData) {
        setOutcome(undefined)
        const result = await postForm("/api/cadastro", { ...values, token })
        // Accepted or not, the server used the token.
        setToken(null)
        setCheckKey((key) => key + 1)
        setOutcome(result.success ? "saved" : result.reason)
    }

    if (outcome === "saved")
        return (
            <div
                // The button that had the focus is gone.
                ref={(message) => message?.focus()}
                tabIndex={-1}
                className="space-y-3 outline-none"
            >
                <h2 className="text-3xl">{success.title}</h2>
                <p>{success.description}</p>
            </div>
        )

    const consentError = errors.consent && consent.error
    return (
        <form
            // Never `get`: what was typed would go to the address of the page.
            method="post"
            noValidate
            aria-labelledby="form-title"
            onSubmit={handleSubmit(onSubmit, () => setOutcome(undefined))}
        >
            <h2 id="form-title" className="sr-only">
                {title}
            </h2>
            <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
                <TextField
                    {...textField("firstName")}
                    autoComplete="given-name"
                />
                <TextField
                    {...textField("lastName")}
                    autoComplete="family-name"
                />
                <TextField
                    {...textField("cpf")}
                    inputMode="numeric"
                    autoComplete="off"
                />
                <TextField
                    {...textField("city")}
                    autoComplete="address-level2"
                />
                <TextField
                    {...textField("email")}
                    type="email"
                    autoComplete="email"
                />
                <TextField
                    {...textField("phone")}
                    type="tel"
                    autoComplete="tel-national"
                />
            </div>

            <div className="my-7">
                <div className="flex items-start gap-3">
                    <input
                        id="consent"
                        type="checkbox"
                        aria-required
                        className="mt-0.75 size-5 shrink-0 accent-chrome"
                        {...errorProps("consent", consentError)}
                        {...register("consent")}
                    />
                    <label htmlFor="consent">
                        {consent.before}
                        {/* In another tab, so that what was typed is not lost. */}
                        <a
                            href={consent.link.href}
                            target="_blank"
                            className="font-semibold underline underline-offset-3"
                        >
                            {consent.link.label}
                        </a>
                        {consent.after}
                    </label>
                </div>
                <FieldError id="consent" error={consentError} />
            </div>

            <SecurityCheck
                key={checkKey}
                data={securityCheck}
                onToken={setToken}
            />
            <button
                type="submit"
                disabled={isSubmitting || !token}
                className={cn(
                    buttonVariants(),
                    "w-full disabled:opacity-60 sm:w-auto sm:min-w-60"
                )}
            >
                {isSubmitting ? submit.sending : submit.idle}
            </button>
            {outcome && <FormError data={formError} reason={outcome} />}
        </form>
    )
}
