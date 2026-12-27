import { cva } from "class-variance-authority"

/** Look of the site's buttons. The text over turquoise is always dark. */
export const buttonVariants = cva(
    "inline-flex items-center justify-center rounded-xl bg-primary text-center leading-[1.2] font-semibold text-primary-foreground transition-colors hover:bg-primary-hover",
    {
        variants: {
            size: {
                default: "min-h-13 px-6.5 py-3",
                compact: "min-h-11 px-4.5 py-2",
            },
        },
        defaultVariants: { size: "default" },
    }
)
