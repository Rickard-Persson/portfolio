# Portfolio — project brief & decision log

This file is the shared memory for the project. Read it at the start of every session.
Answers can be written in Swedish or English.

## Decided
- Site language: English
- Focus: 3D and product visualization (renders + video)
- Purpose: show work from studies when applying for jobs and internships
- Hosting: GitHub Pages to start, own domain later

## Brief

### Purpose
Job and internship applications. The visitor is a recruiter, studio lead or art director
who will spend a minute or two. They should quickly see the quality of the work and
be able to dig into individual projects.

### Structure
1. Home: showreel at the top (cut of several projects), then project grid
2. Project pages: one per project
3. About

### Projects
About half a year of work so far — few projects. TODO: list them and the material for each.

### 3D on the web
Mainly renders and video. Possibly one interactive model as a highlight (not core).

### References
- linakarlstrom.com — the simplicity; bold sans + serif for longer text
- inksaw.com — the "cool" factor
- lucerra.co — hover effect on project images
- elizapa.com — okay
- mathiasadolfsson.dev — okay

### Look & feel
Minimal, not cluttered, but should stand out — probably through the projects themselves.
Type: fairly bold sans-serif + a serif for longer texts.
Colour: simple. Main colour beige around #EDE4CA + a few complementary colours.

### Open questions
- Is there enough material for a strong showreel yet?
- Does #EDE4CA as background work next to renders (colour cast on whites)?
- Light/warm (beige) vs dark/"cool" references — where does the coolness come from?

## Decision log
<!-- date — decision — why -->
- 2026-12-21 — English site, minimal direction, beige base, GitHub Pages first
- 2026-12-21 — First draft: plain HTML/CSS/JS, no build step — works directly on GitHub Pages, easy to read and edit
- 2026-12-21 — Type: Archivo (bold, expanded width) for display/UI, Newsreader (serif) for body text — both Google Fonts
- 2026-12-21 — Colour: page #F2ECDA (lighter step of #EDE4CA, to protect renders' whites), #EDE4CA for surfaces/footer, ink #1E1C17
- 2026-12-21 — Signature interaction: project tiles play a video preview on hover + a "View project" label follows the cursor

## Structure
- index.html — intro, showreel, project grid
- projects/sample-project.html — template for a project page (copy it per project)
- about.html
- css/style.css, js/main.js
- assets/ — media, see assets/README.md for export sizes
