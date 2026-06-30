# StudyScan (Angular)

Angular port of the original Next.js **StudyScan** app — a scientific study analyzer
that checks publication status, evaluates RegenLab/RegenPRP relevance, and includes
an interactive 3D lower-limb anatomy viewer.

Generated with [Angular CLI](https://github.com/angular/angular-cli) 21 (standalone components, lazy routes).

## Architecture (client-only)

The original Next.js app had server-side API routes (`/api/analyze`, `/api/upload`,
`/api/upload-signature`). This port is **client-only**: that logic now runs in the
browser as Angular services.

| Original (Next.js)        | Angular equivalent                                  |
| ------------------------- | --------------------------------------------------- |
| `app/page.tsx`            | `src/app/pages/scanner/`                            |
| `app/anatomy/page.tsx`    | `src/app/pages/anatomy/` (raw three.js, no R3F)     |
| `components/UploadZone`   | `src/app/components/upload-zone/`                   |
| `components/ResultCard`   | `src/app/components/result-card/`                   |
| `components/HistoryList`  | `src/app/components/history-list/`                  |
| `/api/upload`             | `src/app/services/upload.service.ts` (Cloudinary unsigned upload) |
| `/api/analyze`            | `src/app/services/analyze.service.ts` (Gemini REST) |
| `lib/firebase.ts`         | `src/app/services/firebase.service.ts`              |
| `lucide-react`            | `@lucide/angular`                                   |
| `@react-three/fiber/drei` | `three` + `three/examples/jsm` (GLTFLoader, OrbitControls) |

> **Security note:** Because there is no backend, API keys are bundled into the
> browser build. Use keys that are safe to expose and lock them down provider-side
> (HTTP-referrer restrictions on the Gemini/Firebase key, a Cloudinary **unsigned**
> upload preset, and Firestore security rules).

## Configuration

Fill in `src/environments/environment.ts` from your old `.env.local`:

- `NEXT_PUBLIC_FIREBASE_*` → `firebase.*`
- `GEMINI_API_KEY` → `gemini.apiKey`
- `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` → `cloudinary.cloudName`
- Create an **unsigned** Cloudinary upload preset → `cloudinary.uploadPreset`

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
