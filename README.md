# NUMERIS — Precision Calculator

An original, offline-ready calculator project by **Shubham Molke**. Developed as Task 2: Build a Calculator using HTML, CSS and JavaScript.

## Run
Extract the ZIP and open `index.html` in a recent Chrome, Edge, Firefox or Safari browser. No packages, API keys, CDN, internet or build step are required. For a local development server, run `python -m http.server 8080` in this folder and visit `http://localhost:8080`.

## Highlights
- Animated, skippable Canvas launch sequence with orbiting mathematical symbols; respects reduced-motion preferences.
- Standard arithmetic: addition, subtraction, multiplication, division, decimal input, percentage, sign toggle, all clear, backspace, live previews and equals.
- Scientific calculator with parentheses, powers, factorial, logarithms, absolute value, square roots, trigonometry, π, e and DEG/RAD.
- Dedicated expression evaluator using a tokenizer and recursive descent parser; **no eval() or Function()**.
- Memory: MC, MR, M+, M−, MS.
- Searchable history, restore and delete individual calculations, clear all, CSV export.
- Device-local persistence for history, memory, mode, theme and angle unit when browser storage is available.
- Dark/light themes, keyboard controls, copy result, responsive mobile layout and accessibility labels.

## Keyboard
| Key | Action |
| --- | --- |
| 0–9, . | Numbers and decimal point |
| +, -, *, / | Arithmetic |
| ( ), ^, %, ! | Grouping, power, percentage, factorial |
| Enter or = | Calculate |
| Esc or Delete | Clear |
| Backspace | Delete last input |
| Alt + S | Switch mode |

## Design and behavior
NUMERIS uses mathematical expression semantics and normal operator precedence. Percent is a postfix operation meaning divide by 100 (for example, 200 × 10% = 20). Power is right-associative, so 2^3^2 = 512. The engine uses JavaScript floating-point numbers, not arbitrary-precision decimal arithmetic, and rounds displayed values to 15 significant digits. Factorial supports integers from 0 to 170. If opening from a local file blocks persistent storage or clipboard access, calculations still work and clipboard copy falls back to legacy browser support.

## Project structure
```
NUMERIS/
  index.html             App and calculator layout
  css/style.css          Responsive design, themes and animation
  js/engine.js           Safe arithmetic expression parser
  js/app.js              UI, persistence, keyboard and intro animation
  tests/engine.test.cjs  Node.js engine tests
  tests/app.test.cjs     Controller smoke tests (mock DOM)
  README.md              Run instructions and documentation
```

## Engine tests
Run `node tests/engine.test.cjs` from the project directory (Node.js required only for tests). Run `node tests/app.test.cjs` for controller smoke tests with a lightweight mock DOM. Browser use itself requires no Node.js.

## Deployment
This is a static frontend. Upload the project folder to GitHub Pages, Netlify, Vercel, or another static host. Use the project root as the publish directory. No backend is required.

Designed as a standalone academic/internship portfolio project.
