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
1. Home: one screen. Name, role and nav on the left with a project index; projects as looping video cards on a 3D drum on the right
2. Project pages: one per project (brief, approach, result, images, optional 3D model)
3. About: text left, Rickard's own 3D object right

### Projects
About half a year of work so far — few projects. TODO: list them and the material for each.

### References
- gabrielbeaugonin.com — main reference: simplicity, one screen, video cards on a drum, 3D object on About
- linakarlstrom.com — simplicity; bold sans + serif for longer text
- inksaw.com — the "cool" factor
- lucerra.co — hover effect on project images
- elizapa.com, mathiasadolfsson.dev — okay

### Look & feel
Minimal, not cluttered. The projects are what stands out, not the chrome.

## Media per project
- loop.mp4 — 5:4 (e.g. 1350×1080), 4–8 s seamless loop, no audio, H.264, under 4 MB. Shown on the home carousel
- hero.mp4 / hero.jpg — 16:9, top of the project page
- stills — WebP, see assets/README.md
- About: one .glb model, under 5 MB

## Files
- index.html — home with the drum carousel
- projects/sample-project.html — template for a project page (copy it per project)
- about.html
- css/style.css, js/main.js
- assets/ — media, see assets/README.md for export sizes

## Decision log
<!-- date — decision — why -->
- 2026-12-21 — English site, minimal direction, GitHub Pages first
- 2026-12-21 — Plain HTML/CSS/JS, no build step — works directly on GitHub Pages, easy to read and edit
- 2026-12-21 — Draft 2 replaces draft 1 (grid + showreel). Separate showreel dropped: the carousel is the reel
- 2026-12-21 — Made the reference our own: the project index on the left follows the drum and works as navigation; About shows Rickard's own 3D object
- 2026-12-21 — Colour (chosen by Claude, Rickard had no preference): warm neutral #F3F2EE background so renders keep true colour; ink #171614; #EDE4CA as the single accent for hover states. Colour on the page comes from each project's own loop
- 2026-12-21 — Type: Archivo (400–600) for UI and headings, Newsreader for longer text
- 2026-12-21 — Mobile: no drum, a plain vertical list of cards
- 2026-12-21 — Drum loops endlessly (last → first); index clicks take the shortest way round
- 2026-12-21 — Liquid hover on the active card (WebGL, cursor drags the surface, spring wobbles back). Tuning constants at the top of the liquid block in js/main.js. Needs http(s) to work with real video — test on GitHub Pages or a local server, not by double-clicking index.html
- 2026-12-21 — Course guide checked against the site: name + tagline on every page, contact/CV never more than one click away, photo of Rickard on About
- 2026-12-21 — Added CV pill (downloads assets/cv/Rickard-Persson-CV.pdf), Instagram/Sketchfab/LinkedIn links under the nav, contact block + portrait on About
- 2026-12-21 — Social links moved: home = bottom of left column under the scroll hint; About = inside the contact block
