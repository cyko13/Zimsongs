# Guess the Song: Zim Edition

**Why:** a party game for friends and family in one room, using the site's songs.

**What they decided:** one room; the most popular songs only; feels like a game; simple and fluid.

**How it plays:** `/play` on a TV or laptop shows a room code and QR. Friends join on their phones with a name and an animal.
Ten rounds: 3-2-1, the song plays with its video blurred, phones show four titles, faster correct answers score more (500-1000, plus a streak bonus).
The video sharpens on the reveal while the scoreboard reorders. Rounds advance by themselves. Winner screen, then Play again.

**Approaches:** (1) polling a Netlify function with Blobs, as the votes already do; works on any network, and a server-clock start time hides the polling delay. Chosen.
(2) Phone-to-TV WebRTC: faster, but fails on some guest Wi-Fi and mobile networks. (3) A realtime service: another account to run.

**Not doing:** accounts, playing apart, Twitch, era picker, guessing the year (some years are uncertain).

**Builder's calls:** two YouTube players so the next song is ready during the reveal; the correct answer never reaches phones before the reveal;
broken videos are swapped automatically; rooms are deleted after 12 hours.
