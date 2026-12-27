# Pomodoro Timer

A small focus timer built with plain HTML, CSS and JavaScript.

## Features

- 25-minute focus sessions and 5-minute breaks
- Circular progress ring that counts down
- Start, pause, resume and reset
- Completed focus sessions counter
- Short beep when a session ends (uses the Web Audio API, no sound file needed)
- Accurate timing based on timestamps, so it does not drift when the tab is in the background
- Updates the browser tab title while the timer is running

## Run it

Open `index.html` in any modern browser. There is nothing to install.
The beep plays after you click **Start**, because browsers only allow audio after a user action.

## What I practiced

- Working with `setInterval` and `Date.now()` for reliable timing
- Updating an SVG ring with `stroke-dashoffset`
- Switching UI state between focus and break modes
- Small touches like the Web Audio beep and the live tab title
