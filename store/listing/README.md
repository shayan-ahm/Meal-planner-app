# App Store page text per language

One file per App Store locale. Fields map to App Store Connect:
`name` (max 30), `subtitle` (max 30), `keywords` (max 100 bytes), `promotionalText` (max 170), `description` (max 4000).

- French: fr-FR (France) and fr-CA (Canada: "épicerie", "souper")
- Spanish: es-ES (Spain) and es-MX (Mexico/Latin America: "súper")
- Portuguese: pt-BR, German: de-DE, Arabic: ar-SA
- Farsi: Apple has no Persian App Store locale, so Farsi speakers see the English page. The app itself is fully in Farsi.

Add these to the next App Store version (after 1.0), together with the build that has the languages.
`CFBundleLocalizations` in app.json makes the App Store list the languages; it takes effect with the next native build.
