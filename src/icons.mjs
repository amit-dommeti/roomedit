const paths = {
  moon: "M21 14a9 9 0 0 1-11-11 9 9 0 1 0 11 11Z",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1 1m14 14 1 1M4 20l1-1M19 5l1-1",
  heart:
    "M20.6 5.8a5.4 5.4 0 0 0-7.7 0l-.9.95-.9-.95A5.45 5.45 0 0 0 3.4 13.5L12 22l8.6-8.5a5.5 5.5 0 0 0 0-7.7Z",
  tune: "M3 7h11m4 0h3M3 17h3m4 0h11M18 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0M10 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
  check: "m5 12 4 4L19 6",
  plus: "M5 12h14M12 5v14",
  close: "m6 6 12 12M6 18 18 6",
  upload: "M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4M12 15V3m-5 5 5-5 5 5",
  download: "M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4M12 3v12m-5-5 5 5 5-5",
  move: "M3 12h18M12 3v18M9 6l3-3 3 3m0 12-3 3-3-3M6 9l-3 3 3 3m12 0 3-3-3-3",
  full: "M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5",
  pin: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
  bookmark: "M5 5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-5-7 5Z",
  lock: "M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 15v2",
  info: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 11v5m0-9v.4",
  bag: "M4 7h16l1 14H3L4 7ZM8 10V7a4 4 0 0 1 8 0v3",
  undo: "M4 10a8 8 0 1 1 1 7M4 4v6h6",
  arrow: "M4 12h16m-7-7 7 7-7 7",
  swap: "M3 8h17l-4-4M21 16H4l4 4",
  external: "M6 18 18 6M6 6h12v12",
};
export const icon = (k) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-width="1.75"><path d="' +
  paths[k] +
  '"/></svg>';
