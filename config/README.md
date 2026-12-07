# Per-environment app config

`angular.json` copies one of these to `app-config.json` in the build output:

| Build | File |
|---|---|
| `npm start`, `npm run build:dev` | `development/app-config.json` |
| `npm run build:staging` | `staging/app-config.json` |
| `npm run build` (production) | `production/app-config.json` |

The config is fixed at build time; a device can't change it.

- **Real device on dev:** a phone can't reach `localhost`. Replace it with your PC's LAN IP locally (don't commit that), and add the origin to API CORS and the Keycloak client.
- **staging / production:** the `.invalid` hosts are placeholders. Replace them with the real URLs before the first store build.
