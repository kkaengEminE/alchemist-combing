const paths={
 sun:'M2 15h20 M5 15a7 7 0 0 1 14 0 M12 2v3 M3 6l2 2 M21 6l-2 2 M2 19q2-2 5 0t5 0 5 0 5 0',
 stone:'M2 15Q4 9 9 5q5-2 10 3t2 9q-3 4-12 3-7-1-7-5ZM4.5 11Q8 12 13 9t5-2 M4 14q4 2 10-2',
 bag:'M4 19V9a3 3 0 013-3h10a3 3 0 013 3v10a2 2 0 01-2 2H6a2 2 0 01-2-2ZM9 6V4q0-3 6-1v3M4 11q8 3 16 0M12 11v4',
 coin:'M21 12a9 9 0 11-18 0 9 9 0 0118 0ZM12 6l4 6-4 6-4-6Z',
 spark:'M12 2q1 9 10 10-9 1-10 10-1-9-10-10 9-1 10-10ZM5 2v5 M2.5 4.5h5',
 home:'M2 10l10-8 10 8 M5 8v13h14V8 M10 21v-7h4v7 M16 5V3h3v4',
 book:'M12 6Q7 3 2 5v15q5-2 10 0 5-2 10 0V5q-5-2-10 1v14M5 9h4M5 12h3',
 sound:'M2 9h4l6-5v16l-6-5H2ZM16 8q4 4 0 8M19 4q7 8 0 16',
 mute:'M2 9h4l6-5v16l-6-5H2ZM16 9l6 6 M22 9l-6 6',
 gear:'M2 8h5m5 0h10M2 16h10m5 0h5M12 8a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0ZM17 16a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0Z',
 shop:'M3 10v11h18V10M2 10l2-7h16l2 7q-3 4-6 0-4 4-8 0-3 4-6 0ZM9 21v-6h6v6M8 10l1-7m7 7-1-7',
 return:'M21 10a9 9 0 10-3 9M21 4v7h-7',
 arrow:'M3 12h18m-7-7 7 7-7 7',
 close:'M5 5l14 14M19 5L5 19',
 tick:'M3 13l6 6L21 5',
 temp:'M10 14V4a2.5 2.5 0 015 0v10a4.5 4.5 0 11-5 0ZM15 6h3m-3 4h2',
 recycle:'M8 8l3-5h3l4 7m-5-1 5 1 1-5M20 14l2 4-1 2H10l3-4m-3 4 3 3M6 20H2l-1-2 5-9m-5 1 5-1 2 5',
 hammer:'M3 19L14 8l2 2L5 21ZM8 5l3-3q7 2 11 9l-4 3-4-6Z',
 tool:'M4 19l10-10a6 6 0 016-7l-4 5 2 2 4-3a6 6 0 01-7 6L5 22l-3-2Z',
 gem:'M2 9l5-6h10l5 6-10 13ZM2 9h20M12 22L8 9l4-6 4 6Z',
 eye:'M1 12q11-16 22 0-11 16-22 0ZM16 12a4 4 0 11-8 0 4 4 0 018 0Z',
 drop:'M2 16q3-13 16-9m-3-4 4 4-4 4M3 20q2-2 5 0t5 0 5 0 4 0',
 aim:'M7 4H4v3M17 4h3v3m0 10v3h-3M4 17v3h3M14 12a2 2 0 11-4 0 2 2 0 014 0Z',
 tower:'M7 21l2-11h6l2 11M7 10h10M9 10V5l3-3 3 3v5M3 6l3 1M21 6l-3 1M4 21h16M9 14l6 2'
}
export const icon=(key,n=19)=>'<svg aria-hidden="true" width="'+n+'" height="'+n+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="'+(paths[key]||paths.spark)+'"/></svg>'
export const emblem='<svg width="92" height="62" viewBox="0 0 92 62" fill="none" stroke="currentColor" stroke-width="1.35"><path d="M46 2L72 42H20L46 2Zm0 13L62 42H30Zm-33 31q9-6 17 0t16 0 16 0 17 0M22 53q6-4 12 0t12 0 12 0 12 0M8 29h10m56 0h10M17 18l7 4m51-4-7 4"/><circle cx="46" cy="31" r="6" fill="currentColor"/></svg>'
