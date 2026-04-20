// Server entry point — import from API route handlers only. Imports
// Node/Next server-only modules (next/server's `after`, Resend, etc.)
// and will fail the build if pulled into a client bundle.
export { createSubmitHandler } from "./server/submit-handler";
export type { SubmitHandlerOptions } from "./server/submit-handler";
