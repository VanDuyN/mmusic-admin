# Architecture

A single-page application without a server of its own. All rules that matter are
kept by `mmusic-backend`; this site makes them convenient.

## Folders

| Folder                  | Holds                                                         |
| ----------------------- | ------------------------------------------------------------- |
| `src/api`               | Everything that knows the backend: types, requests, session   |
| `src/features/auth`     | Sign-in page and the guard in front of all other pages        |
| `src/features/catalog`  | Lists and forms of songs, artists, albums and categories      |
| `src/features/users`    | Accounts                                                      |
| `src/features/overview` | Figures                                                       |
| `src/components`        | Shared parts; `ui/` has the basic controls in shadcn/ui style |
| `src/i18n`              | Texts                                                         |
| `src/lib`               | Small helpers without a screen                                |
| `test`                  | Tests; `server.ts` is the pretended backend                   |

`routes.tsx` is the map of the site. `app.tsx` puts the providers around it.

## Where state lives

| State                        | Lives in                             |
| ---------------------------- | ------------------------------------ |
| What the backend knows       | TanStack Query                       |
| Page, search, filters, order | The address, through `useListParams` |
| A form being filled in       | react-hook-form, checked with zod    |
| The token                    | zustand, kept in `localStorage`      |

The address is the only place for the state of a list, so a reload, the back
button and a shared link all lead to the same rows. Values that do not exist fall
back to the default.

After any change every list and figure is asked for again, because one change
touches many of them: hiding an artist also changes the overview and the songs.
A form that is open is left alone, so nobody's typing is overwritten.

## The session

1. Signing in sends the email and the password to `/login`, then asks `/admin/me`
   whether the account is an administrator. If it is not, the session is ended on
   the backend as well.
2. The backend has no refresh token: `/renewToken` exchanges a token that still
   works. So the first request after half of the token's life renews it, and
   requests at the same moment share that renewal. Whoever stays away until the
   token has expired signs in again.
3. A 401 for the current token ends the session and leads to the sign-in page,
   which returns to the page that was open. A 401 for a token that has been
   replaced is ignored.
4. Signing out empties the cache and reaches the other tabs.

**A trade-off to know about.** The token is in `localStorage`, where any script on
the page could read it. A cookie that scripts cannot read would be safer, but the
backend hands out tokens in the answer because the mobile app needs them so.
Against it: no script from elsewhere is loaded, React escapes every text, and no
HTML from the backend is inserted. Changing this starts in the backend.

The guard in the browser is a convenience, not protection. The backend checks the
role on every request.

## Forms

The four forms share `form-page.tsx`: loading, saving, the bar with the buttons,
deleting, and the question before changes are lost. `schemas.ts` holds the same
limits as the backend. When the backend refuses a field all the same, the message
appears at that field.

A file is uploaded as soon as it is chosen, and the form then holds its path. If
the form is left afterwards, the file stays on the server unused.

## Texts

`src/i18n/en.ts` decides which texts there are. A key that does not exist fails the
type check, and a test compares the two languages, including the values inside the
texts. Vietnamese has no plural forms, so it has only the `_other` texts.

To add a language: add a file beside `en.ts` and name it in `src/i18n/index.ts`.

## Tests

The tests use the site as a person does: they open an address, click and type, and
look at what is on the page or was sent. Only the network is replaced. They run in
jsdom, which has no layout, so they say nothing about how a page looks.
