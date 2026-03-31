# Pretext Gravity Workspace

This repo now contains two separate Vite apps that share the same root dependency set.

- `apps/pretext-experiment`: the original interactive Pretext displacement experiment
- `apps/portfolio-site`: the portfolio homepage prototype built from that interaction model

## Run

```bash
npm run dev:experiment
npm run dev:portfolio
```

`npm run dev` defaults to the portfolio site.

## Build

```bash
npm run build:experiment
npm run build:portfolio
```

To build both:

```bash
npm run build
```

## Preview

```bash
npm run preview:experiment
npm run preview:portfolio
```
