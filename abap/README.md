# Optional ABAP RAP templates (not currently deployed)

The current application uses the CAP OData V4 service and PostgreSQL for local and Render deployments. These ABAP RAP files are optional source templates only; they are not connected to or used by the running application, and have not been deployed or verified in an SAP S/4HANA system. The notes below apply only if this backend is adopted later.

Create these objects in package `ZPRODUCT_CATALOG` through ADT. The filenames identify the repository object and contain source for paste/import. Activate in dependency order:

1. `zpcat_product.tabl.abap` and `zpcat_stock_move.tabl.abap` — product and append-only stock movement persistence tables.
2. `ZI_PCatStockBalance.ddls.asddls`, `ZI_PCatProduct.ddls.asddls`, `ZC_PCatProduct.ddls.asddls` — stock balance aggregate and product interface/projection CDS views.
3. `ZI_PCatStockMove.ddls.asddls`, `ZC_PCatStockMove.ddls.asddls`, `ZC_PCatProduct.dcls.asdcls`, `ZC_PCatStockMove.dcls.asdcls` — movement interface/projection and read access controls.
4. `ZI_PCatProduct.bdef.asbdef`, `ZC_PCatProduct.bdef.asbdef`, `ZBP_I_PCATPRODUCT.clas.abap`, `ZI_PCatStockMove.bdef.asbdef`, `ZC_PCatStockMove.bdef.asbdef`, `ZBP_I_PCATSTOCKMOVE.clas.abap` — managed RAP behaviors, validations and authorization implementations.
5. `ZUI_PRODUCT_CATALOG.srvd.srvdsrv` and binding `ZUI_PRODUCT_CATALOG_O4` — expose products and stock movements as OData V4 UI entity sets. Create the binding in ADT with type **OData V4 - UI**, then publish it in the binding editor.

The RAP determination generates a read-only product ID on create (`PRD-` plus a UUID fragment). The user does not enter this ID in the UI.

Stock is maintained as an append-only movement ledger in `ZPCAT_STOCK_MOVE`. Receipts create positive quantity entries and issues create negative entries; the product CDS view exposes the summed balance. The behavior validation rejects an issue that would make the balance negative. Movement records carry user and timestamp audit fields and have no update/delete behavior. Product deletion is rejected when movement history exists.

Create DDIC data elements/domains as appropriate to your S/4 release. The DDL uses built-in ABAP types to keep the example portable. Set the table's delivery class to `A`, data browser/table maintenance display restrictions according to policy, and include it in a transport. Do not grant generic table maintenance to catalog users.

## Authorization setup

Create SU21 object `ZPCAT`, field `ACTVT` (length 2, standard activity domain). PFCG roles:

- `ZPCAT_USER`: `ZPCAT-ACTVT=03`
- `ZPCAT_ADMIN`: `ZPCAT-ACTVT=03,01,06`

The DCL requires display activity for reads. The RAP global authorization handlers check `01` before product or stock receipt creation and `06` before product deletion. The UI is not an authorization boundary. Assign roles via the organization's approved user/role provisioning workflow.

RAP syntax and available CDS built-ins vary somewhat by S/4HANA/ABAP release. Run ADT syntax check and ATC on the target release and adjust only release-specific annotations/types; preserve the authorization checks and server-side validations.
