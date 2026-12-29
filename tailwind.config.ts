import type { Config } from 'tailwindcss';
export default { content: ['./app/**/*.{ts,tsx}','./components/**/*.{ts,tsx}'], theme:{extend:{fontFamily:{sans:['Inter','ui-sans-system','system-ui','sans-serif']},colors:{ink:'#17202b',paper:'#f7f7f4',line:'#d9ddd8',muted:'#68736d',navy:'#243b6b',sage:'#5f7d67',amber:'#a96f16'}}}, plugins:[] } satisfies Config;
