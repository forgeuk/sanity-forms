# @forge/sanity-forms-plugin

Shared Sanity-backed forms package extracted from Skinbase.

## Entry points

- `@forge/sanity-forms-plugin`
- `@forge/sanity-forms-plugin/client`
- `@forge/sanity-forms-plugin/server`

## Host integration

- Add the package to `transpilePackages` in `next.config.ts`
- Register schemas with `createFormBuilderSchemas({ privacyPolicyRefTypes: [...] })`
- Mount the submit handler in an App Router route
