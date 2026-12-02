# Product Catalog — SAPUI5 / PostgreSQL

A SAPUI5 application using the Horizon theme and OData V4. The current local and Render deployments persist products and stock movements in PostgreSQL through a Node.js CAP service. The catalog uses database records, not mock data. This project is not currently connected to SAP S/4HANA or ABAP RAP.

## Project structure

- `ui/` — SAPUI5 frontend with OData V4 integration, search, product and stock management, and optional sign-in/registration redirects.
- `local-backend/` — active Node.js CAP OData V4 service, backed by PostgreSQL locally and on Render.
- `abap/` — optional ABAP RAP source templates; not used by the current application deployment.
- `approuter/` and `mta.yaml` — optional SAP BTP deployment scaffolding; not used by the current local or Render deployments.

## Current architecture and security

The UI5 frontend calls the CAP OData V4 service in `local-backend/`. CAP persists products in PostgreSQL and stock receipts/issues in an append-only movement table; the displayed stock is calculated from those movements. Local PostgreSQL runs in Docker. Render runs the same CAP service with a managed PostgreSQL database. The UI5 browser runtime is SAPUI5 1.120.52; UI5 CLI uses framework configuration 1.120.0 for local serving/build tooling.

The current app does not integrate a real identity provider or role-based authorization. The sign-in and registration buttons only redirect when `loginUrl` or `registerUrl` is explicitly configured; otherwise they show informational messages. Render configures CAP's `dummy` authentication, so anyone who can reach the public API can read and modify catalog data. Use the Render deployment only for non-sensitive demonstrations. Do not treat UI controls as access control.

The `abap/`, `approuter/`, and `mta.yaml` files are optional integration/deployment scaffolding. They are not part of the active local or Render stack and have not been deployed to SAP S/4HANA or BTP. See [abap/README.md](abap/README.md) for the status of those templates.

## Run the UI locally

Prerequisites: Node.js 18+, npm and browser access to the SAPUI5 CDN. Open PowerShell in the project root and run:

```powershell
cd .\ui
npm.cmd install
npm.cmd start
```

Wait for UI5 CLI to report that the server is running, then open **http://localhost:8080/index.html**. Press `Ctrl+C` in the terminal to stop the server. If the browser does not open automatically, navigate to the URL manually. To start the server without opening a browser:

```powershell
npm.cmd run start:no-open
```

The UI5 CLI serves the configured SAPUI5 framework resources locally under `/resources`. The first run may need internet access so UI5 CLI can download the configured framework version. Start the frontend with `npm.cmd start` from `ui/`; a plain static file server does not provide the `/resources` endpoint. For the full application, also start the local CAP/PostgreSQL backend as described below. The default UI config uses the UI5 dev-server proxy and requires no SAP system.

### Run with the local PostgreSQL backend

For local development, run the CAP OData V4 service and PostgreSQL database. This is the application's active backend. The service exposes the OData V4 entities used by the UI.

1. Install Node.js 18+ and Docker Desktop, then start Docker Desktop.
2. In the first PowerShell window, run:

   ```powershell
   cd .\local-backend
   npm.cmd install
   npm.cmd run db:up
   docker compose ps
   npm.cmd run db:deploy
   npm.cmd start
   ```

   Wait until the `db` service reports `healthy` before running the deploy command. Keep this terminal open while using the application.
3. Confirm that `http://localhost:4004/sap/opu/odata4/sap/zui_product_catalog_o4/srvd/sap/zui_product_catalog/0001/$metadata` returns OData metadata.
4. In a second PowerShell window, run:

   ```powershell
   cd .\ui
   npm.cmd install
   npm.cmd start
   ```

5. Open `http://localhost:8080/index.html`. The UI5 dev server proxies the frontend's same-origin OData requests to the local CAP backend on port 4004.

The local database starts empty and persists records in a Docker volume. PostgreSQL uses host port `5433` (container port `5432`) to avoid conflicts with a locally installed database. The UI5 dev server proxies OData requests on port `8080` to CAP on port `4004`, avoiding browser CORS restrictions. It is not seeded with mock catalog data. To remove the database and all locally created records, run `docker compose down -v` from `local-backend/`. The local stack does not connect to a real identity provider or enforce application roles. The optional ABAP templates are not used by it.

