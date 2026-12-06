# RightsHub API

Express 5 + TypeScript API. Run `npm run dev:api` from the repository root after configuring `.env` and starting MongoDB.

## Foundation route

- `GET /api/v1/health` — database-independent service health response.

Routes are versioned under `/api/v1`. Errors use stable machine-readable codes. Environment configuration is validated at startup. Helmet, bounded JSON parsing and an explicit CORS origin are enabled.

Rights holder, asset, license, royalty and usage APIs are not part of Milestone 1.
