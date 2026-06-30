/**
 * Client-side configuration for StudyScan (Angular).
 *
 * NOTE: This app was converted to a CLIENT-ONLY architecture, so these keys are
 * bundled into the browser build. Use keys that are safe to expose publicly and
 * lock them down with provider-side restrictions (HTTP referrer / domain limits,
 * Cloudinary unsigned upload presets, Firestore security rules, etc.).
 *
 * Fill these in from your old Next.js `.env.local`:
 *   NEXT_PUBLIC_FIREBASE_*            -> firebase.*
 *   GEMINI_API_KEY                    -> gemini.apiKey
 *   NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME -> cloudinary.cloudName
 *   (create an UNSIGNED upload preset) -> cloudinary.uploadPreset
 */
export const environment = {
  production: true,

  firebase: {
    apiKey: '',
    authDomain: '',
    projectId: '',
    storageBucket: '',
    messagingSenderId: '',
    appId: '',
    measurementId: '',
  },

  gemini: {
    apiKey: '',
  },

  cloudinary: {
    cloudName: '',
    // Create an UNSIGNED upload preset in the Cloudinary dashboard
    // (Settings -> Upload -> Upload presets) and put its name here.
    uploadPreset: '',
  },
};