### Troubleshooting local startup

- `npm` or `ui5` is not found: install Node.js 18+ and reopen PowerShell.
- `package.json` is not found: change to the `ui` directory with `cd .\ui` before running npm commands.
- Port 8080 is already in use: run `npx.cmd ui5 serve --port 8081 --open index.html`, then open **http://localhost:8081/index.html**.
- The page is blank and `sap-ui-core.js` fails: start the app with `npm.cmd start` from `ui/` so UI5 CLI can serve `/resources/sap-ui-core.js`; do not use a plain static server. If UI5 CLI reports that it cannot download framework resources, allow access to `https://ui5.sap.com` and restart the server.
- The UI shell should still render if the backend is unavailable. If the catalog does not load, check the service URL in `config.js`, confirm that `$metadata` responds successfully from the browser, and verify that the CAP backend and PostgreSQL are running.

## Optional SAP deployment scaffolding

SAP S/4HANA and BTP are not currently used by this application. The ABAP RAP source files, approuter configuration, and `mta.yaml` are optional scaffolding only; they are not a configured or verified deployment. The active deployment instructions are the local Docker/PostgreSQL setup and the Render demo below.

## Deploy the demo stack to Render

The included Render Blueprint deploys the SAPUI5 frontend as a static site, the CAP OData V4 backend as a Node.js web service, and a managed PostgreSQL database. Render configures CAP's `dummy` authentication strategy, so anyone who can reach the public API can read and change catalog data. Use it only for non-sensitive demonstrations, not production data.

1. Push this repository to a GitHub repository that Render can access.
2. In the Render Dashboard, choose **New +** → **Blueprint** and connect the repository. Render reads the root `render.yaml` and proposes the `product-catalog-ui`, `product-catalog-api`, and `product-catalog-db` resources.
3. Review the resources and select **Apply**. The frontend uses the SAPUI5 1.120.52 CDN; allow outbound access to `ui5.sap.com` for browsers using the deployed site.
4. Wait for the database, API and static-site deploys to complete. Open the static site's actual `onrender.com` URL shown on its Render page. The root route serves the application; the UI build writes the API URL into `config.js` and uses the API's public HTTPS URL.
5. Confirm the API is healthy at `https://product-catalog-api.onrender.com/health` and check OData metadata at `https://product-catalog-api.onrender.com/sap/opu/odata4/sap/zui_product_catalog_o4/srvd/sap/zui_product_catalog/0001/$metadata`.

The Blueprint supplies PostgreSQL connection fields from the Render database resource and runs `cds deploy` during the API build to create/update the schema. `FRONTEND_ORIGIN` must match the static site's actual public URL exactly; if Render assigned a suffixed hostname or you add a custom domain, update this variable (comma-separated origins are supported), sync the Blueprint, and redeploy the API. The free PostgreSQL plan expires 30 days after creation and has limited storage; upgrade it before expiry to keep the database and its data. Free web services can sleep when idle. See [Render's free instance limits](https://render.com/docs/free).

## Application behavior

- Lists products and searches by product ID, name or category using server-side OData filtering.
- Generates the product ID on the backend and validates the remaining required fields, positive price and three-character currency code.
- Displays stock quantity derived from an append-only movement ledger. Users record receipts and issues as positive and negative quantities with an optional reference; the service records timestamp and user, checks that an issue does not exceed available stock, and disallows editing or deleting movements.
- Confirms deletion before sending the request. The current CAP backend has no role-based authorization.
- Shows information messages for sign-in and registration unless redirect URLs are configured in `config.js`; no identity provider is currently connected.
- Uses the Horizon theme and supports responsive layouts, busy states, empty results and error messages.
- Supports Ukrainian and English interface languages, remembers the selected language in browser storage, and defaults from the browser language.

Product updates are not exposed. Stock movements are append-only and cannot be changed or removed. A product with stock movement history cannot be deleted, preserving the audit trail.

## Production considerations

The current local and Render deployments are demonstrations, not production-ready: they do not implement authentication or role-based authorization, and the public Render API permits catalog changes. Before production use, implement and verify identity, authorization, deployment security, backups, and data-retention controls for the selected hosting platform. No product mock fixtures are included.
