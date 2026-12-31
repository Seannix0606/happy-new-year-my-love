# New Year's Rally 🥎🎆

A small static New Year's game. She's a pickleball rolling around an open park full of pickleball courts, and she steers wherever she wants. A pink arrow, an edge-of-screen marker and a minimap point her to each of the 13 paddles. Bumping one plays a "pock" with a burst of hearts and opens a photo with a message. The park slowly turns to night as she finds them. Once all 13 are found, the arrow leads her home to a glowing "2027" gate, which starts the fireworks and the final note with a countdown to midnight.

Plain HTML/CSS/JS. No build step, and nothing loads from the internet (no CDNs, fonts, trackers or sound files; the sounds are generated in the browser).

## Edit the text

Everything personal is in **`config.js`**: her name, your name, the year, each memory's photo, paddle emoji, title and message, and the final note.

## Photos

`images/photo-01.jpg` to `photo-13.jpg`, in the order she hits them. They were shrunk to 1200 px with location and other metadata removed. To swap one, replace the file or change the `photo:` path in `config.js`.

## Run it locally

Double-click `index.html`. For a full test, including sound on some browsers, serve the folder:

```powershell
python -m http.server 8000
```

Then open http://localhost:8000.

## Controls

- **Computer:** the ball rolls towards the mouse cursor. Arrow keys or WASD work too.
- **Phone:** hold a finger anywhere on the screen and the ball rolls towards it.
- Trees and the fence are solid, so she bounces off them.
- **Keep rolling** (or Enter, Space or Esc) closes a memory.
- 🔊 in the top bar mutes the sound.

## Deploy for free

⚠️ Anyone with the link can see the photos.

**Netlify Drop (easiest):** go to https://app.netlify.com/drop and drag this whole folder onto the page. You'll get a random URL to send her.

**GitHub Pages:** works the same way as the birthday site, but free Pages needs a public repo, so the photos would be public too.
