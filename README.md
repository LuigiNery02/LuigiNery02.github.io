# Luigi Nery | Game Developer Portfolio

My game development portfolio, with my projects, side projects, skills and experience. Each project page shows what I did in it, split by area (programming, game design, art, animation, audio and more), with videos, images and playable builds.

**[See Page](https://luiginery02.github.io)**

## Built With

- HTML, CSS and JavaScript (ES modules), with no frameworks or build step
- All content stored in JSON files, so adding a project doesn't require touching the code
- Hosted on GitHub Pages

## Structure

```
assets/              Images, videos, icons and downloads
css/                 Global styles, components and page styles
js/
  components/        Reusable UI pieces (cards, modals, navigation)
  data/              All site content in JSON
    projects/        One file per project
    side-projects/   One file per side project
  pages/             Script for each page
  systems/           Data loading, rich text and shared logic
games/               WebGL builds embedded in the site
```

## Running Locally

The pages load their content with `fetch`, so they need to be served by a local server instead of opened directly as files. For example, with the Live Server extension in VS Code, or:

```
npx serve .
```

`validate.html` checks every JSON file and lists any missing field or broken reference.

## License

The code is free to read and learn from. The texts, images, videos, music and games belong to me and can't be reused without permission.
