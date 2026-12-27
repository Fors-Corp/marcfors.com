# Fors Torrent

## Problem

Most torrent clients tie the download to a window: close it, or work over SSH, and you need another program with its own list. I wanted one set of downloads that a desktop app and a terminal can both manage, on three operating systems. It was also a test of how far an AI agent can carry a native C++ project when the checks are strict.

## Approach

A background service, `torrent-service`, owns every download. The desktop app and the `torrent` command are both clients of it. They talk in JSON, one message per line, over a local socket on macOS and Linux and a named pipe on Windows. Only the user who runs the service can connect, and it opens no network port for control. Only one folder of the code touches libtorrent.

The app covers magnet links, `.torrent` files and web links, a choice of files, a queue, speed and seeding limits, a weekly schedule and a watched folder. It speaks English, Spanish and Catalan, and a test finds missing translations. The command line completes with the Tab key in bash, zsh, fish and PowerShell.

Claude Opus 5.6 wrote the code with me directing the work. Every change passes through GitHub Actions on Linux, Windows and both kinds of Mac: 121 test cases, clang-format, clang-tidy, and checks on the finished packages. The tests only use peers on the same computer.

## Result

Version 0.12.1, with about 12,000 lines of C++ and packages for the three systems: signed and notarized for macOS, an installer for Windows, and `.deb`, `.rpm` and AppImage for Linux. It is an early version, and the Windows installer is not signed yet. The source is public to read, but it is not open source: reuse needs permission.

## Links

Stack: C++20, Qt 6, libtorrent, CMake.
Repo: https://github.com/marcfs31/torrent
Public source.
Case study: /work/fors-torrent
