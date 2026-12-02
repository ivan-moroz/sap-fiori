# Local OData V4 Backend

This is the active backend for the Product Catalog in local development and on Render. It exposes the OData V4 entities consumed by the SAPUI5 frontend, persists products and stock movements in PostgreSQL, and supports metadata, server-side filtering, product create/delete, and stock receipt/issue creation. Product IDs are generated on the backend as `PRD-` plus a UUID fragment. Stock is calculated from an append-only movement ledger; each receipt or issue records signed quantity, optional reference, timestamp, and user. The project is not currently connected to SAP S/4HANA or ABAP RAP.

## Prerequisites

- Node.js 18 or later
- Docker Desktop with Docker Compose

## Start the backend

Open PowerShell in the project root, then run:

```powershell
cd .\local-backend
npm.cmd install
npm.cmd run db:up
docker compose ps
npm.cmd run db:deploy
npm.cmd start
```

Wait until the `db` service reports `healthy` before deploying the schema.

PostgreSQL is exposed on host port `5433` to avoid conflicts with a locally installed PostgreSQL server. The UI5 development server proxies OData requests from port `8080` to the CAP service on port `4004`, avoiding browser CORS requests. The OData V4 service is available directly at:

```text
http://localhost:4004/sap/opu/odata4/sap/zui_product_catalog_o4/srvd/sap/zui_product_catalog/0001/
```

Verify that the service is running by opening its `$metadata` URL in a browser. The service starts with an empty PostgreSQL catalog; products and stock movements added from the UI are persisted in the Docker volume `product_catalog_pgdata`. Initial stock is zero. Use **Add stock** to record a receipt or **Remove stock** to record an issue. An issue cannot reduce stock below zero. Movements cannot be updated or deleted, and products with movement history cannot be deleted.

In a second PowerShell window, start the SAPUI5 frontend:

```powershell
cd .\ui
npm.cmd install
npm.cmd start
```

Open `http://localhost:8080/index.html`. The frontend configuration points to the local backend on port 4004.

## Stop and reset

Stop the CAP server with `Ctrl+C`. Stop PostgreSQL while retaining its data with:

```powershell
cd .\local-backend
npm.cmd run db:down
```

To delete the local database and all product records, run `docker compose down -v` from this directory.

## Scope and security

The local service does not connect to a real identity provider or enforce application roles. The PostgreSQL password in `compose.yaml` is a disposable local development credential. The Render configuration uses CAP's `dummy` authentication strategy and is publicly writable, so use it only for non-sensitive demonstrations. The `abap/` directory contains optional, unused templates; no SAP identity, RAP authorization, or HANA behavior is active in the current application. Add and verify authentication, authorization, operational monitoring, and backups before production use.

For a non-sensitive hosted demonstration, the repository root contains a Render Blueprint for this CAP service, a static SAPUI5 site, and managed PostgreSQL. See the root README section **Deploy the demo stack to Render**. The Render deployment uses persistent PostgreSQL data and is not suitable for production or confidential data because it has no user authentication or authorization.
