# App móvil de FinanceHom

App en Expo y React Native. Usa la misma API que la web ([aleRiki/economic](https://github.com/aleRiki/economic)).

## Arrancar

```powershell
npm install
npx expo start
```

Sin configurar nada usa la API publicada, con datos reales. Para probar, usa una API local.

## Probar con una API local

1. Arranca la API con `CORS_ORIGINS` incluyendo `http://localhost:8082` (solo hace falta para la versión web).
2. En otra ventana de PowerShell:

```powershell
$env:EXPO_PUBLIC_API_URL = "http://localhost:3001"
npx expo start --web --port 8082
```

Según dónde se abra la app, la dirección de la API cambia:

| Dónde | `EXPO_PUBLIC_API_URL` |
|---|---|
| Navegador | `http://localhost:3001` |
| Emulador de Android | `http://10.0.2.2:3001` |
| Teléfono en la misma red | `http://<IP del ordenador>:3001` |

Reinicia Expo después de cambiarla. Una versión para publicar debe usar `https`.

## Comprobar

```powershell
npm test
npm run typecheck
```

## Publicar

Publica la API **antes** que la APK: la app envía campos (`usado`, `passwordActual`) que una API anterior rechaza.
