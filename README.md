# defneayaz.com, worldmaking version

This branch (`worldmaking`) is a separate version of the site. The live site is on `main` and is not affected by it.

Plain HTML/CSS/JS, no build step. To view it on your computer, run `python3 -m http.server` in this folder and open http://localhost:8000 (opening `index.html` by double-click will not show the moving parts that draw your pictures into WebGL).

## The world
- **Home**: seven of your objects stacked into one body. The aura is measured from the objects' real outlines, so it moves when you drag one away. Hovering splits an object into its seven colors.
- **Rooms**: `#feet` `#hips` `#belly` `#heart` `#throat` `#eye` `#crown`. Each works differently and holds two or three projects.
- **Rainbow** (bottom right): each room visited fills in one color. All seven open `#mirror`.
- **"I am a parent"**: `#index`, the plain list with bio, contact, works, updates, services and awards.

## Files
- `works.js`: all the content, as before. `ROOMS` at the bottom decides which project is in which room, the room colors and names.
- `world.js`: home, aura, color separation, rainbow, project pages, plain list.
- `rooms.js`: the seven rooms and the mirror, one function each.
- `style.css`: the look.
- `world/`: cutouts (`obj/`), stills (`tex/`), outline data (`fields.js`), the Modak font (SIL Open Font License) and Matter.js (MIT) for the falling objects in Feet.
- `seo/build.js`: works as before. Run it after editing `works.js`.

To start over with an empty rainbow, clear the site's data in your browser.

## How the live site is published (from `main`)
Live at https://defneayaz.com (GitHub Pages; the domain is registered at Network Solutions, whose DNS has A records @ → 185.199.108–111.153 and CNAME www → dfnayz-xyz.github.io). dfnayz.xyz is still registered at Cargo and its DNS carries the email (Google Workspace) records — leave them.

1. Create a repo (e.g. `dfnayz`) and upload these files.
2. Settings → Pages → Deploy from branch → `main` / root.
3. At your domain registrar, point dfnayz.xyz to GitHub Pages: A records 185.199.108.153,
   185.199.109.153, 185.199.110.153, 185.199.111.153, and a CNAME for `www` → `<username>.github.io`.
4. Back in Settings → Pages, tick "Enforce HTTPS" once the certificate is issued.
