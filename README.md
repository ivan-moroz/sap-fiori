# Product Catalog — SAP Fiori / S/4HANA

A SAPUI5 application using the Horizon theme and OData V4. The default local and Render deployments persist product records in PostgreSQL through a CAP service; an ABAP RAP service on SAP S/4HANA can be configured as an alternative backend. The catalog uses persisted database records, not mock data.

## Project structure

- `ui/` — SAPUI5 application with OData V4 integration, search, create/delete flows and identity-provider entry points.
- `local-backend/` — local OData V4 development service backed by PostgreSQL; keeps the same service URL path as the ABAP RAP service.
- `abap/` — ABAP repository source templates for persistence, the RAP business object, access control, validation and service exposure.
- `approuter/` — SAP BTP application router and XSUAA configuration templates.
- `mta.yaml` — SAP Cloud MTA Build Tool deployment descriptor.

## Architecture and identity

The UI5 application consumes the RAP OData V4 service. Local development and the Render build load the browser runtime from SAPUI5 1.120.52, the latest available patch in the 1.120 long-term maintenance line. UI5 CLI keeps its original 1.120.0 framework configuration for local serving and build tooling. RAP stores products in `ZPCAT_PRODUCT` and immutable stock movements in `ZPCAT_STOCK_MOVE`; the current stock balance is calculated from the movement ledger. CDS DCL and PFCG authorization object `ZPCAT` protect reads and writes. Assign `ZPCAT_USER` (display) to catalog readers and `ZPCAT_ADMIN` (display, create, delete products, receive stock) to product administrators.

Authentication is delegated to the SAP S/4HANA ABAP authentication stack (for example, SAML 2.0 or corporate SSO), or to SAP BTP XSUAA configured to trust SAP Cloud Identity Services (IAS) and use an approved S/4HANA destination authentication/principal propagation method. This application does not create, store or verify passwords. Account registration is handled by IAS or the corporate identity provider if tenant policy permits self-registration; otherwise, administrators provision accounts and roles. Set `loginUrl` and, if supported, `registerUrl` in `ui/webapp/config.js` to the organization's identity-provider pages.

Self-service registration is not universally available: S/4HANA user creation and role assignment are privileged operations, and IAS registration depends on tenant policy. Authorization is enforced by ABAP even if UI controls are altered.

## Deploy the ABAP backend

The ABAP backend is not a Node.js process and cannot be started with `npm start`. It runs inside an SAP S/4HANA or ABAP Platform system. This repository contains source templates; they must be created and activated in that SAP system before the UI can fetch products.

Prerequisites: access to a development SAP S/4HANA or ABAP Platform system that supports managed RAP business objects and OData V4 UI service bindings, ADT in Eclipse, and development/transport authorizations. Some CDS types or annotations may require adjustments for the target release.

1. In ADT, connect to the target ABAP system and create package `ZPRODUCT_CATALOG`.
2. Create the repository objects from `abap/` in the order listed in [abap/README.md](abap/README.md): persistence tables, interface and projection CDS views, CDS access control, behavior definitions and behavior pools, then service definition. Use each filename's object type and name when creating the ADT object, and paste/import its source. Activate each object and resolve any syntax issues for the installed S/4HANA release.
3. In SU21, create authorization object `ZPCAT` with field `ACTVT`; use `03` for display, `01` for create and `06` for delete. In PFCG, create roles `ZPCAT_USER` and `ZPCAT_ADMIN`. Assign `03` to the user role and `03`, `01`, `06` to the admin role, generate the profiles, and assign users through the approved IAM process.
4. In ADT, create service binding `ZUI_PRODUCT_CATALOG_O4` for service definition `ZUI_PRODUCT_CATALOG`; choose binding type **OData V4 - UI**. Activate the binding, then choose **Publish** in the service binding editor.
5. Copy the service URL displayed by the binding editor. While signed in to SAP with an authorized account, open `<service-url>/$metadata` in a browser. A successful response is OData XML. Check that entity set `Products` is present in the metadata.
6. Configure HTTPS and the selected SAP authentication method. Ensure the SAP user has the required PFCG role. Do not expose the service anonymously.
7. Set `serviceUrl` in `ui/webapp/config.js` to the service root copied from ADT, ending in `/`. Do not use `http://localhost:8080` unless an SAP backend or reverse proxy actually serves OData at that address. In this project, `localhost:8080` is the UI5 development server, so its `/sap/opu/odata4/.../$metadata` request returns 404.
8. For local UI development against a remote SAP system, have the administrator allow the UI origin through CORS and configure SAP sign-in for the browser session, or use an approved development proxy. For production, deploy the UI through the configured BTP approuter/destination or host it on the same SAP origin.

See [abap/README.md](abap/README.md) for the object list and authorization details.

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

The UI5 CLI serves the configured SAPUI5 framework resources locally under `/resources`. The first run may need internet access so UI5 CLI can download the configured framework version. Start the page with `npm.cmd start` from `ui/`; a plain static file server does not provide the `/resources` endpoint. Set `serviceUrl` in `ui/webapp/config.js` to the activated RAP service root, ending in `/`, for example:

```js
serviceUrl: "https://<your-s4-host>/sap/opu/odata4/sap/zui_product_catalog_o4/srvd/sap/zui_product_catalog/0001/"
```

### Run with the local PostgreSQL backend

If an SAP BTP Trial or S/4HANA system is unavailable, run the local CAP OData V4 service and PostgreSQL database. The backend exposes the same OData service path as the RAP service, so the UI can use the same entity set and CRUD operations.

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

