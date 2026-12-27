declare namespace App {
    interface Locals {
        /** Only in the routes under `/painel`, after the identity is checked. */
        panel: {
            identity: import("@/lib/identity").Identity
            store: import("@/lib/registration").RegistrationStore
        }
    }
}
