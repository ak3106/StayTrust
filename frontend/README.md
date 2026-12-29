# StayTrust frontend

React + Vite + Tailwind CSS v4 frontend for the StayTrust rental trust platform.

## Run locally

1. Start the backend from `staytrust-backend/`.
2. Copy `.env.example` to `.env` if needed and set `VITE_API_URL`.
3. Run `npm install` and `npm run dev`.

The default API URL is `http://localhost:5000/api`.

## Included flows

- JWT login, registration, session restoration, and development demo switching
- Public property search and property details
- Landlord property creation and editing
- Tenant stay requests and landlord acceptance
- Mutual move-out workflow and double-blind reviews
- Profile editing, profile picture URLs, password change, and password recovery
- Role-aware dashboards, protected routes, loading states, empty states, and API toasts

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
