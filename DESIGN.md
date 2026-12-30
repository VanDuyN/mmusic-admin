---
name: MMusic Admin
description: Dark working tool in the colours of the MMusic app
colors:
  background: "#000000"
  sidebar: "#0b0f11"
  surface: "#12181a"
  surface-strong: "#1b2326"
  border: "#2a3336"
  input: "#657276"
  foreground: "#f4f7f7"
  muted: "#aab4b7"
  primary: "#00c2cb"
  primary-hover: "#39d2da"
  primary-foreground: "#00191b"
  accent-light: "#a6f3ff"
  danger: "#ff7070"
  danger-solid: "#c92a2a"
  danger-solid-hover: "#b02323"
  warning: "#f2c063"
typography:
  title:
    fontFamily: "Roboto Variable, system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 600
  section:
    fontSize: "16px"
    fontWeight: 600
  body:
    fontSize: "14px"
    fontWeight: 400
rounded:
  md: "6px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.md}"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-danger:
    backgroundColor: "{colors.danger-solid}"
    textColor: "#ffffff"
    rounded: "{rounded.md}"
---

## Overview

A tool for someone who comes to change one thing and wants to know that it
worked. It looks like the app it serves: black, turquoise, Roboto. Dark only.
The tokens are defined in `src/index.css`, which wins if this file differs.

## Colors

- `primary` is for the main action, selection, links in the overview and focus.
- Red is for what deletes or locks, and for errors.
- `warning` marks what is hidden or locked. The state is always written out too.
- `muted` is the quietest colour for text. `input` is for edges of controls, not
  for text.

## Typography

One family. Numbers in columns use figures of equal width and stand on the right.

## Layout

Sidebar of 14 rem from 1024 px on; below that a sheet opened from the top bar.
Lists use the width, forms and accounts stop at a readable one. Columns that
matter less leave the table on small screens.

## Elevation & Depth

Lines and slightly lighter grounds separate things. Only what lies over the page,
such as a dialog, covers it.

## Components

- **List**: heading with one main action, search and filters, table, pages. Every
  list has a loading, an empty, a nothing-found and an error state.
- **Form**: a page of its own, with the buttons in a bar that stays in view.
- **Dialog**: only to confirm what cannot be undone or what affects a person.
- **Message at the corner**: confirms that something was done.
- **Bars**: one per day in `primary`, with the same numbers in a table for screen
  readers.

## Do's and Don'ts

- Do say what an action means for people who use the app.
- Do keep movement to 150–200 ms, on changes only.
- Don't add tiles with big numbers, icon cards or decoration.
- Don't show a state by colour alone.
