# Aerune Luxury Bag Website

Aerune is a separate customer-facing bag website for the Altitude, Sera, Atlas, and Traverse collections. It is ready to upload to GitHub Pages as a static site.

## What Is Included

- Luxury homepage with Aerune by Manzo branding.
- Collection pages for Altitude Ridge, Sera Air, Atlas Alpine, and Traverse.
- Product pages with real bag images, specs, feature storytelling, stock, pre-order, and sold-out states.
- Cart and COD checkout form.
- Private Studio page for editing catalog content, stock, prices, product state, draft/publish, export, and import.
- Mobile-first responsive design.
- GitHub Pages-ready files, including images in `assets/images`.

## Important Limit

This first version runs on GitHub Pages, which is static hosting. That means the Studio editor saves edits in your browser only. It is perfect for testing, editing ideas, and exporting the catalog, but it is not a real shared database.

For real live syncing between the POS, Aerune, customer websites, and admin controls, use one shared backend later:

- Shopify Storefront API for products, collections, carts, and checkout.
- Supabase or Firebase for live stock, orders, and admin login.
- A custom backend if you want full control.

Your current POS is not automatically connected to this website.

## Run Locally

Open `index.html` in a browser, or run a small local server from this folder:

```powershell
python -m http.server 8080
```

Then open:

```text
http://localhost:8080
```

## Studio Login

Open:

```text
#/admin
```

Prototype passcode:

```text
AERUNE-2026
```

This passcode is only for the static prototype. Do not treat it as real security for customers.

## Upload To GitHub Pages

1. Create a new GitHub repository, for example `aerune`.
2. Upload everything inside this folder:
   - `.nojekyll`
   - `index.html`
   - `styles.css`
   - `app.js`
   - `catalog.js`
   - `manifest.webmanifest`
   - `assets` folder
   - `README.md`
3. Go to the repository on GitHub.
4. Open `Settings`.
5. Open `Pages`.
6. Under `Build and deployment`, choose:
   - Source: `Deploy from a branch`
   - Branch: `main`
   - Folder: `/root`
7. Click `Save`.
8. Wait one to five minutes.
9. Your site will normally be at:

```text
https://YOUR-GITHUB-USERNAME.github.io/REPOSITORY-NAME/
```

Example:

```text
https://mdrivra-png.github.io/aerune/
```

## Update Products For Everyone On GitHub Pages

For this static version:

1. Open `#/admin`.
2. Edit products.
3. Click `Export catalog JSON`.
4. Send that exported file to your developer, or use it as the data source when we wire a proper backend.

GitHub Pages cannot securely save Studio edits for all customers by itself. A backend is needed for automatic live changes.

## Next Phase

When you are ready, connect:

- Real admin login.
- Shared online database.
- Online order notifications.
- Payment gateway or Shopify checkout.
- POS stock sync.
- Separate websites for each business or collection.
