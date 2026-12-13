export interface DemoDesign {
  id: string;
  title: string;
  prompt: string;
  oui: string;
}

export const DEMO_DESIGNS: DemoDesign[] = [
  {
    id: 'jazz-poster',
    title: 'Swiss brutalist jazz festival poster',
    prompt: 'Swiss brutalist jazz festival poster',
    oui: `canvas 800 1120 #F4EFE6
def_pattern poster_dots 24 24 dots color=#141414 op=0.12
def_grad vinyl_grad radial 50%,50%,50% #2A2A2E@0%,#111113@70%,#050506@100%
def_grad vermilion_grad linear 0,0,1,1 #FF4D2E@0%,#D62814@100%
def_clip disc_frame
rect 48 260 704 540
end_clip
rect 0 0 800 1120 fill=url(#poster_dots)
line 48 64 752 64 stroke=#141414 sw=3
text 48 112 "ZÜRICH // NOCTURNE SERIES 04" font=mono size=16 weight=600 fill=#141414 tracking=3
text 752 112 "19.12.26" font=mono size=16 weight=600 fill=#D62814 anchor=end tracking=2
line 48 134 752 134 stroke=#141414 sw=1.5
text 48 228 "BLUE NOTE\\nBRUTALISM" font=display size=78 weight=800 fill=#141414 tracking=-2 leading=0.95
group artwork clip=url(#disc_frame)
rect 48 260 704 540 fill=#141414
circle 480 530 290 fill=url(#vinyl_grad) anim=spin
circle 480 530 230 fill=none stroke=#2C2C32 sw=1.5
circle 480 530 175 fill=none stroke=#2C2C32 sw=1.5
circle 480 530 120 fill=url(#vermilion_grad)
circle 480 530 22 fill=#F4EFE6
rect 48 260 290 540 fill=#D62814 blend=multiply op=0.88
rect 120 340 160 380 fill=#F4EFE6 op=0.95
polygon 280,340 460,530 280,720 fill=#F2B705 blend=screen op=0.9
line 48 530 752 530 stroke=#F4EFE6 sw=2 dash=8,8 op=0.6
end_group
line 48 832 752 832 stroke=#141414 sw=3
text 48 884 "QUARTET LIVE AT KUNSTHALLE" font=sans size=24 weight=700 fill=#141414 tracking=1
text 48 926 "TENOR SAXOPHONE • PREPARED PIANO\\nMODULAR SYNTH • DOUBLE BASS" font=mono size=15 weight=500 fill=#4A4A4A tracking=1 leading=1.45
rect 48 996 220 56 fill=#141414
text 158 1031 "DOORS 21:00" font=mono size=16 weight=700 fill=#F4EFE6 anchor=middle tracking=2
rect 284 996 468 56 fill=none stroke=#141414 sw=2
text 518 1031 "ENTRY CHF 28  •  EDITION 250" font=mono size=15 weight=600 fill=#141414 anchor=middle tracking=2`,
  },
  {
    id: 'fuji-shinkansen',
    title: 'Minimalist Japanese sunset mountain scene',
    prompt: 'Minimalist Japanese sunset mountain scene',
    oui: `canvas 1200 720 #181424
def_grad sky_grad linear 0,0,0,1 #1B1528@0%,#4B2242@42%,#D9594C@78%,#F29F67@100%
def_grad sun_grad radial 50%,50%,50% #FFE394@0%,#FF7A45@75%,#D9483B@100%
def_grad fuji_grad linear 0,0,0,1 #3B3054@0%,#1A1626@100%
def_grad lake_grad linear 0,0,0,1 #2E1F3A@0%,#14101D@100%
def_filter sun_glow glow blur=18 color=#FF7A45
rect 0 0 1200 470 fill=url(#sky_grad)
circle 680 285 118 fill=url(#sun_grad) filter=url(#sun_glow) anim=pulse
path "M 0 380 Q 220 330 420 375 T 880 360 T 1200 385 L 1200 470 L 0 470 Z" fill=#2B1F38 op=0.55
polygon 240,470 545,165 655,165 960,470 fill=url(#fuji_grad)
polygon 545,165 600,165 655,165 710,238 662,226 628,248 595,222 558,245 508,225 fill=#F8F4EC
path "M 120 210 Q 190 185 260 205 Q 320 188 370 212" fill=none stroke=#F7C6A3 sw=3 op=0.45 cap=round
path "M 820 170 Q 890 148 960 168 Q 1030 152 1090 175" fill=none stroke=#F7C6A3 sw=2.5 op=0.4 cap=round
rect 0 470 1200 250 fill=url(#lake_grad)
polygon 320,470 880,470 720,640 480,640 fill=#3B2442 op=0.35
ellipse 680 545 110 12 fill=#FF8C52 op=0.28
ellipse 680 580 72 8 fill=#FFB570 op=0.22
rect 0 458 1200 14 fill=#0D0B14
path "M 0 442 L 420 442 Q 485 442 520 456 L 0 456 Z" fill=#F4F4F6
rect 18 446 390 4 fill=#D9483B
rect 90 446 42 5 rx=1 fill=#1E2436
rect 150 446 42 5 rx=1 fill=#1E2436
rect 210 446 42 5 rx=1 fill=#1E2436
rect 270 446 42 5 rx=1 fill=#1E2436
line 0 470 1200 470 stroke=#FF9A62 sw=1.5 op=0.4`,
  },
  {
    id: 'ai-architecture',
    title: 'Clean geometric SaaS cloud architecture diagram',
    prompt: 'Clean geometric SaaS cloud architecture diagram',
    oui: `canvas 1000 680 #0F111A
def_pattern arch_grid 28 28 grid color=#23283D op=0.6
def_grad node_grad linear 0,0,1,1 #1B2032@0%,#131624@100%
def_grad accent_grad linear 0,0,1,0 #7AA2F7@0%,#BB9AF7@100%
def_filter glow_blue glow blur=8 color=#7AA2F7
rect 0 0 1000 680 fill=url(#arch_grid)
text 56 64 "EGAKU // BIDIRECTIONAL COMPILER PIPELINE" font=mono size=18 weight=700 fill=#C0CAF5 tracking=2
text 944 64 "ZERO-BROWSER ENGINE" font=mono size=13 weight=600 fill=#7AA2F7 anchor=end tracking=2
line 56 84 944 84 stroke=#292E42 sw=1.5
path "M 270 340 C 330 340 330 230 390 230" fill=none stroke=#7AA2F7 sw=2.5 dash=6,6 anim=draw
path "M 270 340 C 330 340 330 450 390 450" fill=none stroke=#BB9AF7 sw=2.5 dash=6,6 anim=draw
path "M 610 230 C 670 230 670 340 730 340" fill=none stroke=#9ECE6A sw=2.5 anim=draw
path "M 610 450 C 670 450 670 340 730 340" fill=none stroke=#F7768E sw=2.5 anim=draw
rect 56 260 214 160 rx=12 fill=url(#node_grad) stroke=#7AA2F7 sw=2 filter=url(#glow_blue)
text 163 314 "LLM STREAM" font=mono size=14 weight=700 fill=#7AA2F7 anchor=middle tracking=1
text 163 346 "OpenUI Vector Lang\\nLine-by-line tokens" font=sans size=13 weight=400 fill=#A9B1D6 anchor=middle leading=1.4
rect 390 150 220 160 rx=12 fill=url(#node_grad) stroke=#7AA2F7 sw=1.5
text 500 202 "STREAM PARSER" font=mono size=14 weight=700 fill=#C0CAF5 anchor=middle tracking=1
text 500 234 "Tolerant AST Builder\\n0-drop attribute map" font=sans size=13 weight=400 fill=#A9B1D6 anchor=middle leading=1.4
rect 390 370 220 160 rx=12 fill=url(#node_grad) stroke=#BB9AF7 sw=1.5
text 500 422 "REVERSE COMPILER" font=mono size=14 weight=700 fill=#BB9AF7 anchor=middle tracking=1
text 500 454 "Raw .svg -> .oui\\n-75% token reduction" font=sans size=13 weight=400 fill=#A9B1D6 anchor=middle leading=1.4
rect 730 245 214 190 rx=12 fill=url(#node_grad) stroke=#9ECE6A sw=2
text 837 298 "RENDER TARGETS" font=mono size=14 weight=700 fill=#9ECE6A anchor=middle tracking=1
text 837 332 "1. Web Studio SVG\\n2. Terminal Half-Block\\n3. Hi-DPI PNG Export" font=sans size=13 weight=400 fill=#C0CAF5 anchor=middle leading=1.55
rect 56 588 888 44 rx=6 fill=#161926 stroke=#292E42 sw=1
text 500 615 "PARSE  →  AST  →  SVG / TERMINAL RASTER  →  TWO-WAY LIVE EDITING" font=mono size=12 weight=600 fill=#565F89 anchor=middle tracking=3`,
  },
  {
    id: 'fox',
    title: 'Bold geometric origami fox emblem',
    prompt: 'Bold geometric origami fox emblem',
    oui: `canvas 512 512 #111111
def_grad fox_orange linear 0,0,1,1 #FF6B4A@0%,#D9482B@100%
def_grad fox_light linear 0,0,0,1 #FF9A6C@0%,#FF6B4A@100%
def_grad fox_dark linear 0,0,1,1 #8F2414@0%,#54120A@100%
def_filter ember glow blur=10 color=#FF5733
circle 256 256 196 fill=none stroke=#262626 sw=1.5
polygon 126,112 198,194 146,246 fill=url(#fox_dark)
polygon 386,112 314,194 366,246 fill=url(#fox_dark)
polygon 146,246 198,194 256,226 fill=url(#fox_light)
polygon 366,246 314,194 256,226 fill=url(#fox_light)
polygon 146,246 256,226 256,368 fill=url(#fox_orange)
polygon 366,246 256,226 256,368 fill=#C93B20
polygon 198,194 256,226 314,194 fill=#FF8E63
polygon 146,246 208,312 256,368 fill=#FFFFFF op=0.94
polygon 366,246 304,312 256,368 fill=#E8E8E8 op=0.94
circle 212 262 6 fill=#111111
circle 300 262 6 fill=#111111
polygon 242,354 270,354 256,374 fill=#111111 filter=url(#ember)
path "M 126 112 L 198 194 L 314 194 L 386 112" fill=none stroke=#FF9A6C sw=2 cap=round join=round anim=draw`,
  },
  {
    id: 'cyber-helmet',
    title: 'Cyberpunk neon cyber-helmet emblem',
    prompt: 'Cyberpunk neon cyber-helmet emblem',
    oui: `canvas 512 512 #090A0F
def_grad shell_grad linear 0,0,1,1 #252A3D@0%,#11131D@100%
def_grad visor_grad linear 0,0,1,0 #00F0FF@0%,#7AA2F7@50%,#FF2A6D@100%
def_filter neon_cyan glow blur=10 color=#00F0FF
circle 256 256 198 fill=none stroke=#1F2436 sw=2
circle 256 256 178 fill=none stroke=#FF2A6D sw=1.5 dash=10,8 anim=spin
path "M 142 238 C 142 132 370 132 370 238 L 352 344 L 302 388 L 210 388 L 160 344 Z" fill=url(#shell_grad) stroke=#3A4260 sw=2
path "M 164 232 L 256 252 L 348 232 L 332 278 L 256 294 L 180 278 Z" fill=url(#visor_grad) filter=url(#neon_cyan) anim=pulse
polygon 220,148 292,148 276,204 236,204 fill=#1A1E2E stroke=#00F0FF sw=1.5
line 188 320 232 344 stroke=#FF2A6D sw=3 cap=round
line 324 320 280 344 stroke=#FF2A6D sw=3 cap=round
rect 242 326 28 42 rx=4 fill=#0D0F17 stroke=#7AA2F7 sw=1.5
line 122 256 144 256 stroke=#00F0FF sw=3 cap=round
line 368 256 390 256 stroke=#00F0FF sw=3 cap=round`,
  },
];

export function matchDemoDesign(prompt: string): DemoDesign {
  const lower = prompt.toLowerCase();
  if (lower.includes('jazz') || lower.includes('poster') || lower.includes('swiss') || lower.includes('flyer')) {
    return DEMO_DESIGNS[0];
  }
  if (lower.includes('fuji') || lower.includes('sunset') || lower.includes('mountain') || lower.includes('landscape')) {
    return DEMO_DESIGNS[1];
  }
  if (lower.includes('arch') && (lower.includes('diagram') || lower.includes('saas') || lower.includes('cloud'))) {
    return DEMO_DESIGNS[2];
  }
  if (lower.includes('diagram') || lower.includes('cloud') || lower.includes('pipeline') || lower.includes('architecture')) {
    return DEMO_DESIGNS[2];
  }
  if (lower.includes('fox') || lower.includes('origami') || lower.includes('kitsune')) {
    return DEMO_DESIGNS[3];
  }
  if (lower.includes('cyber') || lower.includes('helmet') || lower.includes('neon')) {
    return DEMO_DESIGNS[4];
  }
  return DEMO_DESIGNS[prompt.length % DEMO_DESIGNS.length];
}
