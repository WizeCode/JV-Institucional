import { zodResolver } from "@hookform/resolvers/zod"
import { useState, type ChangeEvent } from "react"
import { useForm } from "react-hook-form"
import { buttonVariants } from "@/lib/button-variants"
import { formatCep } from "@/lib/cep"
import { whatsappUrl } from "@/lib/contact"
import { formatCpf } from "@/lib/cpf"
import { formatDate } from "@/lib/date"
import type { Link } from "@/lib/link"
import { trackLead } from "@/lib/measurement"
import { formatPhone } from "@/lib/phone"
import {
    registrationSchema,
    type FieldProblem,
    type RegistrationValues,
} from "@/lib/registration/schema"
import { cn } from "@/lib/utils"
import {
    ChoiceField,
    errorProps,
    FieldError,
    TextAreaField,
    TextField,
} from "@/site/components/forms/fields/field"
import { maskInput } from "@/site/components/forms/fields/mask-input"
import {
    FormError,
    type FormErrorData,
} from "@/site/components/forms/form-error"
import {
    SecurityCheck,
    type SecurityCheckData,
} from "@/site/components/forms/security-check"
import { postForm, type FormFailure } from "@/site/lib/forms"

type QuestionName = "hasCreditRestriction" | "hasDriversLicense"
type TextName = Exclude<keyof RegistrationValues, "consent" | QuestionName>

interface Question {
    label: string
    hint?: string
    yes: string
    no: string
}

export interface RegistrationFormData {
    /** Name of the form for screen readers. */
    title: string
    fields: Record<TextName, { label: string; placeholder: string }>
    questions: Record<QuestionName, Question>
    required: string
    /** A question left without an answer. */
    choose: string
    tooLong: string
    /** Only for the fields that have a format to respect. */
    invalid: Partial<Record<TextName, string>>
    consent: { before: string; link: Link; after: string; error: string }
    submit: { idle: string; sending: string }
    success: {
        title: string
        description: string
        whatsapp: { button: string; beforeName: string; afterName: string }
    }
}

interface RegistrationFormProps {
    data: RegistrationFormData
    securityCheck: SecurityCheckData
    formError: FormErrorData
}

/**
 * What was answered before the JavaScript loaded. React Hook Form keeps what was
 * typed, but would uncheck the second option of a question.
 */
function chosenBefore(name: QuestionName) {
    if (typeof document === "undefined") return undefined
    const chosen = document.querySelector<HTMLInputElement>(
        `input[name="${name}"]:checked`
    )
    return chosen?.value as "yes" | "no" | undefined
}

/** Use through `registration-form.astro`, which brings the texts. */
export function RegistrationForm({
    data,
    securityCheck,
    formError,
}: RegistrationFormProps) {
    const { title, fields, questions, consent, submit, success } = data
    const [token, setToken] = useState<string | null>(null)
    // A token works once: a new widget brings another after each submission.
    const [checkKey, setCheckKey] = useState(0)
    const [failure, setFailure] = useState<FormFailure>()
    /** First name of the Candidata whose Cadastro was saved. */
    const [savedName, setSavedName] = useState<string>()

    // No default values other than what is on the screen: they would erase what
    // was typed before the JavaScript loaded.
    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<RegistrationValues>({
        // The server receives what was typed, and checks and converts it itself.
        resolver: zodResolver(registrationSchema, undefined, { raw: true }),
        defaultValues: {
            hasCreditRestriction: chosenBefore("hasCreditRestriction"),
            hasDriversLicense: chosenBefore("hasDriversLicense"),
        },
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

    /** A text field that is formatted while it is being typed. */
    function maskedField(
        name: TextName,
        format: Parameters<typeof maskInput>[1]
    ) {
        const field = textField(name)
        return {
            ...field,
            onChange(event: ChangeEvent<HTMLInputElement>) {
                maskInput(event.target, format)
                return field.onChange(event)
            },
        }
    }

    function choiceField(name: QuestionName) {
        const { label, hint, yes, no } = questions[name]
        return {
            id: name,
            label,
            hint,
            options: [
                { value: "yes", label: yes },
                { value: "no", label: no },
            ],
            error: errors[name] && data.choose,
            ...register(name),
        }
    }

    async function onSubmit(values: RegistrationValues) {
        setFailure(undefined)
        const result = await postForm("/api/cadastro", { ...values, token })
        // Accepted or not, the server used the token.
        setToken(null)
        setCheckKey((key) => key + 1)
        if (!result.success) return setFailure(result.reason)
        setSavedName(values.firstName.trim())
        trackLead()
    }

    if (savedName !== undefined) {
        const { button, beforeName, afterName } = success.whatsapp
        return (
            <div
                // The button that had the focus is gone.
                ref={(message) => message?.focus()}
                tabIndex={-1}
                className="space-y-3 outline-none"
            >
                <h2 className="text-3xl">{success.title}</h2>
                <p>{success.description}</p>
                <a
                    href={whatsappUrl(beforeName + savedName + afterName)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(buttonVariants(), "w-full sm:w-auto")}
                >
                    {button}
                </a>
            </div>
        )
    }

    const consentError = errors.consent && consent.error
    return (
        <form
            // Never `get`: what was typed would go to the address of the page.
            method="post"
            noValidate
            aria-labelledby="form-title"
            onSubmit={handleSubmit(onSubmit, () => setFailure(undefined))}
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
                    {...maskedField("birthDate", formatDate)}
                    inputMode="numeric"
                    autoComplete="bday"
                />
                <TextField
                    {...maskedField("cpf", formatCpf)}
                    inputMode="numeric"
                    autoComplete="off"
                />
                <TextField
                    {...textField("address")}
                    autoComplete="street-address"
                    className="sm:col-span-2"
                />
                <TextField
                    {...maskedField("zipCode", formatCep)}
                    inputMode="numeric"
                    autoComplete="postal-code"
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
                    {...maskedField("phone", formatPhone)}
                    type="tel"
                    autoComplete="tel-national"
                />
                <TextField
                    {...textField("instagram")}
                    autoCapitalize="none"
                    autoComplete="off"
                />
                <ChoiceField
                    {...choiceField("hasCreditRestriction")}
                    className="sm:col-span-2"
                />
                <ChoiceField
                    {...choiceField("hasDriversLicense")}
                    className="sm:col-span-2"
                />
                <TextAreaField
                    {...textField("about")}
                    className="sm:col-span-2"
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
            {failure && <FormError data={formError} reason={failure} />}
        </form>
    )
}
