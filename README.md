# Recipe box

1. Create a GitHub repository and upload index.html.
2. Settings > Pages > Deploy from a branch > main, / (root).
3. In Cloudflare, create a D1 database. In its console, run:
   `CREATE TABLE items (col TEXT, id TEXT, val TEXT, PRIMARY KEY (col, id));`
4. Create a Worker, paste in worker.js, set SITE to your github.io address, deploy.
5. In the Worker's settings, add a D1 binding named `DB` and a secret named `PASSCODE` (make it long).
6. In index.html, set SCRAPER to the Worker address and upload it again.

Everyone who enters the passcode can add, edit and delete recipes. Changes from others appear within about 30 seconds.
Until SCRAPER is set, recipes are saved in one browser only.