The local database starts empty and persists records in a Docker volume. PostgreSQL uses host port `5433` (container port `5432`) to avoid conflicts with a locally installed database. The UI5 dev server proxies OData requests on port `8080` to CAP on port `4004`, avoiding browser CORS restrictions. It is not seeded with mock catalog data. To remove the database and all locally created records, run `docker compose down -v` from `local-backend/`. The local backend is for development only and does not provide SAP identity, RAP authorization, or HANA behavior. For SAP integration, change `serviceUrl` to the published RAP service URL described above.

For SAP integration, set `serviceUrl` to the actual S/4HANA service root. The default local configuration uses the UI5 dev server's same-origin proxy to reach the PostgreSQL-backed OData V4 backend on port 4004, as documented above. The UI5 development server on port 8080 serves only the frontend and local proxy; it does not provide the SAP RAP backend. For a direct HTTPS connection to S/4HANA, the administrator must allow requests from the UI origin through CORS and configure SAP authentication for the browser session. For production, use an approuter/BTP destination or host the UI on the same SAP origin.

### Troubleshooting local startup

- `npm` or `ui5` is not found: install Node.js 18+ and reopen PowerShell.
- `package.json` is not found: change to the `ui` directory with `cd .\ui` before running npm commands.
- Port 8080 is already in use: run `npx.cmd ui5 serve --port 8081 --open index.html`, then open **http://localhost:8081/index.html**.
- The page is blank and `sap-ui-core.js` fails: start the app with `npm.cmd start` from `ui/` so UI5 CLI can serve `/resources/sap-ui-core.js`; do not use a plain static server. If UI5 CLI reports that it cannot download framework resources, allow access to `https://ui5.sap.com` and restart the server.
- The UI shell should still render if the backend is unavailable. If the catalog does not load, check the service URL in `config.js`, confirm that `$metadata` responds successfully from the browser, and verify SAP authentication and assignment of `ZPCAT_USER` or `ZPCAT_ADMIN`.

## Deploy the UI to SAP BTP

Configure an `S4HANA` destination in the subaccount using the approved user propagation method, configure XSUAA to trust the corporate IAS tenant, map IdP groups to the application scope, and create a destination service instance containing the `S4HANA` destination. Build and deploy the included MTA descriptor with the SAP Cloud MTA Build Tool:

```sh
mbt build
cf deploy mta_archives/product-catalog_1.0.0.mtar
```

The `approuter/` files are configuration templates. The issuer, audience, scopes, destination authentication and principal propagation settings must match the target landscape.

## Deploy the demo stack to Render

The included Render Blueprint deploys the SAPUI5 frontend as a static site and the local CAP OData V4 backend as a Node.js web service backed by PostgreSQL. This is the PostgreSQL contract emulator, not an SAP HANA or ABAP RAP deployment. The Render demo explicitly uses CAP's `dummy` authentication strategy so it can run without an SAP identity provider; anyone who can reach its public URL can read and change catalog data. Use it only for non-sensitive demonstrations, not production data.

1. Push this repository to a GitHub repository that Render can access.
2. In the Render Dashboard, choose **New +** → **Blueprint** and connect the repository. Render reads the root `render.yaml` and proposes the `product-catalog-ui`, `product-catalog-api`, and `product-catalog-db` resources.
3. Review the resources and select **Apply**. The frontend uses the SAPUI5 1.120.52 CDN; allow outbound access to `ui5.sap.com` for browsers using the deployed site.
4. Wait for the database, API and static-site deploys to complete. Open the static site's actual `onrender.com` URL shown on its Render page. The root route serves the application; the UI build writes the API URL into `config.js` and uses the API's public HTTPS URL.
5. Confirm the API is healthy at `https://product-catalog-api.onrender.com/health` and check OData metadata at `https://product-catalog-api.onrender.com/sap/opu/odata4/sap/zui_product_catalog_o4/srvd/sap/zui_product_catalog/0001/$metadata`.

The Blueprint supplies PostgreSQL connection fields from the Render database resource and runs `cds deploy` during the API build to create/update the schema. `FRONTEND_ORIGIN` must match the static site's actual public URL exactly; if Render assigned a suffixed hostname or you add a custom domain, update this variable (comma-separated origins are supported), sync the Blueprint, and redeploy the API. The free PostgreSQL plan expires 30 days after creation and has limited storage; upgrade it before expiry to keep the database and its data. Free web services can sleep when idle. See [Render's free instance limits](https://render.com/docs/free).

To deploy the actual SAP backend, publish the ABAP RAP OData V4 service in an SAP S/4HANA system and use the approved SAP/BTP hosting, identity and destination setup described above. Render does not supply SAP HANA, ABAP RAP, SAP identity, or SAP service bindings for this repository.

## Application behavior

- Lists products and searches by product ID, name or category using server-side OData filtering.
- Generates the product ID on the backend and validates the remaining required fields, positive price and three-character currency code.
- Displays stock quantity derived from an append-only movement ledger. Administrators record receipts and issues as positive and negative quantities with an optional reference; the service records timestamp and user, checks that an issue does not exceed available stock, and disallows editing or deleting movements.
- Confirms deletion before sending the request; RAP authorization protects the delete operation.
- Delegates sign-in and account registration to SAP or the configured corporate identity provider.
- Uses the Horizon theme and supports responsive layouts, busy states, empty results and error messages.
- Supports Ukrainian and English interface languages, remembers the selected language in browser storage, and defaults from the browser language.

Catalog entries and stock movements are immutable after creation; update is not exposed. A product with stock movement history cannot be deleted, preserving the audit trail.

## Production considerations

Use TLS, CSRF protection and managed SAP sessions. Configure identity-provider MFA and account recovery, provision PFCG roles through approved access governance, review audit/retention policy, and verify the app with separate reader and administrator accounts before transport. No credentials or product mock fixtures are included.
