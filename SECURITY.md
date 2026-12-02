# Security policy

## Supported versions

Security fixes go into the newest release only. Please update to it before reporting, and say which version and which install you use (Windows app, Docker, Pinokio or Node.js).

## Reporting a vulnerability

Please **do not open a public issue** for a security problem. Report it privately instead, either way works:

- **GitHub:** [Report a vulnerability](https://github.com/smiei/lockstep/security/advisories/new) on this repository's Security tab.
- **E-mail:** lockstep.tracker@gmail.com

Helpful to include: what an attacker can do, the steps to reproduce it, and which setting or deployment it needs (accounts on or off, the stream overlay link, auto-tracking from an emulator, a public instance).

This is a hobby project run by one person. You will get an answer as soon as possible, usually within a week. Please give a fix time before you publish the details; you will be credited in the release notes unless you prefer not to be.

## Scope

In scope: the Lockstep app in this repository, its published Docker image and Windows app, and the website under `website/`.

Out of scope: problems of a single installation's own setup (an exposed port, a reverse proxy without HTTPS, a shared login), and third-party services Lockstep links to or loads from (PokéAPI, Pokémon Showdown, the Infinite Fusion sprite server, GitHub).
