# Guess the Song: Zim Edition

**Why:** a party game for friends and family in one room, using the site's songs.

**What they decided:** one room; the most popular songs only; feels like a game; simple and fluid.

**How it plays:** `/play` on a TV or laptop shows a room code and QR. Friends join on their phones with just a name.
Ten rounds: 3-2-1, the song plays with no video, phones show four titles, faster correct answers score more (500-1000, plus a streak bonus).
The scoreboard reorders on the reveal. Rounds advance by themselves. Winner screen, then Play again.

**Approaches:** (1) polling a Netlify function with Blobs, as the votes already do; works on any network, and a server-clock start time hides the polling delay. Chosen.
(2) Phone-to-TV WebRTC: faster, but fails on some guest Wi-Fi and mobile networks. (3) A realtime service: another account to run.

**Not doing:** accounts, playing apart, Twitch, era picker, guessing the year (some years are uncertain).

**Builder's calls:** two YouTube players so the next song is ready during the reveal; the correct answer never reaches phones before the reveal;
broken videos are swapped automatically; rooms are deleted after 12 hours.

**Look:** a street gig poster. Black ink on flat coloured paper that changes every song, one typeface (Archivo) fitted to the column width,
players' names as the line-up, a spinning record in place of the video. No emoji, rounded cards, shadows, gradients or confetti.

**Update, play on one screen:** `/play` now opens with a Play button and no code. Answer on that screen by click, tap, A to D, 1 to 4,
or a TV remote's arrows and OK. Adding names makes players take turns, with an equal number of songs each. This mode makes no server calls.
The phone version is still there behind "Play with everyone's phones".

**Update, two seconds first:** on one screen there is no countdown clock. You hear 2 seconds, then may ask for 4, 7, 11 and 16.
A right answer is worth 1,000, 800, 600, 400 or 200 points by how much you heard. Replay is free. One guess per song. The phone version keeps its 15-second race.

**Update, sound only:** the YouTube player is never shown, before or after the answer, because it displays the title and artist. It plays behind a solid cover with a record that spins while sound plays.
