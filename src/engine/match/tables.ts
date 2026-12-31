// Scoreline distribution table recovered from USM2E at VA 0xdbd3c
// (indexed by home strength bucket 0..4, away bucket 0..4, then one of
// 10 equally likely entries; each entry is encoded homeGoals*10+awayGoals,
// matching the original word layout high byte=home, low byte=away).
export const SCORE_TABLE = [
  [0, 11, 22, 10, 1, 0, 0, 11, 21, 12],
  [1, 0, 11, 1, 12, 10, 11, 22, 2, 10],
  [1, 2, 12, 0, 1, 1, 10, 11, 1, 13],
  [1, 1, 2, 12, 13, 3, 11, 10, 1, 1],
  [1, 2, 12, 13, 3, 14, 4, 0, 10, 1],
  [10, 0, 11, 10, 21, 1, 10, 22, 20, 1],
  [0, 11, 22, 10, 1, 21, 12, 20, 2, 11],
  [1, 0, 11, 2, 12, 10, 11, 12, 13, 10],
  [0, 11, 2, 10, 12, 13, 3, 1, 1, 2],
  [10, 1, 1, 2, 11, 2, 12, 3, 13, 1],
  [10, 20, 21, 0, 10, 10, 1, 11, 10, 31],
  [10, 0, 11, 20, 21, 1, 10, 22, 31, 1],
  [11, 22, 10, 1, 0, 33, 21, 12, 0, 11],
  [1, 12, 10, 21, 1, 11, 0, 1, 2, 13],
  [2, 1, 12, 0, 11, 11, 10, 21, 1, 2],
  [10, 0, 20, 21, 31, 30, 10, 1, 10, 10],
  [0, 11, 20, 1, 21, 31, 30, 10, 10, 20],
  [10, 21, 1, 12, 10, 11, 0, 10, 20, 31],
  [10, 1, 11, 11, 21, 12, 0, 0, 10, 1],
  [10, 1, 11, 11, 21, 12, 1, 2, 0, 1],
  [10, 20, 21, 31, 30, 41, 40, 0, 1, 10],
  [1, 10, 10, 20, 11, 20, 21, 30, 31, 10],
  [20, 10, 21, 0, 11, 10, 1, 12, 10, 20],
  [1, 10, 11, 11, 12, 21, 0, 20, 0, 10],
  [0, 11, 0, 11, 10, 1, 10, 1, 22, 11]
];

// Original referee table (VA 0xf1bf4, 17 records of 24 bytes): name +
// signed card/injury tendency at record offset +0x16 (16 down to -13).
export const REFEREE_NAMES = [
  "M Riley", "P Danson", "S Dunn", "G Barber", "P Jones", "D Elleray",
  "P Alcock", "M Bodenham", "M Reed", "S Lodge", "J Winter", "G Poll",
  "K Burge", "G Willard", "R Dilkes", "P Durkin", "A Wilkie"
];
export const REFEREE_RATINGS = [16, 13, 11, 10, 8, 6, 5, 2, 0, -1, -3, -5, -6, -8, -10, -11, -13];
// Event-count table read by FUN_00021088 around 0xdc124..0xdc12e
// (indexed by (2 - team aggression) + RNG(9)).
export const INCIDENT_TABLE = [0, 0, 0, 1, 1, 1, 1, 2, 2, 3, 4];
