---
title: "The Aux Is a Democracy Now"
pubDate: 2027-01-01
description: "We built Music Playlist Creator on New Year's Eve. Everybody got a link and everybody had a say."
author: "Andrew Riefenstahl"
image:
  url: "@/assets/images/music-playlist-creator-party.png"
  alt: "Music Playlist Creator's New Year's Eve playlist playing Teddy Afro's Abebeyosh, with the live queue and player controls visible."
  quality: 82
tags:
  - "AI"
  - "product engineering"
  - "music"
  - "agents"
---

We built Music Playlist Creator on New Year's Eve. Same day as the party.

We started with close friends, then opened it up to everyone at the party. People requested songs and gave feedback while they used it; we kept building as we went. By morning: 20 devices, 90 requests, 116 tracks, 259 plays. Seven and a half hours of opinions about the aux.

Under the hood: Python, SQLite, a web player, and a background downloader. The owner app stayed on the home network; Cloudflare only tunneled to the guest page, which used a random token. The link was the key, so if it got out, anyone could request songs. Playlist rules still had a say.

No bad actors. No bad dancing either, as far as the audit log knows.

We just partied. And vibe coded together. It was really fun.

Welcome to 2027. The aux is a democracy now.
