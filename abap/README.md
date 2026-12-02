# ABAP repository objects

Create these objects in package `ZPRODUCT_CATALOG` through ADT. The filenames identify the repository object and contain source for paste/import. Activate in dependency order:

1. `zpcat_product.tabl.abap` — persistence table.
2. `ZI_PCatProduct.ddls.asddls`, `ZC_PCatProduct.ddls.asddls` and `ZC_PCatProduct.dcls.asdcls` — interface/projection CDS and read access control.
3. `ZI_PCatProduct.bdef.asbdef`, `ZC_PCatProduct.bdef.asbdef`, `ZBP_I_PCATPRODUCT.clas.abap` — managed RAP behavior and authorization/validation implementation.
4. `ZUI_PRODUCT_CATALOG.srvd.srvdsrv` and binding `ZUI_PRODUCT_CATALOG_O4` — expose projection as OData V4 UI. Create the binding in ADT with type **OData V4 - UI**, then publish it in the binding editor.

The RAP determination generates a read-only product ID on create (`PRD-` plus a UUID fragment). The user does not enter this ID in the UI.

Create DDIC data elements/domains as appropriate to your S/4 release. The DDL uses built-in ABAP types to keep the example portable. Set the table's delivery class to `A`, data browser/table maintenance display restrictions according to policy, and include it in a transport. Do not grant generic table maintenance to catalog users.

## Authorization setup

Create SU21 object `ZPCAT`, field `ACTVT` (length 2, standard activity domain). PFCG roles:

- `ZPCAT_USER`: `ZPCAT-ACTVT=03`
- `ZPCAT_ADMIN`: `ZPCAT-ACTVT=03,01,06`

The DCL requires display activity for reads. The RAP global authorization handler checks `01` before create and `06` before delete. The UI is not an authorization boundary. Assign roles via the organization's approved user/role provisioning workflow.

RAP syntax and available CDS built-ins vary somewhat by S/4HANA/ABAP release. Run ADT syntax check and ATC on the target release and adjust only release-specific annotations/types; preserve the authorization checks and server-side validations.
