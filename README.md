# Notifications Plugin (SAPUI5 – Fiori Launchpad)

**Plugin del Fiori Launchpad** (shell plugin) escrito en SAPUI5 + TypeScript. Agrega un botón en la barra superior del launchpad, en todas las apps y en la página de inicio. El botón abre un diálogo para crear notificaciones en la API CAP **Notifications API**.

Se despliega en el **HTML5 Application Repository** de SAP BTP, se ejecuta con el **managed approuter** de **SAP Build Work Zone** y consume el backend a través del destino **`API_NOTIFICATIONS`**.

## Contenido

1. [Arquitectura](#1-arquitectura)
2. [Estructura del proyecto](#2-estructura-del-proyecto)
3. [Conexión con API_NOTIFICATIONS](#3-conexión-con-api_notifications)
4. [Prueba en local (BAS)](#4-prueba-en-local-bas)
5. [Despliegue en Cloud Foundry](#5-despliegue-en-cloud-foundry)
6. [Configuración en SAP Build Work Zone](#6-configuración-en-sap-build-work-zone)
7. [Solución de problemas](#7-solución-de-problemas)

---

## 1. Arquitectura

```
 Usuario (navegador)
     │
     ▼
 SAP Build Work Zone (launchpad) ── carga el plugin ──► HTML5 Application Repository
     │                                                 (comlogaligroupnotifications)
     │  POST .../odata/v4/notification/Notifications
     ▼
 Managed approuter ── xs-app.json: ^/odata/(.*)$ ──► destino API_NOTIFICATIONS
                                                     (OAuth2ClientCredentials)
                                                          │
                                                          ▼
                                     notifications-srv (CAP) ──► PostgreSQL (DigitalOcean)
```

Qué hace el plugin (`webapp/Component.ts`):

1. Al iniciar el launchpad, registra un botón en la barra superior con el servicio `Extension` de `sap.ushell`.
2. El botón abre el diálogo `view/NotificationForm.fragment.xml`, que tiene tres campos: Tipo, Título y Mensaje.
3. El combo *Tipo* se llena desde `VH_Types`.
4. Al pulsar *Send*, valida el formulario y crea el registro con `bindList("/Notifications").create(...)` (OData V4).

---

## 2. Estructura del proyecto

Ruta | Propósito
-----|----------
`mta.yaml` | Descriptor MTA: HTML5 Repository, Destination service y XSUAA del plugin
`xs-security.json` | XSUAA del plugin (`xsappname: plugin`); permite el intercambio de token
`package.json` | Scripts de build y deploy del MTA (`npm run build` / `npm run deploy`)
`notifications/webapp/manifest.json` | Descriptor de la app: plugin (`sap.flp.type: plugin`) y `dataSource` OData V4
`notifications/webapp/Component.ts` | Lógica del plugin (botón, diálogo y creación de la notificación)
`notifications/webapp/view/NotificationForm.fragment.xml` | Formulario del diálogo
`notifications/webapp/libs/SimpleFormValidator.ts` | Validación de campos obligatorios
`notifications/webapp/localService/mainService/` | `metadata.xml` del servicio y datos *mock* (solo para pruebas locales; no se despliega)
`notifications/webapp/test/flpSandbox.html` + `flpSandbox.js` | Launchpad local que carga el plugin como en Work Zone (solo pruebas; no se despliega)
`notifications/xs-app.json` | Rutas del managed approuter (`/odata` → `API_NOTIFICATIONS`)
`notifications/ui5.yaml` | Preview local contra la API real (destino `API_NOTIFICATIONS`)
`notifications/ui5-mock.yaml` | Preview local con datos simulados
`notifications/ui5-deploy.yaml` | Build para Cloud Foundry (genera el zip con `xs-app.json`)

---

## 3. Conexión con API_NOTIFICATIONS

### 3.1 Destino en el subaccount (BTP Cockpit → Connectivity → Destinations)

Propiedad | Valor
----------|------
Name | `API_NOTIFICATIONS`
Type | `HTTP`
URL | `https://org-dev-mx-dev-notifications-srv.cfapps.us10-001.hana.ondemand.com`
Proxy Type | `Internet`
Authentication | `OAuth2ClientCredentials`
Client ID / Client Secret | Los del *service key* de `notifications-auth` (XSUAA del backend)
Token Service URL | `https://dev-mx.authentication.us10.hana.ondemand.com/oauth/token`
Token Service URL Type | `Dedicated`
Additional Properties | `HTML5.DynamicDestination = true`, `WebIDEEnabled = true`, `WebIDEUsage = odata_gen`

El nombre debe coincidir **exactamente** con el `destination` de `notifications/xs-app.json`.

Nota: este destino es solo un ejemplo demostrativo de la clases, cada uno debe tener su destino creado en su cuenta de SAP BTP Trial. 

### 3.2 Cómo viaja la petición

1. **`manifest.json`**: la URI del servicio es **relativa**: `"uri": "odata/v4/notification/"`. Así se resuelve dentro de la ruta de la app en Work Zone (`/<servicio>.<app>/odata/...`) y pasa por su `xs-app.json`. Una URI absoluta (`/odata/...`) iría a la raíz del launchpad y devolvería 404.
2. **`xs-app.json`**: la ruta `^/odata/(.*)$` envía la petición al destino `API_NOTIFICATIONS` y exige login (`authenticationType: xsuaa`).
3. **Destino**: el Destination service obtiene un token *client credentials* del XSUAA del backend y llama a `notifications-srv`.

### 3.3 Usuario técnico

Con `OAuth2ClientCredentials`, el backend recibe un usuario técnico. Por eso los campos `createdBy` y `modifiedBy` guardan el clientId (`sb-notifications-...`) y no a la persona que creó la notificación.

Si necesitas el usuario real, cambia **Authentication** del destino a `OAuth2UserTokenExchange` y mantén el mismo Client ID, Client Secret y Token Service URL. No hay que tocar el frontend.

---

## 4. Prueba en local (BAS)

Requisitos: SAP Business Application Studio con el destino `API_NOTIFICATIONS` creado en el subaccount (sección 3.1).

```bash
cd notifications
npm start --> Guarda los datos en la base de datos
npm run start-mock --> No guarda los datos en la base de datos
```

## 5. Despliegue en Cloud Foundry

Pasos para realizar el despliegue:

```bash
Iniciar sesión en el Cloud Foundry --> Paleta de comandos: Login to Cloud Foundry
Click derecho sobre el mta.yaml y seleccionar Build MTA Project
cf deploy mta_archives/plugin_0.0.1.mtar
```