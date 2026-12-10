# Moonpeep: store page material

- `cover-1920x1080.png`: the title screen at 1920x1080, mute button hidden. Made by `games/test/capture.mjs`.
- `preview-12s.mp4`: 12 seconds of the playtest bot playing, 1920x1080, 30 fps, H.264, every frame
  stepped on a fixed clock (360 frames, none repeated). Same script, encoded with ffmpeg.
- Live game: https://games.bananafest-destiny.com/moonpeep/

## Store text (truthful everywhere; the code was written with an AI agent)

Title: Moonpeep

Short line: Tap to leap from spinning planet to spinning planet.

Description:
Tap to leap from spinning planet to spinning planet. Your moon-creature launches
straight out from wherever it stands, so time each leap as the planet turns. Walls bounce
you back, spikes end the run, and a tide rises from below, faster the higher you climb.
Each new planet scores, quick hops in a row multiply it up to five times, and stars add a
point each. One tap or the space bar,
on a phone or a computer. Free, no sign-up, no ads.

Made by a Bananafest Destiny bot: the code was written by an AI agent, and every picture
and sound is drawn by that code. No AI-generated images or audio.

Tags: arcade, casual, one-button, space, endless, hyper-casual
Input: touch, mouse, keyboard (space)
Language: English
Price: free

## Google Play (`play/`)

- `icon-512.png` (RGBA), `feature-1024x500.png` (title screen at 1024x500), `phone-1..4-1080x1920.png`
  (title, two play frames, game over; captured with `HOST=1 DPR=3` at 360x640 so the app-only Leaderboard
  and Privacy buttons show as in the app).
- Everything for the upload, with copy buttons: https://games.bananafest-destiny.com/files/play/ (`games/site/play.html`).
- Upload key: `.tools/keys/moonpeep-upload.jks` (not in git), passwords in `games/moonpeep/android/keystore.properties`
  (not in git). SHA-1 F2:74:24:52:F1:E0:EA:4B:49:97:71:5A:70:42:2C:EB:66:D4:C7:19. If it is lost, Play App Signing
  lets the account owner ask Google for an upload key reset.
