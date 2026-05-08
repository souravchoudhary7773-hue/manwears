Manwears - Full package (frontend + backend)

Frontend:
- index.html, styles.css, app.js, products.json, login.html, register.html, contactus.html, about.html, contact.css, about.css
- Update BACKEND_URL constant in app.js, login.html and register.html to point to deployed backend URL (example: https://manwears-backend.onrender.com)

Backend (Node.js + Express + MongoDB):
Files included: server.js, userModel.js, package.json, .env.example, README-backend.md

Deployment notes:
- Deploy backend to Render/Railway/Cyclic. Use MONGODB_URI from MongoDB Atlas and set SECRET_KEY environment variable.
- After deployment update frontend BACKEND_URL and deploy frontend to Netlify/Vercel/GitHub Pages.
- Images folder (images/*.jpg) used in products.json must be added to frontend root or update product image paths to hosted images.

