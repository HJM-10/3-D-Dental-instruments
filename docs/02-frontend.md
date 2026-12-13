# Frontend maintenance

## Local development

Use Node 24 and run the following in `frontend/`. Create `.env` from `.env.example` only if missing. Set `VITE_API_URL=http://localhost:8000` for the standalone backend.

```sh
npm ci
npm run dev
```

Open http://localhost:5173. Vite embeds the API location at build time. The container builds with `/api`. Use relative endpoint paths with the shared Axios client. For browser media, prefix relative URLs once with `api.defaults.baseURL`.

## Where to change behavior

| Route | Main code | Behavior |
|---|---|---|
| /login | pages/Login.jsx and context/AuthProvider.jsx | Signup, pending approval, login, session expiry |
| /dashboard | pages/Dashboard.jsx, components/AdminOverview.jsx and components/customer/ | Role-specific overview |
| /categories | pages/Categories.jsx | Admin category and product editing, customer catalog |
| /products/:id | pages/ProductDetails.jsx | Images, standard options, stock, cart, customization link |
| /customize/:id | components/ProductCustomizer3D.jsx | Upload, preview jobs, slot selection, quote submission |
| /cart | pages/Cart.jsx | Customer checkout or admin cart overview |
| /orders and /quotes | pages/Orders.jsx and components/customer/CustomerOrders.jsx | History and pending quotes |
| /orders/:id | pages/OrderTracking.jsx | Loads one order, obtains protected PDF as a blob, shows role-specific actions |
| /analytics and /users | pages/Analytics.jsx and pages/Users.jsx | Admin analytics and super admin account management |
| /settings | pages/Settings.jsx | Profile and preferences |

[ProtectedRoute](../frontend/src/components/ProtectedRoute.jsx) controls navigation. API dependencies enforce permissions independently. Context declarations and providers are separate to support React refresh. The cart checks the loaded owner before rendering. The API client flattens structured validation errors for notifications and keeps sessions on ordinary permission errors.

## Customizer

The route is loaded on demand. A change of product remounts the customizer. Initial input state comes from the saved schema. Admin edits stay local until **Update Model & Save Defaults**. The controls submit raw values. Unit selectors affect display. The viewer receives the completed GLB URL and optional slot settings. Static GLB uploads in this panel are temporary browser previews.

The PVD color and flutes fields in [instrumentOptions.js](../frontend/src/components/instrumentOptions.js) describe an order. They do not automatically drive Blender materials or geometry. A matching Geometry Nodes input is needed for a visual change.

## Verification

Run `npm run lint`, `node --test tests/api.test.js` and `npm run build`. Test with separate browser sessions for admin and customer. Check direct route refresh, expired login, private products, mismatched stock, quote acceptance, and PDF viewing. Check touch input, scrolling and viewport resizing on an actual phone before release.
