# MMusic Admin

The administration website of the MMusic music app. It works on the `/admin` API
of `mmusic-backend`.

- **Overview**: totals, what is hidden or locked, new accounts per day, the songs
  played and liked most.
- **Songs, artists, albums, categories**: search, filter, sort, add, change, hide,
  delete, and upload pictures and audio.
- **Users**: search and filter, see how an account is used, lock and unlock it.
- Vietnamese and English. The first visit follows the language of the browser.

## Run it

Needs Node 24 and a running `mmusic-backend`.

```sh
npm ci
cp .env.example .env    # VITE_API_URL: where the backend is
npm run dev             # http://localhost:5173
```

In the folder of the backend:

1. Set `CORS_ORIGINS=http://localhost:5173` in its `.env`.
2. Make an administrator with `npm run admin:create -- you@example.com`. It prints
   a new password once. For an account that exists it replaces the password and
   signs out all its devices.

## Commands

| Command             | Does                                 |
| ------------------- | ------------------------------------ |
| `npm run dev`       | Starts the site and follows changes  |
| `npm run typecheck` | Checks the types                     |
| `npm run lint`      | ESLint, and whether Prettier was run |
| `npm run format`    | Runs Prettier                        |
| `npm test`          | Runs the tests                       |
| `npm run build`     | Builds the site into `dist/`         |

## Put it on a server

`dist/` is a set of static files. Three things to arrange:

- `VITE_API_URL` is read during the build, so build once for every backend.
- Answer every path that is not a file with `index.html`; the pages have
  addresses of their own.
- Add the address of the site to `CORS_ORIGINS` of the backend, and use HTTPS for
  both.

A `Content-Security-Policy` that allows scripts only from the site itself is
advised; [the architecture notes](docs/ARCHITECTURE.md#the-session) say why.

## More

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how it is put together, and why
- [DESIGN.md](DESIGN.md): colours, type and components
- `docs/ADMIN.md` in `mmusic-backend`: the API
