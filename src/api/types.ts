/** What mmusic-backend answers below /admin; its /docs page is the reference. */

export interface Reference {
  id: string;
  name: string;
  hidden: boolean;
}

export interface Category extends Reference {
  title: string;
  image: string;
  songs: number;
}

export interface Artist extends Category {
  albums: number;
}

export interface Song extends Reference {
  audio: string;
  image: string;
  lyrics: string;
  plays: number;
  favourites: number;
  artists: Reference[];
  categories: Reference[];
}

export interface Album extends Reference {
  title: string;
  image: string;
  plays: number;
  artist: Reference;
  songs: Reference[];
}

export type Role = "user" | "admin";

export interface Me {
  id: string;
  name: string;
  email: string;
  image: string;
  role: Role;
}

export interface User extends Me {
  locked: boolean;
  createdAt: string;
}

export interface UserDetail extends User {
  favourites: number;
  playlists: number;
  sessions: number;
}

export interface Items {
  songs: Song;
  artists: Artist;
  albums: Album;
  categories: Category;
}
export type Kind = keyof Items;

export interface DescribedInput {
  name: string;
  title: string;
  image: string;
  hidden: boolean;
}
export interface SongInput {
  name: string;
  audio: string;
  image: string;
  lyrics: string;
  artistIds: string[];
  categoryIds: string[];
  hidden: boolean;
}
export interface AlbumInput extends DescribedInput {
  artistId: string;
  songIds: string[];
}
export interface Inputs {
  songs: SongInput;
  artists: DescribedInput;
  albums: AlbumInput;
  categories: DescribedInput;
}

export interface Page<T> {
  data: T[];
  total: number;
}

export interface TopSong {
  id: string;
  name: string;
  image: string;
  hidden: boolean;
  plays: number;
  favourites: number;
}
interface Counted {
  total: number;
  hidden: number;
}
export interface Stats extends Record<Kind, Counted> {
  users: { total: number; locked: number };
  plays: number;
  favourites: number;
  playlists: number;
  mostLiked: TopSong[];
  mostPlayed: TopSong[];
  signUps: { day: string; count: number }[];
}
