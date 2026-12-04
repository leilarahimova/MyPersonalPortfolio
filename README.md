# Leyla Rahimova Personal Portfolio

A responsive personal portfolio built with HTML, CSS, and JavaScript for the SITE 1101 Individual Project. The design follows a warm hamster-inspired journey, beginning with an animated introduction and continuing through five connected rooms.

## Pages

- `index.html` - home page and animated intro
- `about.html` - background, skills, and interactive learning journey
- `projects.html` - four collectible project milestones: Logic Gates, Hour of AI & Code, EV3 Robotics, and the personal portfolio
- `hamster.html` - the warm, story-led hamster kingdom, its quiet portfolio guide, Spiderhamster chapters, daily photo stories, and the playable Snack Dash
- `memories.html` - a scrapbook-style journal of individual photo memories and personal stories

## Run locally

Open `index.html` directly in a browser or use a local server such as the VS Code Live Server extension. The shared wheel navigation links all five pages; the intro appears on the first Home visit in a browser session.

## Deploy with GitHub Pages

This is a static site and does not require a build step. In the repository settings, open **Pages**, select **Deploy from a branch**, then choose the `main` branch and `/ (root)` as the folder. GitHub Pages will publish `index.html` and the linked CSS, JavaScript, and image folders; keep the existing root-level structure so relative asset paths continue to work. The published URL is shown in the Pages settings.

## Project structure

- `index.html` - animated welcome intro and Home page
- `css/styles.css` - shared responsive design and intro animations
- `css/wheel-navigation.css` - responsive wheel launcher, dialog, and destination page components
- `js/main.js` - intro and interactive About journey behavior
- `js/wheel-navigation.js` - shared accessible navigation, wheel motion, and page transitions
- `hamster/` - hamster poses, separate left- and right-facing game sprites, wheel illustrations, the HEIC master rim, and its centered transparent PNG web render
- `myhamster/` - original hamster photos and optimized JPEGs used by the kingdom stories, including the off-duty resting photo
- `css/classified-hamster.css` and `js/hamster-game.js` - page-specific warm styling and the Snack Dash game with levels, power-ups, high scores, and hidden achievements
- `project 1,2,3/` - project photos, including optimized browser-ready JPEGs for the Hour of AI & Code and EV3 Robotics images
- `memories/` - optimized browser-ready JPEGs for the supplied memory photos

## Technologies

HTML5, CSS3, and vanilla JavaScript, deployed as a static site with GitHub Pages.

## AI-assisted development

AI-assisted tools supported brainstorming, implementation, troubleshooting, and iterative refinement. The project author reviewed and adapted the generated work and tested the site across its pages and screen sizes.
