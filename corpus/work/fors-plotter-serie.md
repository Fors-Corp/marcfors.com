# Fors Plotter Serie

## Problem

The Serial Plotter in Arduino IDE 2 shows 8 signals and 50 samples. You cannot zoom, save what you saw, or compare two boards. I wanted a plotter that reads the same output, so no sketch has to change, and that keeps the data.

## Approach

The app is built with Electron, React and TypeScript, and the parser, storage and view logic sit in a core with no interface code. It plots up to 64 signals and keeps up to 1,000,000 samples, with zoom, a fixed scale, one panel per signal, and minimum, mean and maximum. It reads several boards or a network source at once, adds calculated signals such as a moving average, and saves and reopens recordings as CSV.

Sharing the port was the hard part. On macOS and Linux the app never locks it: about once a second it checks whether another program, such as an Arduino upload, has opened it, steps aside, and reconnects. Windows gives a port to one program at a time, so the IDE extension lets go when the IDE finishes compiling and connects again after the upload.

Claude Opus 5.6 wrote the code with me directing the work. Unit tests cover the core, and Playwright drives the real app against simulated boards.

## Result

Version 0.3.0 has builds for macOS, Windows and Linux, plus the IDE extension, in English, Spanish and Catalan. The builds are not signed with a paid certificate, so the first start shows a warning. The source is public to read, but it is not open source: reuse needs permission.

## Links

Stack: Electron, React, TypeScript, uPlot, Arduino.
Repo: https://github.com/marcfs31/fors-plotter-serie
Public source.
Case study: /work/fors-plotter-serie
